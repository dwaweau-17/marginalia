import { describe, expect, it } from 'vitest';
import {
  doesStackCopyMatchBook,
  findMatchingStackCopies,
  LOCAL_STACK_COPIES,
} from './stacksCatalog';
import { isNoteUnlocked } from '../utils/pacing';

describe('The Stacks local copy matching & spoiler unlocking', () => {
  it('matches books cleanly by Open Library workKey or normalized title/author', () => {
    const piranesiMatches = findMatchingStackCopies({
      workKey: '/works/OL20881964W',
      title: 'Piranesi (Deluxe Edition)',
      author: 'Susanna Clarke',
    });
    expect(piranesiMatches).toHaveLength(2);

    const piranesiCopy = piranesiMatches[0];
    expect(
      doesStackCopyMatchBook(piranesiCopy, {
        title: 'Piranesi',
        author: 'Susanna Clarke',
      })
    ).toBe(true);

    expect(
      doesStackCopyMatchBook(piranesiCopy, {
        title: 'Orbital',
        author: 'Samantha Harvey',
      })
    ).toBe(false);
  });

  it('keeps future notes sealed and unlocks notes progressively by percent', () => {
    const piranesiCopy = LOCAL_STACK_COPIES.find((c) => c.id === 'stack-piranesi-mk')!;
    // At 66% (seed Piranesi position), notes at 11, 28, 47, 62 unlock; 74 and 91 stay sealed
    const unlockedAt66 = piranesiCopy.notes.filter((n) => isNoteUnlocked(n.percent, 66));
    const lockedAt66 = piranesiCopy.notes.filter((n) => !isNoteUnlocked(n.percent, 66));
    expect(unlockedAt66).toHaveLength(4);
    expect(lockedAt66).toHaveLength(2);

    // At 100%, every note unlocks
    const unlockedAt100 = piranesiCopy.notes.filter((n) => isNoteUnlocked(n.percent, 100));
    expect(unlockedAt100).toHaveLength(piranesiCopy.notes.length);
  });

  it('matches Malice by John Gwynne across Open Library workKeys and subtitle variants', () => {
    const byPrimaryKey = findMatchingStackCopies({
      workKey: '/works/OL19347291W',
      title: 'Malice',
      author: 'John Gwynne',
    });
    expect(byPrimaryKey).toHaveLength(2);

    const byAltKey = findMatchingStackCopies({
      workKey: '/works/OL19708131W',
      title: 'Malice',
      author: 'John Gwynne',
    });
    expect(byAltKey).toHaveLength(2);

    const bySubtitle = findMatchingStackCopies({
      title: 'Malice: Book One of the Faithful and the Fallen',
      author: 'John Gwynne',
    });
    expect(bySubtitle).toHaveLength(2);

    for (const copy of byPrimaryKey) {
      for (let i = 1; i < copy.notes.length; i += 1) {
        expect(copy.notes[i].percent).toBeGreaterThan(copy.notes[i - 1].percent);
      }
    }
  });
});
