import type { Book } from '../types/marginalia';

export type DueTier = 'blue' | 'ochre' | 'urgent';

export interface PacingInfo {
  percent: number;
  remainingPages: number;
  isFinished: boolean;
  /** Only populated when book has a valid dueDate */
  remainingDays: number | null;
  dailyTarget: number | null;
  dueTier: DueTier | null;
  dueDateFormatted: string | null;
  dueStampText: string | null;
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

/** Calendar day difference: dueDate - today (local midnight normalized) */
export function getRemainingDays(dueDateIso: string, referenceDate = new Date()): number | null {
  const due = parseLocalDate(dueDateIso);
  if (!due) return null;
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((due.getTime() - today.getTime()) / msPerDay);
}

export function classifyDueTier(remainingDays: number): DueTier {
  if (remainingDays > 5) return 'blue';
  if (remainingDays >= 3) return 'ochre';
  return 'urgent';
}

export function formatDueDate(dueDateIso: string): string {
  const parsed = parseLocalDate(dueDateIso);
  if (!parsed) return dueDateIso;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDueStamp(dueDateIso: string): string {
  const parsed = parseLocalDate(dueDateIso);
  if (!parsed) return dueDateIso.toUpperCase();
  const month = parsed
    .toLocaleDateString('en-US', { month: 'short' })
    .toUpperCase();
  const day = String(parsed.getDate()).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${month} ${day} ${year}`;
}

/**
 * Computes progress %, remaining pages, daily target, and 3-tier due slip ink.
 * Formula: Daily Target = ceil((Total Pages - Current Page) / Remaining Days)
 */
export function computePacing(
  book: Pick<Book, 'currentPage' | 'totalPages' | 'dueDate'>,
  overrideCurrentPage?: number
): PacingInfo {
  const total = Math.max(1, book.totalPages);
  const current = Math.max(0, Math.min(total, overrideCurrentPage ?? book.currentPage));
  const remainingPages = Math.max(0, total - current);
  const percent = Math.round((current / total) * 100);
  const isFinished = remainingPages === 0;

  if (!book.dueDate) {
    return {
      percent,
      remainingPages,
      isFinished,
      remainingDays: null,
      dailyTarget: null,
      dueTier: null,
      dueDateFormatted: null,
      dueStampText: null,
    };
  }

  const remainingDays = getRemainingDays(book.dueDate);
  if (remainingDays === null) {
    return {
      percent,
      remainingPages,
      isFinished,
      remainingDays: null,
      dailyTarget: null,
      dueTier: null,
      dueDateFormatted: null,
      dueStampText: null,
    };
  }

  const effectiveDays = Math.max(1, remainingDays);
  const dailyTarget = isFinished ? 0 : Math.ceil(remainingPages / effectiveDays);
  const dueTier = classifyDueTier(remainingDays);

  return {
    percent,
    remainingPages,
    isFinished,
    remainingDays,
    dailyTarget,
    dueTier,
    dueDateFormatted: formatDueDate(book.dueDate),
    dueStampText: formatDueStamp(book.dueDate),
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
