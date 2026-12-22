import type { Book, StackCopy, StackMoodTag } from '../types/marginalia';
import { normalizeBookKey } from '../utils/pacing';

export const STACK_MOOD_OPTIONS: StackMoodTag[] = [
  'Analytical',
  'Emotional',
  'Quote-heavy',
  'Dry humor',
  'Reflective',
  'Re-read',
];

/**
 * Handcrafted local sample annotated copies for prototyping The Stacks.
 * Zero star ratings, zero popularity metrics — just real-feeling margin notes
 * that quietly unlock % by % as you read.
 * Note: Piranesi has two distinct copies to demo the shuffle (`↻`) interaction,
 * and reader `reader-mk` annotated both Piranesi and Invisible Cities to demo
 * anonymous silent reader affinity!
 */
export const LOCAL_STACK_COPIES: StackCopy[] = [
  {
    id: 'stack-malice-rk',
    readerId: 'reader-rk',
    workKey: '/works/OL19347291W',
    altWorkKeys: ['/works/OL19708131W'],
    bookTitle: 'Malice',
    bookAuthor: 'John Gwynne',
    defaultPages: 644,
    readerLabel: 'R. K.',
    readerInitials: 'RK',
    copyNote: 'Slow start, then I could not put the second half down.',
    moodTags: ['Emotional', 'Reflective'],
    coverTone: 'charcoal',
    notes: [
      {
        id: 'sn-mal-1',
        percent: 6,
        kind: 'note',
        text: 'Evnis already gives me a pit in my stomach. Opening with quiet scheming instead of a big battle sets such an uneasy tone for the rest of the Banished Lands.',
      },
      {
        id: 'sn-mal-2',
        percent: 15,
        kind: 'note',
        text: 'Maquin might already be my favorite character in this book. After that giant ambush, his blunt refusal to romanticize war feels completely earned.',
      },
      {
        id: 'sn-mal-3',
        percent: 24,
        kind: 'note',
        text: 'Cywen has twice the grit of half the warriors around Dun Carreg — every time she steps in for Corban I like her more.',
      },
      {
        id: 'sn-mal-4',
        percent: 39,
        kind: 'note',
        text: 'I would protect Storm with my life. That whole scene with Corban standing his ground over a wolven pup finally made him feel like he is growing into himself.',
      },
      {
        id: 'sn-mal-5',
        percent: 51,
        kind: 'note',
        text: 'Watching Kastell try to do the honorable thing while Jael poisons every room around him is genuinely infuriating. Thank goodness Maquin never stops telling him the truth.',
      },
      {
        id: 'sn-mal-6',
        percent: 63,
        kind: 'note',
        text: 'Veradis is breaking my heart a little. He is so earnest and loyal to Nathair that you can feel how badly that devotion is going to cost him.',
      },
      {
        id: 'sn-mal-7',
        percent: 74,
        kind: 'note',
        text: 'Gwynne does such a good job with Camlin — giving a ragged outlaw crew in the freezing Darkwood an actual conscience instead of making them cardboard villains.',
      },
      {
        id: 'sn-mal-8',
        percent: 85,
        kind: 'note',
        text: 'Everything that felt slow in the first hundred pages just snapped together at once. I stayed up way past midnight reading these chapters.',
      },
      {
        id: 'sn-mal-9',
        percent: 95,
        kind: 'note',
        text: 'That ending left me staring at the wall. Immediately reaching for Valour — I have never seen a first book leave every single board piece scattered like this.',
      },
    ],
  },
  {
    id: 'stack-malice-tb',
    readerId: 'reader-tb',
    workKey: '/works/OL19347291W',
    altWorkKeys: ['/works/OL19708131W'],
    bookTitle: 'Malice',
    bookAuthor: 'John Gwynne',
    defaultPages: 644,
    readerLabel: 'T. B.',
    readerInitials: 'TB',
    copyNote: 'Kept a running tally of who I actually trust in the Banished Lands (very short list).',
    moodTags: ['Analytical', 'Dry humor'],
    coverTone: 'terracotta',
    notes: [
      {
        id: 'sn-mal2-1',
        percent: 9,
        kind: 'note',
        text: 'Classic epic fantasy setup on the surface, except the world feels muddy, cold, and genuinely dangerous right out of the gate. Nobody here looks clean.',
      },
      {
        id: 'sn-mal2-2',
        percent: 21,
        kind: 'note',
        text: 'Gar in the stables is 100% hiding a past. Quiet older men who happen to notice every single detail in a fantasy novel are never just horse handlers.',
      },
      {
        id: 'sn-mal2-3',
        percent: 37,
        kind: 'note',
        text: 'The contrast between Corban’s ordinary smithy-yard problems and the political rot building in the courts is sneaky good — you don’t notice the walls closing in until they already have.',
      },
      {
        id: 'sn-mal2-4',
        percent: 48,
        kind: 'note',
        text: 'Every Veradis chapter feels like watching a very good man walk cheerfully into a very dark room while insisting the lamp is fine.',
      },
      {
        id: 'sn-mal2-5',
        percent: 66,
        kind: 'note',
        text: 'John Gwynne writes shield-wall and melee combat with an actual sense of weight and mud. You can tell when people are exhausted, not just trading choreographed swings.',
      },
      {
        id: 'sn-mal2-6',
        percent: 81,
        kind: 'note',
        text: 'I love that Cywen refuses to sit quietly on the sidelines while the men argue politics. Easily the sharpest instincts in Dun Carreg.',
      },
      {
        id: 'sn-mal2-7',
        percent: 93,
        kind: 'note',
        text: 'Well, my list of characters I trust just got cut in half. What a ruthless last hundred pages.',
      },
    ],
  },
  {
    id: 'stack-piranesi-mk',
    readerId: 'reader-mk',
    workKey: '/works/OL20881964W',
    bookTitle: 'Piranesi',
    bookAuthor: 'Susanna Clarke',
    defaultPages: 245,
    readerLabel: 'M. K.',
    readerInitials: 'MK',
    copyNote: 'Read slowly over three rainy evenings.',
    moodTags: ['Reflective', 'Quote-heavy'],
    coverTone: 'olive',
    notes: [
      {
        id: 'sn-pir-1',
        percent: 11,
        chapter: 'Part 1',
        kind: 'note',
        text: 'The way he indexes every vestibule and tide makes loneliness feel strangely ceremonial instead of sad.',
      },
      {
        id: 'sn-pir-2',
        percent: 28,
        chapter: 'Part 2',
        kind: 'quote',
        text: '“The Beauty of the House is immeasurable; its Kindness infinite.”',
      },
      {
        id: 'sn-pir-3',
        percent: 47,
        chapter: 'Part 3',
        kind: 'note',
        text: 'Notice how polite he stays even when the Other starts contradicting his own earlier notes. I stopped trusting the Other right here.',
      },
      {
        id: 'sn-pir-4',
        percent: 62,
        chapter: 'Part 4',
        kind: 'note',
        text: 'Reading the missing journal pages felt like watching someone reconstruct their own handwriting from scratch.',
      },
      {
        id: 'sn-pir-5',
        percent: 74,
        chapter: 'Part 5',
        kind: 'note',
        text: 'The flood scene hit much harder than I expected — the House was never a prison to him, it was shelter.',
      },
      {
        id: 'sn-pir-6',
        percent: 91,
        chapter: 'Part 7',
        kind: 'note',
        text: 'That final walk through the park, still seeing statues in ordinary people, is going to stay with me for a long time.',
      },
    ],
  },
  {
    id: 'stack-piranesi-dj',
    readerId: 'reader-dj',
    workKey: '/works/OL20881964W',
    bookTitle: 'Piranesi',
    bookAuthor: 'Susanna Clarke',
    defaultPages: 245,
    readerLabel: 'D. J.',
    readerInitials: 'DJ',
    copyNote: 'Second reading — tracking every clue about the Other.',
    moodTags: ['Analytical', 'Re-read'],
    coverTone: 'slate',
    notes: [
      {
        id: 'sn-pir2-1',
        percent: 8,
        chapter: 'Part 1',
        kind: 'note',
        text: 'On a re-read, every single item the Other supplies (polished shoes, batteries, dry bowls) practically shouts the twist.',
      },
      {
        id: 'sn-pir2-2',
        percent: 33,
        chapter: 'Part 2',
        kind: 'note',
        text: 'Look at the albatross nesting schedule — Clarke sneaks the exact timeline into his bird observations.',
      },
      {
        id: 'sn-pir2-3',
        percent: 55,
        chapter: 'Part 3',
        kind: 'note',
        text: 'The sudden shift in handwriting voice when he quotes Ketterley’s older journal is masterclass pacing.',
      },
      {
        id: 'sn-pir2-4',
        percent: 79,
        chapter: 'Part 5',
        kind: 'note',
        text: 'Raphael’s kindness feels grounded and ordinary on purpose — the exact foil to Ketterley’s obsession with grand secrets.',
      },
      {
        id: 'sn-pir2-5',
        percent: 94,
        chapter: 'Part 7',
        kind: 'note',
        text: 'Notice he stops capitalizing some nouns near the end, except the ones that still matter most.',
      },
    ],
  },
  {
    id: 'stack-lefthand-hr',
    readerId: 'reader-hr',
    workKey: '/works/OL59863W',
    bookTitle: 'The Left Hand of Darkness',
    bookAuthor: 'Ursula K. Le Guin',
    defaultPages: 304,
    readerLabel: 'H. Rivera',
    readerInitials: 'HR',
    copyNote: 'Margins penciled on a winter flight.',
    moodTags: ['Analytical', 'Quote-heavy'],
    coverTone: 'slate',
    notes: [
      {
        id: 'sn-lh-1',
        percent: 14,
        chapter: 'Ch. 3',
        kind: 'note',
        text: 'Genly keeps misreading Estraven because he expects Earth-style diplomacy. Every conversation here is happening on two tracks.',
      },
      {
        id: 'sn-lh-2',
        percent: 35,
        chapter: 'Ch. 7',
        kind: 'quote',
        text: '“To learn which questions are unanswerable, and not to answer them: this skill is most needful in times of stress and darkness.”',
      },
      {
        id: 'sn-lh-3',
        percent: 58,
        chapter: 'Ch. 12',
        kind: 'note',
        text: 'Once the narrative hands the voice to Estraven, everything from the first half flips into focus.',
      },
      {
        id: 'sn-lh-4',
        percent: 79,
        chapter: 'Ch. 16',
        kind: 'note',
        text: 'Out on the Gobrin Ice the book strips away politics completely — just two people pulling a sledge and finally hearing each other.',
      },
      {
        id: 'sn-lh-5',
        percent: 88,
        chapter: 'Ch. 18',
        kind: 'quote',
        text: '“Light is the left hand of darkness and darkness the right hand of light.”',
      },
      {
        id: 'sn-lh-6',
        percent: 96,
        chapter: 'Ch. 20',
        kind: 'note',
        text: 'When the ship finally lands and the crew feels loud and alien to Genly — that single shift proves how deeply Winter changed him.',
      },
    ],
  },
  {
    id: 'stack-cities-mk',
    readerId: 'reader-mk',
    workKey: '/works/OL15808W',
    bookTitle: 'Invisible Cities',
    bookAuthor: 'Italo Calvino',
    defaultPages: 165,
    readerLabel: 'M. K.',
    readerInitials: 'MK',
    copyNote: 'One or two cities each morning with coffee.',
    moodTags: ['Reflective', 'Quote-heavy'],
    coverTone: 'ochre',
    notes: [
      {
        id: 'sn-ic-1',
        percent: 12,
        chapter: 'Ch. 1',
        kind: 'note',
        text: 'Impossible to rush this book — every two-page city deserves a pause afterward.',
      },
      {
        id: 'sn-ic-2',
        percent: 31,
        chapter: 'Ch. 3',
        kind: 'quote',
        text: '“The city, however, does not tell its past, but contains it like the lines of a hand.”',
      },
      {
        id: 'sn-ic-3',
        percent: 54,
        chapter: 'Ch. 5',
        kind: 'note',
        text: 'Marco Polo admitting every city is really Venice made me smile out loud on the train.',
      },
      {
        id: 'sn-ic-4',
        percent: 76,
        chapter: 'Ch. 7',
        kind: 'note',
        text: 'The chessboard dialogue with Kublai Khan turns the whole book inside out — a wooden square containing forests and shipyards.',
      },
      {
        id: 'sn-ic-5',
        percent: 93,
        chapter: 'Ch. 9',
        kind: 'quote',
        text: '“Seek and learn to recognize who and what, in the midst of the inferno, are not inferno, then make them endure, give them space.”',
      },
    ],
  },
  {
    id: 'stack-shadow-sl',
    readerId: 'reader-sl',
    workKey: '/works/OL1807587W',
    bookTitle: 'The Shadow of the Wind',
    bookAuthor: 'Carlos Ruiz Zafón',
    defaultPages: 487,
    readerLabel: 'S. Lin',
    readerInitials: 'SL',
    copyNote: 'Second reading, five years later.',
    moodTags: ['Emotional', 'Re-read'],
    coverTone: 'charcoal',
    notes: [
      {
        id: 'sn-sw-1',
        percent: 10,
        chapter: 'Part 1',
        kind: 'note',
        text: 'Knowing how it ends makes Daniel’s very first morning at the Cemetery of Forgotten Books feel twice as poignant.',
      },
      {
        id: 'sn-sw-2',
        percent: 26,
        chapter: 'Part 2',
        kind: 'note',
        text: 'Fermín steals every single room he walks into. Best sidekick in modern gothic fiction.',
      },
      {
        id: 'sn-sw-3',
        percent: 38,
        chapter: 'Part 3',
        kind: 'quote',
        text: '“Books are mirrors: you only see in them what you already have inside you.”',
      },
      {
        id: 'sn-sw-4',
        percent: 55,
        chapter: 'Part 4',
        kind: 'note',
        text: 'The way Barcelona’s postwar history quietly sits behind every family secret is what separates this from a simple mystery.',
      },
      {
        id: 'sn-sw-5',
        percent: 82,
        chapter: 'Part 6',
        kind: 'note',
        text: 'Nuria’s manuscript is the emotional heart of the whole novel — I read all forty pages in one sitting.',
      },
    ],
  },
];

function stripBookSubtitle(title: string): string {
  return title.split(/[:(]/)[0].trim();
}

export function doesStackCopyMatchBook(
  copy: StackCopy,
  book: Pick<Book, 'workKey' | 'title' | 'author'>
): boolean {
  if (book.workKey) {
    if (copy.workKey && copy.workKey === book.workKey) {
      return true;
    }
    if (copy.altWorkKeys?.includes(book.workKey)) {
      return true;
    }
  }
  if (
    normalizeBookKey(copy.bookTitle, copy.bookAuthor) ===
    normalizeBookKey(book.title, book.author)
  ) {
    return true;
  }
  // Fallback: match base title (before subtitle/series parenthetical) when author matches
  const baseBookTitle = stripBookSubtitle(book.title);
  const baseCopyTitle = stripBookSubtitle(copy.bookTitle);
  return (
    Boolean(book.author.trim()) &&
    normalizeBookKey(baseCopyTitle, copy.bookAuthor) ===
      normalizeBookKey(baseBookTitle, book.author)
  );
}

export function findMatchingStackCopies(
  book: Pick<Book, 'workKey' | 'title' | 'author'>,
  copies: StackCopy[] = LOCAL_STACK_COPIES
): StackCopy[] {
  return copies.filter((copy) => doesStackCopyMatchBook(copy, book));
}

export function getStackCopyById(copyId: string): StackCopy | undefined {
  return LOCAL_STACK_COPIES.find((c) => c.id === copyId);
}
