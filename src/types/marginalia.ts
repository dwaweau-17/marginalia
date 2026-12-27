export type ThemeMode = 'light' | 'dark';

export type RoomId = 'clubs' | 'reading' | 'books' | 'search';

export type BookFormat = 'pages' | 'audio' | 'percent';

export type Provenance =
  | 'Library Loan'
  | 'Hardcover'
  | 'Paperback'
  | 'E-Reader'
  | 'Audiobook';

export type BookStatus = 'reading' | 'paused' | 'tbr' | 'finished' | 'dnf';

export type CoverTone = 'terracotta' | 'slate' | 'olive' | 'plum' | 'ochre' | 'charcoal';

export type CoverMode = 'cloth' | 'catalog' | 'upload';

export type StackMoodTag =
  | 'Analytical'
  | 'Emotional'
  | 'Quote-heavy'
  | 'Dry humor'
  | 'Reflective'
  | 'Re-read';

export type MarginMarkKind = 'felt' | 'thought' | 'different';

export interface UserShelf {
  id: string;
  name: string;
}

export interface ReadRecord {
  startedAt: string;
  finishedAt?: string;
  finalImpression?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  /** 'pages' (default), 'audio' (stored in minutes), or 'percent' (0–100 directly) */
  format?: BookFormat;
  /** Total pages ('pages'), total minutes ('audio'), or 100 ('percent') */
  totalPages: number;
  /** Current page ('pages'), current minutes ('audio'), or current % ('percent') */
  currentPage: number;
  /** Optional copy type — only shown as a stamp when intentionally chosen */
  provenance?: Provenance;
  /** True once user confirmed or edited length, picked an edition, or uses % / audio */
  lengthVerified?: boolean;
  status: BookStatus;
  /** Local calendar date YYYY-MM-DD for Library Loan due slips */
  dueDate?: string;
  /** Optional local calendar date YYYY-MM-DD "Read by" target for non-library books */
  targetDate?: string;
  coverTone: CoverTone;
  /** Which cover display mode is active: catalog art, private local photo, or cloth color */
  coverMode?: CoverMode;
  /** Selected edition cover URL from catalog search (e.g., Open Library) */
  coverUrl?: string;
  /** Private local compressed photo data URL (never synced or shared publicly) */
  customCoverDataUrl?: string;
  /** Canonical work key from catalog (e.g., "/works/OL...") for cross-edition matching */
  workKey?: string;
  /** Optional ISBN from catalog search */
  isbn?: string;
  /** Custom user shelf IDs this book belongs to */
  shelfIds?: string[];
  startedAt: string;
  pausedAt?: string;
  finishedAt?: string;
  dnfAt?: string;
  finalImpression?: string;
  /** Archived past read-throughs preserved when starting a re-read */
  readHistory?: ReadRecord[];
}

export interface ReadingSession {
  id: string;
  bookId: string;
  fromPage: number;
  toPage: number;
  impression?: string;
  loggedAt: string;
}

export interface MarginPin {
  id: string;
  bookId: string;
  /** Page number ('pages'), timestamp in minutes ('audio'), or percent ('percent') */
  page: number;
  /** Always synchronized with page/totalPages (0–100) for edition-safe anchoring */
  percent: number;
  text: string;
  kind: 'quote' | 'note';
  pinnedAt: string;
}

export interface Club {
  id: string;
  name: string;
  bookId: string;
  memberCount: number;
  memberInitials: string[];
}

export interface ClubNote {
  id: string;
  clubId?: string;
  bookId: string;
  memberName: string;
  memberInitials: string;
  /** Edition-independent percentage progress (0–100) used for unlock gating */
  percent: number;
  /** Chapter label shown alongside percentage, e.g. "Ch. 14" */
  chapter: string;
  text: string;
  postedAt: string;
}

export interface StackNote {
  id: string;
  /** Edition-independent percentage progress (0–100) used for unlock gating */
  percent: number;
  chapter?: string;
  kind: 'note' | 'quote';
  text: string;
}

export interface StackCopy {
  id: string;
  /** Stable anonymous reader token (never exposes real identity) for silent affinity */
  readerId: string;
  /** Canonical catalog work key (optional) + title/author for matching */
  workKey?: string;
  /** Additional known Open Library duplicate work keys for the same book */
  altWorkKeys?: string[];
  bookTitle: string;
  bookAuthor: string;
  defaultPages: number;
  readerLabel: string;
  readerInitials: string;
  /** Quiet 1-line note about the copy (zero ratings or scores) */
  copyNote: string;
  /** Non-judgmental style tags contributed by borrowers */
  moodTags: StackMoodTag[];
  coverTone: CoverTone;
  notes: StackNote[];
}

export interface StackLoan {
  copyId: string;
  bookId: string;
  checkedOutAt: string;
  /** Local YYYY-MM-DD date when the borrowed annotated copy returns to The Stacks */
  dueAt: string;
}

export interface MarginaliaState {
  version: 5;
  theme: ThemeMode;
  ownerName: string;
  activeBookId: string;
  books: Book[];
  sessions: ReadingSession[];
  pins: MarginPin[];
  clubs: Club[];
  clubNotes: ClubNote[];
  shelves: UserShelf[];
  stackLoans: StackLoan[];
  /** Quiet margin marks (legacy, kept optional for v5 storage compatibility) */
  stackNoteMarks?: Record<string, MarginMarkKind>;
  /** Emoji reactions on shared/club notes (private to lender on Stacks copies; shared in clubs) */
  noteReactions?: Record<string, string[]>;
  /** Shared/club note IDs the reader has already viewed after unlocking */
  seenUnlockedNoteIds?: string[];
  /** Anonymous readerIds the user privately marked "I'd read another copy by this reader" */
  appreciatedReaders?: Record<string, { lastBookTitle: string; savedAt: string }>;
  /** Optional mood tags the user contributed upon returning a copy (keyed by StackCopy.id) */
  returnedCopyMoods?: Record<string, StackMoodTag[]>;
}
