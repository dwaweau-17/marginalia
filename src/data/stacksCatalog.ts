import type { Book, StackCopy } from '../types/marginalia';
import { normalizeBookKey } from '../utils/pacing';

/**
 * Handcrafted local sample annotated copies for prototyping The Stacks.
 * Zero star ratings, zero popularity metrics — just real-feeling margin notes
 * that quietly unlock % by % as you read.
 */
export const LOCAL_STACK_COPIES: StackCopy[] = [
  {
    id: 'stack-piranesi-mk',
    workKey: '/works/OL20881964W',
    bookTitle: 'Piranesi',
    bookAuthor: 'Susanna Clarke',
    defaultPages: 245,
    readerLabel: 'M. K.',
    readerInitials: 'MK',
    copyNote: 'Read slowly over three rainy evenings.',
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
    id: 'stack-lefthand-hr',
    workKey: '/works/OL59863W',
    bookTitle: 'The Left Hand of Darkness',
    bookAuthor: 'Ursula K. Le Guin',
    defaultPages: 304,
    readerLabel: 'H. Rivera',
    readerInitials: 'HR',
    copyNote: 'Margins penciled on a winter flight.',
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
    id: 'stack-cities-anon',
    workKey: '/works/OL15808W',
    bookTitle: 'Invisible Cities',
    bookAuthor: 'Italo Calvino',
    defaultPages: 165,
    readerLabel: 'A Reader',
    readerInitials: 'AR',
    copyNote: 'One or two cities each morning with coffee.',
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
    workKey: '/works/OL1807587W',
    bookTitle: 'The Shadow of the Wind',
    bookAuthor: 'Carlos Ruiz Zafón',
    defaultPages: 487,
    readerLabel: 'S. Lin',
    readerInitials: 'SL',
    copyNote: 'Second reading, five years later.',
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

export function doesStackCopyMatchBook(
  copy: StackCopy,
  book: Pick<Book, 'workKey' | 'title' | 'author'>
): boolean {
  if (copy.workKey && book.workKey && copy.workKey === book.workKey) {
    return true;
  }
  return (
    normalizeBookKey(copy.bookTitle, copy.bookAuthor) ===
    normalizeBookKey(book.title, book.author)
  );
}

export function getStackCopyById(copyId: string): StackCopy | undefined {
  return LOCAL_STACK_COPIES.find((c) => c.id === copyId);
}
