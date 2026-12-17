export type ThemeMode = 'light' | 'dark';

export type RoomId = 'clubs' | 'reading' | 'books';

export type Provenance =
  | 'Library Loan'
  | 'Hardcover'
  | 'Paperback'
  | 'E-Reader';

export type BookStatus = 'reading' | 'paused' | 'tbr' | 'finished';

export type CoverTone = 'terracotta' | 'slate' | 'olive' | 'plum' | 'ochre' | 'charcoal';

export interface Book {
  id: string;
  title: string;
  author: string;
  totalPages: number;
  currentPage: number;
  provenance: Provenance;
  status: BookStatus;
  /** Local calendar date YYYY-MM-DD for library loan due slips */
  dueDate?: string;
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
