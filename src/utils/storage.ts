import type { Club, MarginaliaState } from '../types/marginalia';
import { createSeedState } from '../data/seed';

export const STORAGE_KEY = 'marginalia_stage1a_v4';
const LEGACY_V3_KEY = 'marginalia_stage1a_v3';

const DEFAULT_CLUB: Club = {
  id: 'club-autumn-folio',
  name: 'Autumn Folio Club',
  bookId: 'book-shadow-wind',
  memberCount: 8,
  memberInitials: ['ML', 'JO', 'ST', 'EB'],
};

export function loadMarginaliaState(): MarginaliaState {
  try {
    const rawV4 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV4) {
      const parsed = JSON.parse(rawV4) as Partial<MarginaliaState>;
      if (
        parsed &&
        parsed.version === 4 &&
        Array.isArray(parsed.books) &&
        Array.isArray(parsed.sessions) &&
        Array.isArray(parsed.pins) &&
        Array.isArray(parsed.clubs) &&
        Array.isArray(parsed.clubNotes)
      ) {
        return {
          version: 4,
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
          ownerName:
            typeof parsed.ownerName === 'string' && parsed.ownerName.trim()
              ? parsed.ownerName
              : 'Clara Vance',
          activeBookId:
            typeof parsed.activeBookId === 'string'
              ? parsed.activeBookId
              : parsed.books[0]?.id ?? '',
          books: parsed.books,
          sessions: parsed.sessions,
          pins: parsed.pins,
          clubs: parsed.clubs,
          clubNotes: parsed.clubNotes,
        };
      }
    }

    // Preserve user-added books/notes when upgrading from v3 -> v4
    const rawV3 = window.localStorage.getItem(LEGACY_V3_KEY);
    if (rawV3) {
      const legacy = JSON.parse(rawV3) as Partial<MarginaliaState>;
      if (
        legacy &&
        Array.isArray(legacy.books) &&
        Array.isArray(legacy.sessions) &&
        Array.isArray(legacy.pins) &&
        Array.isArray(legacy.clubNotes)
      ) {
        const migrated: MarginaliaState = {
          version: 4,
          theme: legacy.theme === 'dark' ? 'dark' : 'light',
          ownerName:
            typeof legacy.ownerName === 'string' && legacy.ownerName.trim()
              ? legacy.ownerName
              : 'Clara Vance',
          activeBookId:
            typeof legacy.activeBookId === 'string'
              ? legacy.activeBookId
              : legacy.books[0]?.id ?? '',
          books: legacy.books,
          sessions: legacy.sessions,
          pins: legacy.pins,
          clubs: [DEFAULT_CLUB],
          clubNotes: legacy.clubNotes.map((n) => ({
            ...n,
            clubId: n.clubId ?? DEFAULT_CLUB.id,
          })),
        };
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
    const parsed = JSON.parse(raw) as Partial<MarginaliaState>;
    if (
      !parsed ||
      !Array.isArray(parsed.books) ||
      !Array.isArray(parsed.sessions) ||
      !Array.isArray(parsed.pins)
    ) {
      return null;
    }
    return {
      version: 4,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      ownerName:
        typeof parsed.ownerName === 'string' && parsed.ownerName.trim()
          ? parsed.ownerName
          : 'Clara Vance',
      activeBookId:
        typeof parsed.activeBookId === 'string'
          ? parsed.activeBookId
          : parsed.books[0]?.id ?? '',
      books: parsed.books,
      sessions: parsed.sessions,
      pins: parsed.pins,
      clubs: Array.isArray(parsed.clubs) ? parsed.clubs : [DEFAULT_CLUB],
      clubNotes: Array.isArray(parsed.clubNotes) ? parsed.clubNotes : [],
    };
  } catch {
    return null;
  }
}
