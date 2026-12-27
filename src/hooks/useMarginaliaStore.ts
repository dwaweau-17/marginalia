import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doesStackCopyMatchBook } from '../data/stacksCatalog';
import type {
  Book,
  BookFormat,
  BookStatus,
  Club,
  CoverMode,
  CoverTone,
  MarginaliaState,
  MarginMarkKind,
  MarginPin,
  Provenance,
  StackCopy,
  StackMoodTag,
  UserShelf,
} from '../types/marginalia';
import {
  addDaysFromToday,
  computePercent,
  getBookFormat,
  parseLocalDate,
  reconcilePinsForBookEdit,
  toLocalDateISO,
} from '../utils/pacing';
import {
  clearMarginaliaState,
  loadMarginaliaState,
  saveMarginaliaState,
} from '../utils/storage';

export const PRESET_COVER_TONES: CoverTone[] = [
  'charcoal',
  'slate',
  'olive',
  'terracotta',
  'ochre',
  'plum',
];

export interface LogSessionInput {
  bookId: string;
  /** Page number ('pages'), minutes ('audio'), or percent ('percent') */
  toPage: number;
  noteText?: string;
  noteKind?: 'note' | 'quote';
  /** Optional inline update when the user realizes their copy has a different length */
  overrideFormat?: BookFormat;
  overrideTotalPages?: number;
}

export interface PinPageInput {
  bookId: string;
  /** Page number ('pages'), timestamp in minutes ('audio'), or percent ('percent') */
  page: number;
  text: string;
  kind: 'quote' | 'note';
}

export interface EditPinInput {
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
  provenance?: Provenance;
  lengthVerified?: boolean;
  initialStatus?: 'reading' | 'tbr' | 'finished' | 'dnf';
  shelfIds?: string[];
  dueDate?: string;
  targetDate?: string;
  coverMode?: CoverMode;
  coverUrl?: string;
  customCoverDataUrl?: string;
  coverTone?: CoverTone;
  workKey?: string;
  isbn?: string;
  startedAt?: string;
  finishedAt?: string;
}

export interface EditBookInput {
  title: string;
  author: string;
  format: BookFormat;
  totalPages: number;
  currentPage: number;
  provenance?: Provenance;
  lengthVerified?: boolean;
  dueDate?: string;
  targetDate?: string;
  coverMode?: CoverMode;
  coverUrl?: string;
  customCoverDataUrl?: string;
  coverTone?: CoverTone;
  workKey?: string;
  isbn?: string;
  startedAt?: string;
  finishedAt?: string;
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
  const stateRef = useRef(state);
  stateRef.current = state;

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

  const dnfBooks = useMemo(
    () => state.books.filter((b) => b.status === 'dnf'),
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

  const logSession = useCallback(
    (
      input: LogSessionInput
    ): { reachedEnd: boolean; prevPercent: number; nextPercent: number } => {
      const now = new Date().toISOString();
      const snapshotBook = stateRef.current.books.find((b) => b.id === input.bookId);
      const snapPrevFormat = snapshotBook ? getBookFormat(snapshotBook) : 'pages';
      const snapNextFormat = input.overrideFormat ?? snapPrevFormat;
      const snapPrevTotal =
        snapPrevFormat === 'percent' ? 100 : Math.max(1, snapshotBook?.totalPages ?? 1);
      const snapNextTotal =
        snapNextFormat === 'percent'
          ? 100
          : Math.max(
              1,
              Math.round(input.overrideTotalPages ?? snapshotBook?.totalPages ?? 1)
            );
      const snapClampedTo = Math.max(0, Math.min(snapNextTotal, Math.round(input.toPage)));
      const prevPercent = snapshotBook
        ? computePercent(snapshotBook.currentPage, snapPrevTotal)
        : 0;
      const nextPercent = computePercent(snapClampedTo, snapNextTotal);
      const didReachEnd = Boolean(snapshotBook) && snapClampedTo >= snapNextTotal;

      setState((prev) => {
        const targetBook = prev.books.find((b) => b.id === input.bookId);
        if (!targetBook) return prev;

        const prevFormat = getBookFormat(targetBook);
        const nextFormat = input.overrideFormat ?? prevFormat;
        const total =
          nextFormat === 'percent'
            ? 100
            : Math.max(1, Math.round(input.overrideTotalPages ?? targetBook.totalPages));
        const clampedTo = Math.max(0, Math.min(total, Math.round(input.toPage)));
        const fromPage =
          prevFormat === nextFormat ? Math.min(targetBook.currentPage, clampedTo) : 0;
        const trimmedNote = input.noteText?.trim() || undefined;
        const reachedEnd = clampedTo >= total;

      const lengthChanged =
        input.overrideFormat !== undefined || input.overrideTotalPages !== undefined;

      let updatedBooks: Book[] = prev.books.map((b) => {
        if (b.id !== input.bookId) return b;
        return {
          ...b,
          format: nextFormat,
          totalPages: total,
          lengthVerified: lengthChanged ? true : b.lengthVerified,
          currentPage: clampedTo,
          status: reachedEnd ? 'finished' : b.status,
          finishedAt: reachedEnd ? now : b.finishedAt,
          finalImpression:
            reachedEnd && trimmedNote ? trimmedNote : b.finalImpression,
        };
      });

      // Float the most recently logged active book to the front
      if (!reachedEnd) {
        const loggedBook = updatedBooks.find((b) => b.id === input.bookId);
        if (loggedBook) {
          updatedBooks = [
            loggedBook,
            ...updatedBooks.filter((b) => b.id !== input.bookId),
          ];
        }
      }

      const reconciledPins = lengthChanged
        ? reconcilePinsForBookEdit(prev.pins, input.bookId, prevFormat, nextFormat, total)
        : prev.pins;

      const nextReading = updatedBooks.filter((b) => b.status === 'reading');
      const nextActiveId = reachedEnd
        ? nextReading[0]?.id ?? prev.activeBookId
        : input.bookId;

      const minPinPos = nextFormat === 'pages' ? 1 : 0;
      const nextPins: MarginPin[] = trimmedNote
        ? [
            {
              id: makeId('pin'),
              bookId: input.bookId,
              page: Math.max(minPinPos, clampedTo),
              percent: computePercent(clampedTo, total),
              text: trimmedNote,
              kind: input.noteKind ?? 'note',
              pinnedAt: now,
            },
            ...reconciledPins,
          ]
        : reconciledPins;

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

      return {
        reachedEnd: didReachEnd,
        prevPercent,
        nextPercent,
      };
    },
    []
  );

  const pinPage = useCallback((input: PinPageInput) => {
    const trimmed = input.text.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    setState((prev) => {
      const targetBook = prev.books.find((b) => b.id === input.bookId);
      const format = targetBook ? getBookFormat(targetBook) : 'pages';
      const maxUnit =
        format === 'percent' ? 100 : targetBook ? Math.max(1, targetBook.totalPages) : 9999;
      const minUnit = format === 'pages' ? 1 : 0;
      const clampedUnit = Math.max(minUnit, Math.min(maxUnit, Math.round(input.page)));
      const percent = computePercent(clampedUnit, maxUnit);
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

  const editPin = useCallback((pinId: string, updates: EditPinInput) => {
    const trimmed = updates.text.trim();
    if (!trimmed) return;
    setState((prev) => {
      const existing = prev.pins.find((p) => p.id === pinId);
      if (!existing) return prev;
      const targetBook = prev.books.find((b) => b.id === existing.bookId);
      const format = targetBook ? getBookFormat(targetBook) : 'pages';
      const maxUnit =
        format === 'percent' ? 100 : targetBook ? Math.max(1, targetBook.totalPages) : 9999;
      const minUnit = format === 'pages' ? 1 : 0;
      const clampedUnit = Math.max(minUnit, Math.min(maxUnit, Math.round(updates.page)));
      const percent = computePercent(clampedUnit, maxUnit);

      return {
        ...prev,
        pins: prev.pins.map((p) =>
          p.id === pinId
            ? {
                ...p,
                page: clampedUnit,
                percent,
                text: trimmed,
                kind: updates.kind,
              }
            : p
        ),
      };
    });
  }, []);

  const deletePin = useCallback((pinId: string) => {
    setState((prev) => ({
      ...prev,
      pins: prev.pins.filter((p) => p.id !== pinId),
    }));
  }, []);

  const addBook = useCallback((input: AddBookInput): string => {
    const now = new Date().toISOString();
    const totalPages =
      input.format === 'percent' ? 100 : Math.max(1, Math.round(input.totalPages));
    const initialStatus = input.initialStatus ?? 'reading';
    const currentPage =
      initialStatus === 'tbr'
        ? 0
        : initialStatus === 'finished'
          ? totalPages
          : Math.max(0, Math.min(totalPages, Math.round(input.currentPage)));
    const newId = makeId('book');

    setState((prev) => {
      const topBook = prev.books.find((b) => b.status === 'reading');
      const isLibrary = input.provenance === 'Library Loan';
      const resolvedStatus: BookStatus =
        initialStatus === 'tbr'
          ? 'tbr'
          : initialStatus === 'dnf'
            ? 'dnf'
            : initialStatus === 'finished' || currentPage >= totalPages
              ? 'finished'
              : 'reading';

      const resolvedCoverMode: CoverMode =
        input.coverMode ??
        (input.customCoverDataUrl
          ? 'upload'
          : input.coverUrl
            ? 'catalog'
            : 'cloth');

      const newBook: Book = {
        id: newId,
        title: input.title.trim(),
        author: input.author.trim(),
        format: input.format,
        totalPages,
        currentPage,
        provenance: input.provenance,
        lengthVerified:
          input.lengthVerified ??
          (input.format === 'percent' || input.format === 'audio'),
        status: resolvedStatus,
        dueDate:
          resolvedStatus === 'reading' && isLibrary && input.dueDate
            ? input.dueDate
            : undefined,
        targetDate:
          resolvedStatus === 'reading' && !isLibrary && input.targetDate
            ? input.targetDate
            : undefined,
        coverTone: input.coverTone ?? pickRandomCoverTone(topBook?.coverTone),
        coverMode: resolvedCoverMode,
        coverUrl: input.coverUrl,
        customCoverDataUrl: input.customCoverDataUrl,
        workKey: input.workKey,
        isbn: input.isbn,
        shelfIds: input.shelfIds && input.shelfIds.length > 0 ? input.shelfIds : undefined,
        startedAt: now,
        finishedAt: resolvedStatus === 'finished' ? now : undefined,
        dnfAt: resolvedStatus === 'dnf' ? now : undefined,
      };

      return {
        ...prev,
        activeBookId: resolvedStatus === 'reading' ? newId : prev.activeBookId,
        books: [newBook, ...prev.books],
      };
    });

    return newId;
  }, []);

  const editBook = useCallback((bookId: string, updates: EditBookInput) => {
    setState((prev) => {
      const existing = prev.books.find((b) => b.id === bookId);
      if (!existing) return prev;

      const prevFormat = getBookFormat(existing);
      const nextFormat = updates.format;
      const totalPages =
        nextFormat === 'percent' ? 100 : Math.max(1, Math.round(updates.totalPages));
      const currentPage = Math.max(0, Math.min(totalPages, Math.round(updates.currentPage)));
      const isLibrary = updates.provenance === 'Library Loan';

      // Guard: shortening totalPages in Edit book does not silently mark an active book finished
      const nextStatus: BookStatus =
        existing.status === 'finished' && currentPage < totalPages
          ? 'reading'
          : existing.status;

      const updatedBooks: Book[] = prev.books.map((b) => {
        if (b.id !== bookId) return b;
        return {
          ...b,
          title: updates.title.trim(),
          author: updates.author.trim(),
          format: nextFormat,
          totalPages,
          currentPage,
          provenance: updates.provenance,
          lengthVerified: updates.lengthVerified ?? true,
          dueDate: isLibrary && updates.dueDate ? updates.dueDate : undefined,
          targetDate: !isLibrary && updates.targetDate ? updates.targetDate : undefined,
          coverMode: updates.coverMode ?? b.coverMode,
          coverUrl: updates.coverUrl !== undefined ? updates.coverUrl : b.coverUrl,
          customCoverDataUrl:
            updates.customCoverDataUrl !== undefined
              ? updates.customCoverDataUrl
              : b.customCoverDataUrl,
          coverTone: updates.coverTone ?? b.coverTone,
          workKey: updates.workKey !== undefined ? updates.workKey : b.workKey,
          isbn: updates.isbn !== undefined ? updates.isbn : b.isbn,
          status: nextStatus,
          startedAt: updates.startedAt ?? b.startedAt,
          finishedAt:
            nextStatus === 'finished'
              ? updates.finishedAt ?? b.finishedAt
              : undefined,
        };
      });

      // Keep every personal note's page/timestamp & percentage strictly synchronized
      const reconciledPins = reconcilePinsForBookEdit(
        prev.pins,
        bookId,
        prevFormat,
        nextFormat,
        totalPages
      );

      const nextReading = updatedBooks.filter((b) => b.status === 'reading');
      const activeStillReading = nextReading.some((b) => b.id === prev.activeBookId);

      return {
        ...prev,
        activeBookId: activeStillReading
          ? prev.activeBookId
          : nextReading[0]?.id ?? prev.activeBookId,
        books: updatedBooks,
        pins: reconciledPins,
      };
    });
  }, []);

  /** Quickly updates and verifies a book's length/format (e.g., on Stacks checkout) */
  const verifyBookLength = useCallback(
    (bookId: string, nextFormat: BookFormat, nextTotalPages: number) => {
      setState((prev) => {
        const existing = prev.books.find((b) => b.id === bookId);
        if (!existing) return prev;
        const prevFormat = getBookFormat(existing);
        const safeTotal =
          nextFormat === 'percent' ? 100 : Math.max(1, Math.round(nextTotalPages));

        let nextCurrent = existing.currentPage;
        if (prevFormat !== nextFormat) {
          const prevPct = computePercent(
            existing.currentPage,
            prevFormat === 'percent' ? 100 : existing.totalPages
          );
          nextCurrent = Math.round((prevPct / 100) * safeTotal);
        } else {
          nextCurrent = Math.max(0, Math.min(safeTotal, existing.currentPage));
        }

        return {
          ...prev,
          books: prev.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  format: nextFormat,
                  totalPages: safeTotal,
                  currentPage: nextCurrent,
                  lengthVerified: true,
                }
              : b
          ),
          pins: reconcilePinsForBookEdit(
            prev.pins,
            bookId,
            prevFormat,
            nextFormat,
            safeTotal
          ),
        };
      });
    },
    []
  );

  /** Dedicated explicit Finish action */
  const markBookFinished = useCallback((bookId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const updatedBooks: Book[] = prev.books.map((b) => {
        if (b.id !== bookId) return b;
        const total = getBookFormat(b) === 'percent' ? 100 : b.totalPages;
        return {
          ...b,
          status: 'finished',
          currentPage: total,
          dueDate: undefined,
          finishedAt: b.finishedAt ?? now,
        };
      });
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

  /** Archives a finished read into readHistory and starts a fresh re-read at 0 while keeping all notes */
  const startRereadBook = useCallback((bookId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.books.find((b) => b.id === bookId);
      if (!target) return prev;

      const priorRecord = {
        startedAt: target.startedAt,
        finishedAt: target.finishedAt ?? now,
        finalImpression: target.finalImpression,
      };
      const nextBook: Book = {
        ...target,
        status: 'reading',
        currentPage: 0,
        startedAt: now,
        pausedAt: undefined,
        finishedAt: undefined,
        dnfAt: undefined,
        finalImpression: undefined,
        readHistory: [...(target.readHistory ?? []), priorRecord],
      };

      const others = prev.books.filter((b) => b.id !== bookId);
      return {
        ...prev,
        activeBookId: bookId,
        books: [nextBook, ...others],
      };
    });
  }, []);

  /** Updates primary shelf status + custom shelves in one call from ShelfPickerTray */
  const updateBookShelves = useCallback(
    (bookId: string, status: BookStatus, shelfIds: string[]) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const updatedBooks: Book[] = prev.books.map((b) => {
          if (b.id !== bookId) return b;
          const total = getBookFormat(b) === 'percent' ? 100 : b.totalPages;
          return {
            ...b,
            status,
            currentPage: status === 'finished' ? total : b.currentPage,
            finishedAt: status === 'finished' ? b.finishedAt ?? now : undefined,
            dnfAt: status === 'dnf' ? b.dnfAt ?? now : undefined,
            pausedAt: status === 'paused' ? b.pausedAt ?? now : undefined,
            shelfIds: shelfIds.length > 0 ? shelfIds : undefined,
          };
        });
        const nextReading = updatedBooks.filter((b) => b.status === 'reading');
        const activeStillReading = nextReading.some((b) => b.id === prev.activeBookId);
        return {
          ...prev,
          activeBookId:
            status === 'reading'
              ? bookId
              : activeStillReading
                ? prev.activeBookId
                : nextReading[0]?.id ?? '',
          books: updatedBooks,
        };
      });
    },
    []
  );

  const updateFinalImpression = useCallback((bookId: string, impression: string) => {
    const trimmed = impression.trim();
    setState((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id === bookId ? { ...b, finalImpression: trimmed || undefined } : b
      ),
    }));
  }, []);

  const markBookDnf = useCallback((bookId: string, note?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const trimmed = note?.trim();
      const updatedBooks: Book[] = prev.books.map((b) =>
        b.id === bookId
          ? {
              ...b,
              status: 'dnf',
              dueDate: undefined,
              dnfAt: now,
              finalImpression: trimmed || b.finalImpression,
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
        stackLoans: prev.stackLoans.filter((l) => l.bookId !== bookId),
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
          dnfAt: undefined,
          startedAt: b.currentPage > 0 ? b.startedAt : now,
        };
      }),
    }));
  }, []);

  const addShelf = useCallback((name: string): UserShelf | null => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const shelf: UserShelf = { id: makeId('shelf'), name: trimmed };
    setState((prev) => {
      const exists = prev.shelves.some(
        (s) => s.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) return prev;
      return { ...prev, shelves: [...prev.shelves, shelf] };
    });
    return shelf;
  }, []);

  const deleteShelf = useCallback((shelfId: string) => {
    setState((prev) => ({
      ...prev,
      shelves: prev.shelves.filter((s) => s.id !== shelfId),
      books: prev.books.map((b) =>
        b.shelfIds?.includes(shelfId)
          ? { ...b, shelfIds: b.shelfIds.filter((id) => id !== shelfId) }
          : b
      ),
    }));
  }, []);

  const toggleBookShelf = useCallback((bookId: string, shelfId: string) => {
    setState((prev) => ({
      ...prev,
      books: prev.books.map((b) => {
        if (b.id !== bookId) return b;
        const current = b.shelfIds ?? [];
        const has = current.includes(shelfId);
        return {
          ...b,
          shelfIds: has
            ? current.filter((id) => id !== shelfId)
            : [...current, shelfId],
        };
      }),
    }));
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

  const checkoutStackCopy = useCallback(
    (
      copy: StackCopy,
      loanDays = 21,
      catalogHint?: {
        coverUrl?: string;
        pageCount?: number;
        workKey?: string;
        isbn?: string;
        editionVerified?: boolean;
      }
    ): { bookId: string; needsLengthCheck: boolean } => {
      const now = new Date().toISOString();
      const dueAt = addDaysFromToday(loanDays);
      const snapshot = stateRef.current;
      const existingAtCall = snapshot.books.find((b) =>
        doesStackCopyMatchBook(copy, b)
      );
      const linkedBookId = existingAtCall ? existingAtCall.id : makeId('book');
      const needsCheck = existingAtCall
        ? getBookFormat(existingAtCall) === 'pages' && !existingAtCall.lengthVerified
        : !catalogHint?.editionVerified;

      setState((prev) => {
        const existingBook =
          prev.books.find((b) => b.id === linkedBookId) ??
          prev.books.find((b) => doesStackCopyMatchBook(copy, b));

        const targetBookId = existingBook ? existingBook.id : linkedBookId;
        let nextBooks = prev.books;
        if (existingBook) {
          if (
            existingBook.status === 'tbr' ||
            existingBook.status === 'paused' ||
            existingBook.status === 'dnf'
          ) {
            nextBooks = prev.books.map((b) =>
              b.id === existingBook.id
                ? {
                    ...b,
                    status: 'reading',
                    pausedAt: undefined,
                    dnfAt: undefined,
                    startedAt: b.currentPage > 0 ? b.startedAt : now,
                  }
                : b
            );
          }
        } else {
          const initialPages = catalogHint?.pageCount ?? copy.defaultPages;
          const created: Book = {
            id: targetBookId,
            title: copy.bookTitle,
            author: copy.bookAuthor,
            workKey: catalogHint?.workKey ?? copy.workKey,
            isbn: catalogHint?.isbn,
            format: 'pages',
            totalPages: initialPages,
            currentPage: 0,
            lengthVerified: Boolean(catalogHint?.editionVerified),
            status: 'reading',
            coverTone: copy.coverTone,
            coverMode: catalogHint?.coverUrl ? 'catalog' : 'cloth',
            coverUrl: catalogHint?.coverUrl,
            startedAt: now,
          };
          nextBooks = [created, ...prev.books];
        }

        const filteredLoans = prev.stackLoans.filter(
          (l) => l.copyId !== copy.id && l.bookId !== targetBookId
        );

        return {
          ...prev,
          activeBookId:
            existingBook && existingBook.status === 'finished'
              ? prev.activeBookId
              : targetBookId,
          books: nextBooks,
          stackLoans: [
            {
              copyId: copy.id,
              bookId: targetBookId,
              checkedOutAt: now,
              dueAt,
            },
            ...filteredLoans,
          ],
        };
      });

      return { bookId: linkedBookId, needsLengthCheck: needsCheck };
    },
    []
  );

  const renewStackLoan = useCallback((copyId: string, extraDays = 14) => {
    setState((prev) => ({
      ...prev,
      stackLoans: prev.stackLoans.map((loan) => {
        if (loan.copyId !== copyId) return loan;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const existingDue = parseLocalDate(loan.dueAt);
        const base = existingDue && existingDue > today ? existingDue : today;
        const extended = new Date(base);
        extended.setDate(extended.getDate() + extraDays);
        return {
          ...loan,
          dueAt: toLocalDateISO(extended),
        };
      }),
    }));
  }, []);

  const toggleNoteReaction = useCallback((noteId: string, emoji: string) => {
    setState((prev) => {
      const currentMap = prev.noteReactions ?? {};
      const existing = currentMap[noteId] ?? [];
      const hasEmoji = existing.includes(emoji);
      const nextList = hasEmoji
        ? existing.filter((e) => e !== emoji)
        : [...existing, emoji];
      const nextMap = { ...currentMap };
      if (nextList.length === 0) {
        delete nextMap[noteId];
      } else {
        nextMap[noteId] = nextList;
      }
      return { ...prev, noteReactions: nextMap };
    });
  }, []);

  const markUnlockedNotesSeen = useCallback((noteIds: string[]) => {
    if (noteIds.length === 0) return;
    setState((prev) => {
      const existing = new Set(prev.seenUnlockedNoteIds ?? []);
      let changed = false;
      for (const id of noteIds) {
        if (!existing.has(id)) {
          existing.add(id);
          changed = true;
        }
      }
      if (!changed) return prev;
      return {
        ...prev,
        seenUnlockedNoteIds: Array.from(existing),
      };
    });
  }, []);

  const toggleStackNoteMark = useCallback((noteId: string, mark: MarginMarkKind) => {
    setState((prev) => {
      const current = prev.stackNoteMarks ?? {};
      const next = { ...current };
      if (next[noteId] === mark) {
        delete next[noteId];
      } else {
        next[noteId] = mark;
      }
      return { ...prev, stackNoteMarks: next };
    });
  }, []);

  const returnStackCopyWithFeedback = useCallback(
    (
      copy: StackCopy,
      selectedMoods: StackMoodTag[],
      appreciateReader: boolean
    ) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const nextMoods = { ...(prev.returnedCopyMoods ?? {}) };
        if (selectedMoods.length > 0) {
          nextMoods[copy.id] = selectedMoods;
        }
        const nextAppreciated = { ...(prev.appreciatedReaders ?? {}) };
        if (appreciateReader) {
          nextAppreciated[copy.readerId] = {
            lastBookTitle: copy.bookTitle,
            savedAt: now,
          };
        }
        return {
          ...prev,
          stackLoans: prev.stackLoans.filter((l) => l.copyId !== copy.id),
          returnedCopyMoods: nextMoods,
          appreciatedReaders: nextAppreciated,
        };
      });
    },
    []
  );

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
    dnfBooks,
    activeBook,
    toggleTheme,
    selectBook,
    updateBookDate,
    logSession,
    pinPage,
    editPin,
    deletePin,
    addBook,
    editBook,
    verifyBookLength,
    markBookFinished,
    startRereadBook,
    updateBookShelves,
    updateFinalImpression,
    markBookDnf,
    deleteBook,
    pauseBook,
    startOrResumeBook,
    addShelf,
    deleteShelf,
    toggleBookShelf,
    addClub,
    checkoutStackCopy,
    renewStackLoan,
    toggleNoteReaction,
    markUnlockedNotesSeen,
    toggleStackNoteMark,
    returnStackCopyWithFeedback,
    updateOwnerName,
    importState,
    resetDemoData,
  };
}
