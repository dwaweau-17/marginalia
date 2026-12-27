import type { Book, BookFormat, MarginPin } from '../types/marginalia';

export type DueTier = 'blue' | 'ochre' | 'urgent';

export interface PacingInfo {
  format: BookFormat;
  isAudio: boolean;
  isPercent: boolean;
  percent: number;
  remainingUnits: number;
  /** Kept as alias for remaining pages/minutes/percent points */
  remainingPages: number;
  isFinished: boolean;
  /** Active pacing date (dueDate for library loans, or optional targetDate for personal books) */
  activeDateIso: string | null;
  isLibraryDue: boolean;
  remainingDays: number | null;
  dailyTarget: number | null;
  dueTier: DueTier | null;
  dueDateFormatted: string | null;
  dueStampText: string | null;
}

export function getBookFormat(book: Pick<Book, 'format' | 'provenance'>): BookFormat {
  if (book.format === 'audio' || book.format === 'percent' || book.format === 'pages') {
    return book.format;
  }
  return book.provenance === 'Audiobook' ? 'audio' : 'pages';
}

export function isAudioBook(book: Pick<Book, 'format' | 'provenance'>): boolean {
  return getBookFormat(book) === 'audio';
}

export function isPercentBook(book: Pick<Book, 'format' | 'provenance'>): boolean {
  return getBookFormat(book) === 'percent';
}

/** Single canonical percentage calculation (0–100) for all progress and note anchors */
export function computePercent(position: number, totalUnits: number): number {
  const safeTotal = Math.max(1, totalUnits);
  const clamped = Math.max(0, Math.min(safeTotal, position));
  return Math.round((clamped / safeTotal) * 100);
}

/** Edition-safe spoiler gating check used across Clubs and The Stacks */
export function isNoteUnlocked(notePercent: number, userPercent: number): boolean {
  return notePercent <= Math.max(0, Math.min(100, userPercent));
}

/** Exact minimum position where computePercent(pos, total) >= targetPercent */
export function positionForPercent(totalUnits: number, targetPercent: number): number {
  const safeTotal = Math.max(1, Math.round(totalUnits));
  const clampedTarget = Math.max(0, Math.min(100, Math.round(targetPercent)));
  if (clampedTarget <= 0) return 0;
  let candidate = Math.max(
    1,
    Math.min(safeTotal, Math.ceil(((clampedTarget - 0.5) / 100) * safeTotal))
  );
  while (candidate > 0 && computePercent(candidate - 1, safeTotal) >= clampedTarget) {
    candidate -= 1;
  }
  while (candidate < safeTotal && computePercent(candidate, safeTotal) < clampedTarget) {
    candidate += 1;
  }
  return candidate;
}

/** Formats how far away a locked note at targetPercent is from current reading position */
export function formatDistanceToPercent(
  book: Pick<Book, 'format' | 'provenance' | 'currentPage' | 'totalPages'>,
  targetPercent: number
): string {
  const fmt = getBookFormat(book);
  if (fmt === 'percent') {
    const diff = Math.max(1, Math.round(targetPercent) - Math.round(book.currentPage));
    return `${diff}%`;
  }
  const unlockPos = positionForPercent(book.totalPages, targetPercent);
  const diff = Math.max(1, unlockPos - Math.round(book.currentPage));
  if (fmt === 'audio') {
    return formatDuration(diff);
  }
  return `${diff} ${diff === 1 ? 'page' : 'pages'}`;
}

/** Formats minutes into clean human duration: e.g. 45m, 1h 20m, 11h */
export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function splitMinutes(totalMinutes: number): { hours: number; minutes: number } {
  const safe = Math.max(0, Math.round(totalMinutes));
  return {
    hours: Math.floor(safe / 60),
    minutes: safe % 60,
  };
}

/** Formats a position value according to book format: "p. 184", "4h 15m", or "62%" */
export function formatPosition(
  book: Pick<Book, 'format' | 'provenance'>,
  value: number
): string {
  const fmt = getBookFormat(book);
  if (fmt === 'audio') return formatDuration(value);
  if (fmt === 'percent') return `${Math.max(0, Math.min(100, Math.round(value)))}%`;
  return `p. ${Math.max(0, Math.round(value))}`;
}

/** Formats a book's total length cleanly: "487 pp", "14h 20m", or "% tracked" */
export function formatTotalLength(
  book: Pick<Book, 'format' | 'provenance' | 'totalPages'>
): string {
  const fmt = getBookFormat(book);
  if (fmt === 'audio') return formatDuration(book.totalPages);
  if (fmt === 'percent') return '% tracked';
  return `${book.totalPages} pp`;
}

/** Formats a MarginPin anchor pill cleanly across all 3 tracking formats */
export function formatPinAnchor(
  book: Pick<Book, 'format' | 'provenance'> | undefined,
  pin: Pick<MarginPin, 'page' | 'percent'>
): string {
  if (!book) return `${pin.percent}% · p. ${pin.page}`;
  const fmt = getBookFormat(book);
  if (fmt === 'percent') return `${pin.percent}%`;
  if (fmt === 'audio') return `${pin.percent}% · ${formatDuration(pin.page)}`;
  return `${pin.percent}% · p. ${pin.page}`;
}

/**
 * Keeps page/timestamp anchors and percentage anchors strictly synchronized whenever
 * a book's total length or tracking format is edited.
 *
 * - Same format ('pages' or 'audio'): keeps the user's recorded page/timestamp (clamped
 *   to the new total) and recomputes `percent` from it.
 * - Switching formats (e.g., pages -> percent or pages -> audio): preserves `percent`
 *   as the edition-safe anchor and maps `page` proportionally to the new scale.
 */
export function reconcilePinsForBookEdit(
  pins: MarginPin[],
  bookId: string,
  prevFormat: BookFormat,
  nextFormat: BookFormat,
  nextTotalPages: number
): MarginPin[] {
  const safeTotal = nextFormat === 'percent' ? 100 : Math.max(1, Math.round(nextTotalPages));
  const minUnit = nextFormat === 'pages' ? 1 : 0;

  return pins.map((pin) => {
    if (pin.bookId !== bookId) return pin;

    if (nextFormat === 'percent') {
      const nextPercent =
        prevFormat === 'percent'
          ? Math.max(0, Math.min(100, Math.round(pin.percent)))
          : Math.max(0, Math.min(100, Math.round(pin.percent)));
      return {
        ...pin,
        page: nextPercent,
        percent: nextPercent,
      };
    }

    if (prevFormat === nextFormat) {
      const clampedPage = Math.max(minUnit, Math.min(safeTotal, Math.round(pin.page)));
      return {
        ...pin,
        page: clampedPage,
        percent: computePercent(clampedPage, safeTotal),
      };
    }

    // Format changed (e.g., percent -> pages, or pages -> audio): preserve percent anchor
    const safePct = Math.max(0, Math.min(100, Math.round(pin.percent)));
    const mappedPage = Math.max(
      minUnit,
      Math.min(safeTotal, Math.round((safePct / 100) * safeTotal))
    );
    return {
      ...pin,
      page: mappedPage,
      percent: safePct,
    };
  });
}

/** Formats a Date as local YYYY-MM-DD */
export function toLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Returns local YYYY-MM-DD shifted by deltaDays from today */
export function addDaysFromToday(deltaDays: number, referenceDate = new Date()): string {
  const d = new Date(referenceDate);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateISO(d);
}

/** Parses local YYYY-MM-DD to midnight local Date */
export function parseLocalDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const [, y, m, d] = match;
  const parsed = new Date(Number(y), Number(m) - 1, Number(d));
  parsed.setHours(0, 0, 0, 0);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Calendar day difference: targetDate - today (local midnight normalized) */
export function getRemainingDays(dateIso: string, referenceDate = new Date()): number | null {
  const target = parseLocalDate(dateIso);
  if (!target) return null;
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

export function classifyDueTier(remainingDays: number): DueTier {
  if (remainingDays > 5) return 'blue';
  if (remainingDays >= 3) return 'ochre';
  return 'urgent';
}

export function formatDueDate(dateIso: string): string {
  const parsed = parseLocalDate(dateIso);
  if (!parsed) return dateIso;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDueStamp(dateIso: string): string {
  const parsed = parseLocalDate(dateIso);
  if (!parsed) return dateIso.toUpperCase();
  const month = parsed
    .toLocaleDateString('en-US', { month: 'short' })
    .toUpperCase();
  const day = String(parsed.getDate()).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${month} ${day} ${year}`;
}

/**
 * Computes progress %, remaining pages/minutes/%, daily target, and due tier.
 * Formula: Daily Target = ceil((Total - Current) / Remaining Days)
 */
export function computePacing(
  book: Pick<Book, 'currentPage' | 'totalPages' | 'dueDate' | 'targetDate' | 'format' | 'provenance'>,
  overrideCurrent?: number,
  referenceDate = new Date()
): PacingInfo {
  const format = getBookFormat(book);
  const isAudio = format === 'audio';
  const isPercent = format === 'percent';
  const total = isPercent ? 100 : Math.max(1, book.totalPages);
  const current = Math.max(0, Math.min(total, overrideCurrent ?? book.currentPage));
  const remainingUnits = Math.max(0, total - current);
  const percent = computePercent(current, total);
  const isFinished = remainingUnits === 0;

  const isLibraryDue = book.provenance === 'Library Loan' && Boolean(book.dueDate);
  const activeDateIso = isLibraryDue
    ? book.dueDate ?? null
    : book.targetDate ?? book.dueDate ?? null;

  if (!activeDateIso) {
    return {
      format,
      isAudio,
      isPercent,
      percent,
      remainingUnits,
      remainingPages: remainingUnits,
      isFinished,
      activeDateIso: null,
      isLibraryDue: false,
      remainingDays: null,
      dailyTarget: null,
      dueTier: null,
      dueDateFormatted: null,
      dueStampText: null,
    };
  }

  const remainingDays = getRemainingDays(activeDateIso, referenceDate);
  if (remainingDays === null) {
    return {
      format,
      isAudio,
      isPercent,
      percent,
      remainingUnits,
      remainingPages: remainingUnits,
      isFinished,
      activeDateIso: null,
      isLibraryDue: false,
      remainingDays: null,
      dailyTarget: null,
      dueTier: null,
      dueDateFormatted: null,
      dueStampText: null,
    };
  }

  const effectiveDays = Math.max(1, remainingDays);
  const dailyTarget = isFinished ? 0 : Math.ceil(remainingUnits / effectiveDays);
  // Personal read-by dates always stay calm ('blue'), library loans use 3-tier urgency
  const dueTier: DueTier = isLibraryDue ? classifyDueTier(remainingDays) : 'blue';

  return {
    format,
    isAudio,
    isPercent,
    percent,
    remainingUnits,
    remainingPages: remainingUnits,
    isFinished,
    activeDateIso,
    isLibraryDue,
    remainingDays,
    dailyTarget,
    dueTier,
    dueDateFormatted: formatDueDate(activeDateIso),
    dueStampText: formatDueStamp(activeDateIso),
  };
}

export function formatShortDate(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/** Formats an ISO timestamp cleanly including year when different from current year */
export function formatReadingDate(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return '';
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** Converts an ISO timestamp to local YYYY-MM-DD for <input type="date"> */
export function isoToDateInput(isoTimestamp?: string): string {
  if (!isoTimestamp) return '';
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return '';
  return toLocalDateISO(d);
}

/** Converts a local YYYY-MM-DD date input to a noon local ISO string so TZ never shifts days */
export function dateInputToIso(dateStr: string): string | undefined {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return undefined;
  parsed.setHours(12, 0, 0, 0);
  return parsed.toISOString();
}

/** Normalizes a title/author string for cross-edition local matching */
export function normalizeBookKey(title: string, author?: string): string {
  const cleanTitle = title
    .toLowerCase()
    .replace(/^(the|a|an)\s+/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const cleanAuthor = (author ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return cleanAuthor ? `${cleanTitle}::${cleanAuthor}` : cleanTitle;
}
