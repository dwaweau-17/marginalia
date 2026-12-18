export type ThemeMode = 'light' | 'dark';

export type RoomId = 'clubs' | 'reading' | 'books' | 'search';

export type BookFormat = 'pages' | 'audio';

export type Provenance =
  | 'Library Loan'
  | 'Hardcover'
  | 'Paperback'
  | 'E-Reader'
  | 'Audiobook';

export type BookStatus = 'reading' | 'paused' | 'tbr' | 'finished';

export type CoverTone = 'terracotta' | 'slate' | 'olive' | 'plum' | 'ochre' | 'charcoal';

export interface Book {
  id: string;
  title: string;
  author: string;
  /** 'pages' (default) or 'audio' (totalPages/currentPage store total/current minutes) */
  format?: BookFormat;
  /** Total pages (when format='pages') or total minutes (when format='audio') */
  totalPages: number;
  /** Current page (when format='pages') or current minutes (when format='audio') */
  currentPage: number;
  provenance: Provenance;
  status: BookStatus;
  /** Local calendar date YYYY-MM-DD for Library Loan due slips */
  dueDate?: string;
  /** Optional local calendar date YYYY-MM-DD "Read by" target for non-library books */
  targetDate?: string;
  coverTone: CoverTone;
  startedAt: string;
  pausedAt?: string;
  finishedAt?: string;
  finalImpression?: string;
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
  /** Page number for print/e-book, or timestamp in minutes for audiobook */
  page: number;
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

export interface MarginaliaState {
  version: 4;
  theme: ThemeMode;
  ownerName: string;
  activeBookId: string;
  books: Book[];
  sessions: ReadingSession[];
  pins: MarginPin[];
  clubs: Club[];
  clubNotes: ClubNote[];
}
