import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  Book,
  BookFormat,
  Club,
  CoverTone,
  MarginaliaState,
  MarginPin,
  Provenance,
} from '../types/marginalia';
import { addDaysFromToday } from '../utils/pacing';
import {
  clearMarginaliaState,
  loadMarginaliaState,
  saveMarginaliaState,
} from '../utils/storage';

const PRESET_COVER_TONES: CoverTone[] = [
  'charcoal',
  'slate',
  'olive',
  'terracotta',
  'ochre',
  'plum',
];

export interface LogSessionInput {
  bookId: string;
  /** Page number (print/e-book) or minutes (audiobook) */
  toPage: number;
  noteText?: string;
  noteKind?: 'note' | 'quote';
}

export interface PinPageInput {
  bookId: string;
  /** Page number (print/e-book) or timestamp in minutes (audiobook) */
  page: number;
  text: string;
  kind: 'quote' | 'note';
}

export interface AddBookInput {
  title: string;
  author: string;
  format: BookFormat;
  totalPages: number;
  currentPage: number;
  provenance: Provenance;
  dueDate?: string;
  targetDate?: string;
}

export interface EditBookInput {
  title: string;
  author: string;
  format: BookFormat;
  totalPages: number;
  currentPage: number;
  provenance: Provenance;
  dueDate?: string;
  targetDate?: string;
}

export interface AddClubInput {
  name: string;
  bookId: string;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function pickRandomCoverTone(avoidTone?: CoverTone): CoverTone {
  const pool = avoidTone
    ? PRESET_COVER_TONES.filter((t) => t !== avoidTone)
    : PRESET_COVER_TONES;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function useMarginaliaStore() {
  const [state, setState] = useState<MarginaliaState>(() => loadMarginaliaState());

  useEffect(() => {
    saveMarginaliaState(state);
  }, [state]);

  const readingBooks = useMemo(
    () => state.books.filter((b) => b.status === 'reading'),
    [state.books]
  );

  const upNextBooks = useMemo(() => {
    const paused = state.books.filter((b) => b.status === 'paused');
    const tbr = state.books.filter((b) => b.status === 'tbr');
    return [...paused, ...tbr];
  }, [state.books]);

  const finishedBooks = useMemo(
    () => state.books.filter((b) => b.status === 'finished'),
    [state.books]
  );

  const activeBook = useMemo(
    () => readingBooks.find((b) => b.id === state.activeBookId) ?? readingBooks[0],
    [readingBooks, state.activeBookId]
  );

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const selectBook = useCallback((bookId: string) => {
    setState((prev) => ({ ...prev, activeBookId: bookId }));
  }, []);

  /** Updates dueDate (for library loans) or targetDate (for non-library books; pass '' to clear) */
  const updateBookDate = useCallback((bookId: string, nextDate: string) => {
    setState((prev) => ({
      ...prev,
      books: prev.books.map((b) => {
        if (b.id !== bookId) return b;
        if (b.provenance === 'Library Loan') {
          return { ...b, dueDate: nextDate || undefined };
        }
        return { ...b, targetDate: nextDate || undefined };
      }),
    }));
  }, []);

  const logSession = useCallback((input: LogSessionInput) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const targetBook = prev.books.find((b) => b.id === input.bookId);
      if (!targetBook) return prev;

      const clampedTo = Math.max(0, Math.min(targetBook.totalPages, Math.round(input.toPage)));
      const fromPage = Math.min(targetBook.currentPage, clampedTo);
      const trimmedNote = input.noteText?.trim() || undefined;
      const reachedEnd = clampedTo >= targetBook.totalPages;

      const updatedBooks: Book[] = prev.books.map((b) => {
        if (b.id !== input.bookId) return b;
        return {
          ...b,
          currentPage: clampedTo,
          status: reachedEnd ? 'finished' : b.status,
          finishedAt: reachedEnd ? now : b.finishedAt,
          finalImpression:
            reachedEnd && trimmedNote ? trimmedNote : b.finalImpression,
        };
      });

      const nextReading = updatedBooks.filter((b) => b.status === 'reading');
      const nextActiveId = reachedEnd
        ? nextReading[0]?.id ?? prev.activeBookId
        : input.bookId;

      const nextPins: MarginPin[] = trimmedNote
        ? [
            {
              id: makeId('pin'),
              bookId: input.bookId,
              page: targetBook.format === 'audio' ? clampedTo : Math.max(1, clampedTo),
              percent: Math.round((clampedTo / Math.max(1, targetBook.totalPages)) * 100),
              text: trimmedNote,
              kind: input.noteKind ?? 'note',
              pinnedAt: now,
            },
            ...prev.pins,
          ]
        : prev.pins;

      return {
        ...prev,
        activeBookId: nextActiveId,
        books: updatedBooks,
        pins: nextPins,
        sessions: [
          {
            id: makeId('sess'),
            bookId: input.bookId,
            fromPage,
            toPage: clampedTo,
            impression: trimmedNote,
            loggedAt: now,
          },
          ...prev.sessions,
        ],
      };
    });
  }, []);

  const pinPage = useCallback((input: PinPageInput) => {
    const trimmed = input.text.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    setState((prev) => {
      const targetBook = prev.books.find((b) => b.id === input.bookId);
      const isAudio = targetBook?.format === 'audio' || targetBook?.provenance === 'Audiobook';
      const maxUnit = targetBook ? targetBook.totalPages : 9999;
      const minUnit = isAudio ? 0 : 1;
      const clampedUnit = Math.max(minUnit, Math.min(maxUnit, Math.round(input.page)));
      const percent = targetBook
        ? Math.round((clampedUnit / Math.max(1, targetBook.totalPages)) * 100)
        : 0;
      return {
        ...prev,
        pins: [
          {
            id: makeId('pin'),
            bookId: input.bookId,
            page: clampedUnit,
            percent,
            text: trimmed,
            kind: input.kind,
            pinnedAt: now,
          },
          ...prev.pins,
        ],
      };
    });
  }, []);

  const addBook = useCallback((input: AddBookInput) => {
    const now = new Date().toISOString();
    const totalPages = Math.max(1, Math.round(input.totalPages));
    const currentPage = Math.max(0, Math.min(totalPages, Math.round(input.currentPage)));
    const newId = makeId('book');

    setState((prev) => {
      const topBook = prev.books.find((b) => b.status === 'reading');
      const isLibrary = input.provenance === 'Library Loan';
      const newBook: Book = {
        id: newId,
        title: input.title.trim(),
        author: input.author.trim(),
        format: input.format,
        totalPages,
        currentPage,
        provenance: input.provenance,
        status: currentPage >= totalPages ? 'finished' : 'reading',
        dueDate: isLibrary && input.dueDate ? input.dueDate : undefined,
        targetDate: !isLibrary && input.targetDate ? input.targetDate : undefined,
        coverTone: pickRandomCoverTone(topBook?.coverTone),
        startedAt: now,
        finishedAt: currentPage >= totalPages ? now : undefined,
      };

      return {
        ...prev,
        activeBookId: newBook.status === 'reading' ? newId : prev.activeBookId,
        books: [newBook, ...prev.books],
      };
    });
  }, []);

  const editBook = useCallback((bookId: string, updates: EditBookInput) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const totalPages = Math.max(1, Math.round(updates.totalPages));
      const currentPage = Math.max(0, Math.min(totalPages, Math.round(updates.currentPage)));
      const reachedEnd = currentPage >= totalPages;
      const isLibrary = updates.provenance === 'Library Loan';

      const updatedBooks: Book[] = prev.books.map((b) => {
        if (b.id !== bookId) return b;
        return {
          ...b,
          title: updates.title.trim(),
          author: updates.author.trim(),
          format: updates.format,
          totalPages,
          currentPage,
          provenance: updates.provenance,
          dueDate: isLibrary && updates.dueDate ? updates.dueDate : undefined,
          targetDate: !isLibrary && updates.targetDate ? updates.targetDate : undefined,
          status: reachedEnd ? 'finished' : b.status === 'finished' ? 'reading' : b.status,
          finishedAt: reachedEnd ? b.finishedAt ?? now : undefined,
        };
      });

      const nextReading = updatedBooks.filter((b) => b.status === 'reading');
      const activeStillReading = nextReading.some((b) => b.id === prev.activeBookId);

      return {
        ...prev,
        activeBookId: activeStillReading
          ? prev.activeBookId
          : nextReading[0]?.id ?? prev.activeBookId,
        books: updatedBooks,
      };
    });
  }, []);

  const deleteBook = useCallback((bookId: string) => {
    setState((prev) => {
      const remaining = prev.books.filter((b) => b.id !== bookId);
      const nextReading = remaining.filter((b) => b.status === 'reading');
      const nextActiveId =
        prev.activeBookId === bookId
          ? nextReading[0]?.id ?? ''
          : prev.activeBookId;
      return {
        ...prev,
        activeBookId: nextActiveId,
        books: remaining,
        sessions: prev.sessions.filter((s) => s.bookId !== bookId),
        pins: prev.pins.filter((p) => p.bookId !== bookId),
      };
    });
  }, []);

  const pauseBook = useCallback((bookId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const updatedBooks: Book[] = prev.books.map((b) =>
        b.id === bookId
          ? {
              ...b,
              status: 'paused',
              dueDate: undefined,
              pausedAt: now,
            }
          : b
      );
      const nextReading = updatedBooks.filter((b) => b.status === 'reading');
      const nextActiveId =
        prev.activeBookId === bookId
          ? nextReading[0]?.id ?? ''
          : prev.activeBookId;
      return {
        ...prev,
        activeBookId: nextActiveId,
        books: updatedBooks,
      };
    });
  }, []);

  const startOrResumeBook = useCallback((bookId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      activeBookId: bookId,
      books: prev.books.map((b) => {
        if (b.id !== bookId) return b;
        const freshDue =
          b.provenance === 'Library Loan'
            ? b.dueDate ?? addDaysFromToday(14)
            : b.dueDate;
        return {
          ...b,
          status: 'reading',
          dueDate: freshDue,
          pausedAt: undefined,
          startedAt: b.currentPage > 0 ? b.startedAt : now,
        };
      }),
    }));
  }, []);

  const reorderReadingBook = useCallback((bookId: string, direction: 'up' | 'down') => {
    setState((prev) => {
      const readingIndices: number[] = [];
      prev.books.forEach((b, idx) => {
        if (b.status === 'reading') readingIndices.push(idx);
      });
      const posInReading = readingIndices.findIndex(
        (idx) => prev.books[idx].id === bookId
      );
      if (posInReading === -1) return prev;
      const swapPos = direction === 'up' ? posInReading - 1 : posInReading + 1;
      if (swapPos < 0 || swapPos >= readingIndices.length) return prev;

      const idxA = readingIndices[posInReading];
      const idxB = readingIndices[swapPos];
      const nextBooks = [...prev.books];
      const temp = nextBooks[idxA];
      nextBooks[idxA] = nextBooks[idxB];
      nextBooks[idxB] = temp;

      return { ...prev, books: nextBooks };
    });
  }, []);

  const addClub = useCallback((input: AddClubInput) => {
    const trimmed = input.name.trim();
    if (!trimmed) return;
    setState((prev) => {
      const ownerInitials =
        prev.ownerName
          .split(/\s+/)
          .map((part) => part[0]?.toUpperCase() ?? '')
          .join('')
          .slice(0, 2) || 'ME';
      const newClub: Club = {
        id: makeId('club'),
        name: trimmed,
        bookId: input.bookId,
        memberCount: 1,
        memberInitials: [ownerInitials],
      };
      return {
        ...prev,
        clubs: [newClub, ...prev.clubs],
      };
    });
  }, []);

  const updateOwnerName = useCallback((ownerName: string) => {
    const cleaned = ownerName.trim();
    if (!cleaned) return;
    setState((prev) => ({ ...prev, ownerName: cleaned }));
  }, []);

  const importState = useCallback((next: MarginaliaState) => {
    setState(next);
  }, []);

  const resetDemoData = useCallback(() => {
    setState(clearMarginaliaState());
  }, []);

  return {
    state,
    readingBooks,
    upNextBooks,
    finishedBooks,
    activeBook,
    toggleTheme,
    selectBook,
    updateBookDate,
    logSession,
    pinPage,
    addBook,
    editBook,
    deleteBook,
    pauseBook,
    startOrResumeBook,
    reorderReadingBook,
    addClub,
    updateOwnerName,
    importState,
    resetDemoData,
  };
}
