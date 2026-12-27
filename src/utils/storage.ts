import type {
  Book,
  Club,
  ClubNote,
  MarginaliaState,
  StackLoan,
  UserShelf,
} from '../types/marginalia';
import { createSeedState } from '../data/seed';

export const STORAGE_KEY = 'marginalia_stage1b_v5';
const LEGACY_V4_KEY = 'marginalia_stage1a_v4';
const LEGACY_V3_KEY = 'marginalia_stage1a_v3';

const DEFAULT_CLUB: Club = {
  id: 'club-autumn-folio',
  name: 'Autumn Folio Club',
  bookId: 'book-shadow-wind',
  memberCount: 8,
  memberInitials: ['ML', 'JO', 'ST', 'EB'],
};

function sanitizeShelves(raw: unknown): UserShelf[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (s): s is UserShelf =>
      Boolean(s) &&
      typeof (s as UserShelf).id === 'string' &&
      typeof (s as UserShelf).name === 'string' &&
      (s as UserShelf).name.trim().length > 0
  );
}

function sanitizeStackLoans(raw: unknown): StackLoan[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (loan): loan is StackLoan =>
      Boolean(loan) &&
      typeof (loan as StackLoan).copyId === 'string' &&
      typeof (loan as StackLoan).bookId === 'string' &&
      typeof (loan as StackLoan).checkedOutAt === 'string' &&
      typeof (loan as StackLoan).dueAt === 'string'
  );
}

function sanitizeBooks(rawBooks: Book[]): Book[] {
  return rawBooks.map((b) => {
    const format =
      b.format === 'audio' || b.format === 'percent' || b.format === 'pages'
        ? b.format
        : b.provenance === 'Audiobook'
          ? 'audio'
          : 'pages';
    const totalPages = format === 'percent' ? 100 : Math.max(1, Math.round(b.totalPages || 1));
    const currentPage = Math.max(0, Math.min(totalPages, Math.round(b.currentPage || 0)));
    return {
      ...b,
      format,
      totalPages,
      currentPage,
    };
  });
}

/**
 * Normalizes and migrates v3, v4, or v5 parsed JSON state objects into canonical v5 shape.
 * Returns null if the object is invalid or missing required arrays.
 */
export function migrateStateObject(parsed: unknown): MarginaliaState | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Partial<MarginaliaState> & { version?: number };

  if (
    !Array.isArray(obj.books) ||
    !Array.isArray(obj.sessions) ||
    !Array.isArray(obj.pins)
  ) {
    return null;
  }

  const books = sanitizeBooks(obj.books);
  const clubs: Club[] =
    Array.isArray(obj.clubs) ? obj.clubs : [DEFAULT_CLUB];

  const rawClubNotes: ClubNote[] = Array.isArray(obj.clubNotes)
    ? obj.clubNotes
    : [];
  const clubNotes: ClubNote[] = rawClubNotes.map((n) => ({
    ...n,
    clubId: n.clubId ?? clubs[0]?.id ?? DEFAULT_CLUB.id,
  }));

  const firstReadingId =
    books.find((b) => b.status === 'reading')?.id ?? books[0]?.id ?? '';

  return {
    version: 5,
    theme: obj.theme === 'dark' ? 'dark' : 'light',
    ownerName:
      typeof obj.ownerName === 'string' && obj.ownerName.trim()
        ? obj.ownerName
        : 'Clara Vance',
    activeBookId:
      typeof obj.activeBookId === 'string' && obj.activeBookId
        ? obj.activeBookId
        : firstReadingId,
    books,
    sessions: obj.sessions,
    pins: obj.pins,
    clubs,
    clubNotes,
    shelves: sanitizeShelves(obj.shelves),
    stackLoans: sanitizeStackLoans(obj.stackLoans),
    stackNoteMarks:
      obj.stackNoteMarks && typeof obj.stackNoteMarks === 'object'
        ? obj.stackNoteMarks
        : {},
    noteReactions:
      obj.noteReactions && typeof obj.noteReactions === 'object'
        ? obj.noteReactions
        : {},
    seenUnlockedNoteIds: Array.isArray(obj.seenUnlockedNoteIds)
      ? obj.seenUnlockedNoteIds.filter((id): id is string => typeof id === 'string')
      : [],
    appreciatedReaders:
      obj.appreciatedReaders && typeof obj.appreciatedReaders === 'object'
        ? obj.appreciatedReaders
        : {},
    returnedCopyMoods:
      obj.returnedCopyMoods && typeof obj.returnedCopyMoods === 'object'
        ? obj.returnedCopyMoods
        : {},
  };
}

export function loadMarginaliaState(): MarginaliaState {
  try {
    const rawV5 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV5) {
      const migrated = migrateStateObject(JSON.parse(rawV5));
      if (migrated) return migrated;
    }

    // Preserve user-added books/notes seamlessly when upgrading from v4 -> v5
    const rawV4 = window.localStorage.getItem(LEGACY_V4_KEY);
    if (rawV4) {
      const migrated = migrateStateObject(JSON.parse(rawV4));
      if (migrated) {
        saveMarginaliaState(migrated);
        return migrated;
      }
    }

    // Preserve user-added books/notes seamlessly when upgrading from v3 -> v5
    const rawV3 = window.localStorage.getItem(LEGACY_V3_KEY);
    if (rawV3) {
      const migrated = migrateStateObject(JSON.parse(rawV3));
      if (migrated) {
        saveMarginaliaState(migrated);
        return migrated;
      }
    }
  } catch {
    // Fall back cleanly to seed state
  }
  const seeded = createSeedState();
  saveMarginaliaState(seeded);
  return seeded;
}

export function saveMarginaliaState(state: MarginaliaState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota / private mode errors
  }
}

export function clearMarginaliaState(): MarginaliaState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_V4_KEY);
    window.localStorage.removeItem(LEGACY_V3_KEY);
  } catch {
    // Ignore
  }
  const seeded = createSeedState();
  saveMarginaliaState(seeded);
  return seeded;
}

export function parseBackupState(raw: string): MarginaliaState | null {
  try {
    return migrateStateObject(JSON.parse(raw));
  } catch {
    return null;
  }
}
