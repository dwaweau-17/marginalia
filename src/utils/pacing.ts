import type { Book } from '../types/marginalia';

export type DueTier = 'blue' | 'ochre' | 'urgent';

export interface PacingInfo {
  isAudio: boolean;
  percent: number;
  remainingUnits: number;
  /** Kept as alias for remaining pages/minutes */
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

export function isAudioBook(book: Pick<Book, 'format' | 'provenance'>): boolean {
  return book.format === 'audio' || book.provenance === 'Audiobook';
}

/** Formats minutes into clean human duration: e.g. 45m, 1h 20m, 11h 05m */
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

/** Formats a Date as local YYYY-MM-DD */
export function toLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Returns local YYYY-MM-DD shifted by deltaDays from today */
export function addDaysFromToday(deltaDays: number): string {
  const d = new Date();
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
 * Computes progress %, remaining pages/minutes, daily target, and due tier.
 * Formula: Daily Target = ceil((Total - Current) / Remaining Days)
 */
export function computePacing(
  book: Pick<Book, 'currentPage' | 'totalPages' | 'dueDate' | 'targetDate' | 'format' | 'provenance'>,
  overrideCurrent?: number
): PacingInfo {
  const isAudio = isAudioBook(book);
  const total = Math.max(1, book.totalPages);
  const current = Math.max(0, Math.min(total, overrideCurrent ?? book.currentPage));
  const remainingUnits = Math.max(0, total - current);
  const percent = Math.round((current / total) * 100);
  const isFinished = remainingUnits === 0;

  const isLibraryDue = book.provenance === 'Library Loan' && Boolean(book.dueDate);
  const activeDateIso = isLibraryDue
    ? book.dueDate ?? null
    : book.targetDate ?? book.dueDate ?? null;

  if (!activeDateIso) {
    return {
      isAudio,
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

  const remainingDays = getRemainingDays(activeDateIso);
  if (remainingDays === null) {
    return {
      isAudio,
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
    isAudio,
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
