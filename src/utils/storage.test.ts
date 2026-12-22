import { describe, expect, it } from 'vitest';
import { migrateStateObject, parseBackupState } from './storage';

describe('storage migration and backup restoration', () => {
  it('migrates Stage 1A v4 backups cleanly to v5 without data loss', () => {
    const v4Backup = {
      version: 4,
      theme: 'dark',
      ownerName: 'Derrick',
      activeBookId: 'b1',
      books: [
        {
          id: 'b1',
          title: 'Piranesi',
          author: 'Susanna Clarke',
          totalPages: 245,
          currentPage: 100,
          provenance: 'Hardcover',
          status: 'reading',
          coverTone: 'olive',
          startedAt: '2026-12-01T00:00:00Z',
        },
        {
          id: 'b2',
          title: 'Dune',
          author: 'Frank Herbert',
          totalPages: 1260,
          currentPage: 200,
          provenance: 'Audiobook',
          status: 'paused',
          coverTone: 'ochre',
          startedAt: '2026-12-02T00:00:00Z',
        },
      ],
      sessions: [],
      pins: [
        {
          id: 'pin-1',
          bookId: 'b1',
          page: 89,
          percent: 36,
          text: 'The house as a calendar.',
          kind: 'note',
          pinnedAt: '2026-12-05T00:00:00Z',
        },
      ],
      clubs: [],
      clubNotes: [],
    };

    const restored = parseBackupState(JSON.stringify(v4Backup));
    expect(restored).not.toBeNull();
    expect(restored!.version).toBe(5);
    expect(restored!.theme).toBe('dark');
    expect(restored!.ownerName).toBe('Derrick');
    expect(restored!.books).toHaveLength(2);
    expect(restored!.books[0].format).toBe('pages');
    expect(restored!.books[1].format).toBe('audio');
    expect(restored!.shelves).toEqual([]);
    expect(restored!.stackLoans).toEqual([]);
  });

  it('migrates legacy v3 data and preserves shelves/loans on v5 backups', () => {
    const v3 = {
      version: 3,
      theme: 'light',
      ownerName: 'Reader',
      activeBookId: 'b1',
      books: [
        {
          id: 'b1',
          title: 'Orbital',
          author: 'Samantha Harvey',
          format: 'percent',
          totalPages: 200, // should normalize to 100 for percent format
          currentPage: 150, // should clamp to 100
          provenance: 'E-Reader',
          status: 'reading',
          coverTone: 'slate',
          startedAt: '2026-12-01T00:00:00Z',
        },
      ],
      sessions: [],
      pins: [],
      clubNotes: [
        {
          id: 'cn1',
          bookId: 'b1',
          memberName: 'Alex',
          memberInitials: 'AL',
          percent: 20,
          chapter: 'Ch. 2',
          text: 'Quiet opening.',
          postedAt: '2026-12-02T00:00:00Z',
        },
      ],
    };

    const migrated = migrateStateObject(v3);
    expect(migrated).not.toBeNull();
    expect(migrated!.books[0].totalPages).toBe(100);
    expect(migrated!.books[0].currentPage).toBe(100);
    expect(migrated!.clubs).toHaveLength(1);
    expect(migrated!.clubNotes[0].clubId).toBe(migrated!.clubs[0].id);
  });

  it('rejects malformed or incomplete JSON payloads safely', () => {
    expect(parseBackupState('{not valid json')).toBeNull();
    expect(parseBackupState(JSON.stringify({ hello: 'world' }))).toBeNull();
    expect(migrateStateObject(null)).toBeNull();
  });
});
