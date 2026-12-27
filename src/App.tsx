import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Book, BookStatus, RoomId, StackCopy } from './types/marginalia';
import { useMarginaliaStore } from './hooks/useMarginaliaStore';
import { parseBackupState } from './utils/storage';
import { formatPosition, isNoteUnlocked, toLocalDateISO } from './utils/pacing';
import type { CatalogBook } from './utils/catalog';
import {
  findMatchingStackCopies,
  LOCAL_STACK_COPIES,
} from './data/stacksCatalog';
import { createRichSampleState } from './data/richSeed';
import { TopHeader } from './components/shell/TopHeader';
import { RoomPager, type RoomPagerHandle } from './components/shell/RoomPager';
import { BottomBar } from './components/shell/BottomBar';
import { ClubsRoom } from './components/clubs/ClubsRoom';
import { ReadingRoom } from './components/reading/ReadingRoom';
import { BooksRoom } from './components/books/BooksRoom';
import { SearchRoom } from './components/search/SearchRoom';
import { LogSessionTray } from './components/trays/LogSessionTray';
import { PinPageTray } from './components/trays/PinPageTray';
import { AddBookTray } from './components/trays/AddBookTray';
import { EditBookTray } from './components/trays/EditBookTray';
import { CreateClubTray } from './components/trays/CreateClubTray';
import { BookFolioTray } from './components/trays/BookFolioTray';
import { MarginTimelineTray } from './components/trays/MarginTimelineTray';
import { AllNotesTray } from './components/trays/AllNotesTray';
import { FinishBookTray } from './components/trays/FinishBookTray';
import { CatalogBookInfoTray } from './components/trays/CatalogBookInfoTray';
import { ShelfPickerTray } from './components/trays/ShelfPickerTray';
import { VerifyLengthTray } from './components/trays/VerifyLengthTray';
import { ReturnStackCopyTray } from './components/trays/ReturnStackCopyTray';

type ActiveTray =
  | 'none'
  | 'log'
  | 'pin'
  | 'add-book'
  | 'edit-book'
  | 'create-club'
  | 'folio'
  | 'timeline'
  | 'all-notes'
  | 'finish-book'
  | 'catalog-info'
  | 'shelf-picker'
  | 'verify-length'
  | 'return-copy';

interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

type ShelfPickerContext =
  | { kind: 'catalog'; catalogBook: CatalogBook; editionVerified: boolean }
  | { kind: 'book'; bookId: string };

export default function App() {
  const {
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
    startRereadBook,
    updateBookShelves,
    updateFinalImpression,
    deleteBook,
    pauseBook,
    startOrResumeBook,
    addShelf,
    deleteShelf,
    addClub,
    checkoutStackCopy,
    renewStackLoan,
    toggleNoteReaction,
    markUnlockedNotesSeen,
    returnStackCopyWithFeedback,
    updateOwnerName,
    importState,
    resetDemoData,
  } = useMarginaliaStore();

  const [activeRoom, setActiveRoom] = useState<RoomId>('reading');
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [activeTray, setActiveTray] = useState<ActiveTray>('none');
  const [addBookInitialTitle, setAddBookInitialTitle] = useState('');
  const [addBookCatalog, setAddBookCatalog] = useState<CatalogBook | null>(null);
  const [addBookSource, setAddBookSource] = useState<'search' | 'reading'>('search');
  const [previewCatalogBook, setPreviewCatalogBook] = useState<CatalogBook | null>(null);
  const [shelfPickerCtx, setShelfPickerCtx] = useState<ShelfPickerContext | null>(null);
  const [targetBookId, setTargetBookId] = useState<string | null>(null);
  const [timelineFocusNoteId, setTimelineFocusNoteId] = useState<string | null>(null);
  const [pinPresetPercent, setPinPresetPercent] = useState<number | undefined>(undefined);
  const [finishedBookId, setFinishedBookId] = useState<string | null>(null);
  const [verifyLengthBookId, setVerifyLengthBookId] = useState<string | null>(null);
  const [verifyLengthContext, setVerifyLengthContext] = useState<string | undefined>(undefined);
  const [returningCopy, setReturningCopy] = useState<StackCopy | undefined>(undefined);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pagerHandleRef = useRef<RoomPagerHandle>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeTrayRef = useRef<ActiveTray>('none');
  const activeRoomRef = useRef<RoomId>('reading');
  const trayStackRef = useRef<ActiveTray[]>([]);
  const trayHistoryDepthRef = useRef(0);
  const roomHistoryPushedRef = useRef(false);
  const ignoreNextPopRef = useRef(false);

  activeTrayRef.current = activeTray;
  activeRoomRef.current = activeRoom;

  // Merge any borrower-contributed mood tags into the local Stacks catalog
  const liveStackCopies = useMemo(() => {
    const feedback = state.returnedCopyMoods ?? {};
    return LOCAL_STACK_COPIES.map((copy) => {
      const added = feedback[copy.id];
      if (!added || added.length === 0) return copy;
      const merged = Array.from(new Set([...added, ...copy.moodTags])).slice(0, 3);
      return { ...copy, moodTags: merged };
    });
  }, [state.returnedCopyMoods]);

  const noteReactions = state.noteReactions ?? {};
  const seenUnlockedNoteIds = state.seenUnlockedNoteIds ?? [];
  const appreciatedReaders = state.appreciatedReaders ?? {};

  const openTray = useCallback(
    (tray: ActiveTray, opts?: { pushCurrent?: boolean }) => {
      if (tray === 'none') return;
      if (opts?.pushCurrent && activeTrayRef.current !== 'none') {
        trayStackRef.current = [...trayStackRef.current, activeTrayRef.current];
        window.history.pushState({ marginalia: 'tray', tray }, '');
        trayHistoryDepthRef.current += 1;
      } else {
        trayStackRef.current = [];
        if (trayHistoryDepthRef.current === 0) {
          window.history.pushState({ marginalia: 'tray', tray }, '');
          trayHistoryDepthRef.current = 1;
        }
      }
      setActiveTray(tray);
    },
    []
  );

  const openAddBookTray = useCallback(
    (
      prefillTitle?: string,
      catalogBook?: CatalogBook | null,
      source: 'search' | 'reading' = 'search'
    ) => {
      setAddBookInitialTitle(prefillTitle ?? '');
      setAddBookCatalog(catalogBook ?? null);
      setAddBookSource(source);
      openTray('add-book');
    },
    [openTray]
  );

  const openCatalogInfo = useCallback(
    (catalogBook: CatalogBook) => {
      setPreviewCatalogBook(catalogBook);
      openTray('catalog-info');
    },
    [openTray]
  );

  const openBookFolio = useCallback(
    (bookId: string) => {
      setTargetBookId(bookId);
      openTray('folio');
    },
    [openTray]
  );

  const openMarginTimeline = useCallback(
    (bookId: string, opts?: { focusNoteId?: string; pushCurrent?: boolean }) => {
      setTargetBookId(bookId);
      setTimelineFocusNoteId(opts?.focusNoteId ?? null);
      openTray('timeline', { pushCurrent: opts?.pushCurrent });
    },
    [openTray]
  );

  const openPinForBook = useCallback(
    (bookId: string, presetPct?: number) => {
      setTargetBookId(bookId);
      setPinPresetPercent(presetPct);
      openTray('pin');
    },
    [openTray]
  );

  const closeTray = useCallback(() => {
    if (trayStackRef.current.length > 0) {
      const prevTray = trayStackRef.current[trayStackRef.current.length - 1];
      trayStackRef.current = trayStackRef.current.slice(0, -1);
      setActiveTray(prevTray);
      if (trayHistoryDepthRef.current > 0) {
        trayHistoryDepthRef.current -= 1;
        ignoreNextPopRef.current = true;
        window.history.back();
      }
      return;
    }

    setActiveTray('none');
    if (trayHistoryDepthRef.current > 0) {
      const steps = trayHistoryDepthRef.current;
      trayHistoryDepthRef.current = 0;
      ignoreNextPopRef.current = true;
      window.history.go(-steps);
    }
  }, []);

  const dismissAllTrays = useCallback(() => {
    trayStackRef.current = [];
    setActiveTray('none');
    if (trayHistoryDepthRef.current > 0) {
      const steps = trayHistoryDepthRef.current;
      trayHistoryDepthRef.current = 0;
      ignoreNextPopRef.current = true;
      window.history.go(-steps);
    }
  }, []);

  const navigateRoom = useCallback((nextRoom: RoomId) => {
    setActiveRoom(nextRoom);
    if (nextRoom !== 'reading' && !roomHistoryPushedRef.current) {
      window.history.pushState({ marginalia: 'room', room: nextRoom }, '');
      roomHistoryPushedRef.current = true;
    } else if (
      nextRoom === 'reading' &&
      roomHistoryPushedRef.current &&
      trayHistoryDepthRef.current === 0
    ) {
      roomHistoryPushedRef.current = false;
      ignoreNextPopRef.current = true;
      window.history.back();
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        return;
      }
      if (activeTrayRef.current !== 'none') {
        trayHistoryDepthRef.current = Math.max(0, trayHistoryDepthRef.current - 1);
        if (trayStackRef.current.length > 0) {
          const prevTray = trayStackRef.current[trayStackRef.current.length - 1];
          trayStackRef.current = trayStackRef.current.slice(0, -1);
          setActiveTray(prevTray);
        } else {
          setActiveTray('none');
        }
        return;
      }
      if (activeRoomRef.current !== 'reading') {
        roomHistoryPushedRef.current = false;
        setActiveRoom('reading');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const showToast = useCallback(
    (message: string, action?: { label: string; onClick: () => void }) => {
      setToast({
        message,
        actionLabel: action?.label,
        onAction: action?.onClick,
      });
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(
        () => {
          setToast(null);
          toastTimerRef.current = null;
        },
        action ? 3800 : 2400
      );
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Instant Light/Dark swap: suppress transitions for 1 frame so every element snaps together
  const handleToggleTheme = useCallback(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    toggleTheme();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }, [toggleTheme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.style.backgroundColor =
      state.theme === 'light' ? '#F3F5F7' : '#16181C';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        state.theme === 'light' ? '#F3F5F7' : '#16181C'
      );
    }
  }, [state.theme]);

  const handleReselectRoom = useCallback((room: RoomId) => {
    pagerHandleRef.current?.scrollRoomToTop(room);
    if (room === 'search') {
      const el = searchInputRef.current;
      if (el) {
        el.focus();
        if (el.value.length > 0) {
          el.select();
        }
      }
    }
  }, []);

  const handleOpenFromSearch = useCallback(
    (book: Book) => {
      openBookFolio(book.id);
    },
    [openBookFolio]
  );

  const addCatalogBookDirect = useCallback(
    (
      item: CatalogBook,
      status: BookStatus,
      shelfIds: string[],
      editionVerified: boolean
    ) => {
      const normalizedStatus = status === 'paused' ? 'tbr' : status;
      const createdId = addBook({
        title: item.title,
        author: item.author,
        format: item.pageCount ? 'pages' : 'percent',
        totalPages: item.pageCount ?? 100,
        currentPage: 0,
        provenance: undefined,
        lengthVerified: editionVerified || !item.pageCount,
        initialStatus: normalizedStatus,
        shelfIds,
        coverMode: item.coverUrl ? 'catalog' : 'cloth',
        coverUrl: item.coverUrl,
        workKey: item.key,
        isbn: item.isbn,
      });

      const destLabel =
        normalizedStatus === 'tbr'
          ? 'Up Next'
          : normalizedStatus === 'finished'
            ? 'Finished'
            : normalizedStatus === 'dnf'
              ? 'DNF'
              : 'Reading';

      showToast(`Added to ${destLabel}`, {
        label: 'View',
        onClick: () => {
          if (normalizedStatus === 'reading') {
            selectBook(createdId);
            navigateRoom('reading');
          } else {
            openBookFolio(createdId);
          }
        },
      });
    },
    [addBook, showToast, selectBook, navigateRoom, openBookFolio]
  );

  const handleQuickAddCatalogBook = useCallback(
    (item: CatalogBook) => {
      addCatalogBookDirect(item, 'tbr', [], false);
    },
    [addCatalogBookDirect]
  );

  const handleCheckoutCopy = useCallback(
    (
      copy: StackCopy,
      catalogHint?: {
        coverUrl?: string;
        pageCount?: number;
        workKey?: string;
        isbn?: string;
        editionVerified?: boolean;
      }
    ) => {
      const { bookId, needsLengthCheck } = checkoutStackCopy(copy, 21, catalogHint);
      if (needsLengthCheck && bookId) {
        setVerifyLengthBookId(bookId);
        setVerifyLengthContext(
          `Notes from ${copy.readerLabel} unlock by percentage. Double-check the last numbered page in your copy so spoilers stay locked.`
        );
        openTray('verify-length');
      } else {
        if (activeTrayRef.current === 'catalog-info') {
          dismissAllTrays();
        }
        showToast(`Borrowed ${copy.readerLabel}’s copy for 21 days`, {
          label: 'Read',
          onClick: () => {
            if (bookId) selectBook(bookId);
            navigateRoom('reading');
          },
        });
      }
    },
    [checkoutStackCopy, openTray, dismissAllTrays, showToast, selectBook, navigateRoom]
  );

  const handleRenewLoan = useCallback(
    (copyId: string) => {
      renewStackLoan(copyId, 14);
      showToast('Loan renewed for +14 days');
    },
    [renewStackLoan, showToast]
  );

  const handleRequestReturnCopy = useCallback(
    (copy: StackCopy) => {
      setReturningCopy(copy);
      openTray('return-copy');
    },
    [openTray]
  );

  const focusedBook =
    (targetBookId ? state.books.find((b) => b.id === targetBookId) : undefined) ??
    activeBook;

  const loanedCopyIds = useMemo(
    () => new Set(state.stackLoans.map((l) => l.copyId)),
    [state.stackLoans]
  );

  const folioActiveLoan = focusedBook
    ? state.stackLoans.find((l) => l.bookId === focusedBook.id)
    : undefined;
  const folioLoanedCopy = folioActiveLoan
    ? liveStackCopies.find((c) => c.id === folioActiveLoan.copyId)
    : undefined;
  const folioClub = focusedBook
    ? state.clubs.find((c) => c.bookId === focusedBook.id)
    : undefined;
  const folioAvailableCopies =
    focusedBook && !folioActiveLoan
      ? findMatchingStackCopies(focusedBook, liveStackCopies).filter(
          (copy) => !loanedCopyIds.has(copy.id)
        )
      : [];

  const previewExistingBook = previewCatalogBook
    ? state.books.find(
        (b) =>
          (b.workKey && b.workKey === previewCatalogBook.key) ||
          (b.title.toLowerCase() === previewCatalogBook.title.toLowerCase() &&
            b.author.toLowerCase() === previewCatalogBook.author.toLowerCase())
      )
    : undefined;

  const previewMatchingCopies = previewCatalogBook
    ? findMatchingStackCopies(
        {
          workKey: previewCatalogBook.key,
          title: previewCatalogBook.title,
          author: previewCatalogBook.author,
        },
        liveStackCopies
      )
    : [];

  const shelfPickerBook =
    shelfPickerCtx?.kind === 'book'
      ? state.books.find((b) => b.id === shelfPickerCtx.bookId)
      : undefined;

  const verifyLengthBook = verifyLengthBookId
    ? state.books.find((b) => b.id === verifyLengthBookId)
    : undefined;

  const finishedBook = finishedBookId
    ? state.books.find((b) => b.id === finishedBookId)
    : undefined;

  const headerMeta =
    activeRoom === 'reading'
      ? readingBooks.length > 0
        ? `${readingBooks.length} active`
        : undefined
      : activeRoom === 'books'
        ? `${state.books.length} ${state.books.length === 1 ? 'book' : 'books'}`
        : activeRoom === 'clubs'
          ? state.stackLoans.length > 0
            ? `${state.stackLoans.length} on loan`
            : 'Circles & Stacks'
          : 'Library & Catalog';

  return (
    <div className="app-viewport">
      <div className="app-shell">
        <TopHeader
          activeRoom={activeRoom}
          theme={state.theme}
          metaText={headerMeta}
          onToggleTheme={handleToggleTheme}
        />

        <RoomPager
          pagerHandleRef={pagerHandleRef}
          activeRoom={activeRoom}
          onRoomChange={navigateRoom}
          onScrollProgress={setScrollProgress}
          reading={
            <ReadingRoom
              readingBooks={readingBooks}
              activeBook={activeBook}
              pins={state.pins}
              clubs={state.clubs}
              clubNotes={state.clubNotes}
              stackLoans={state.stackLoans}
              stackCopies={liveStackCopies}
              seenUnlockedNoteIds={seenUnlockedNoteIds}
              onSelectBook={selectBook}
              onUpdateDate={updateBookDate}
              onPauseBook={(bookId) => {
                const target = state.books.find((b) => b.id === bookId);
                pauseBook(bookId);
                if (target) {
                  showToast(
                    `Paused “${target.title}” at ${formatPosition(target, target.currentPage)}`
                  );
                }
              }}
              onOpenBookFolio={openBookFolio}
              onOpenMarginTimeline={(bookId) => openMarginTimeline(bookId)}
              onOpenLogSession={() => openTray('log')}
              onOpenPinPage={() => activeBook && openPinForBook(activeBook.id)}
              onOpenAddBook={() => openAddBookTray(undefined, null, 'reading')}
              onRenewStackLoan={handleRenewLoan}
              onRequestReturnStackCopy={handleRequestReturnCopy}
            />
          }
          books={
            <BooksRoom
              ownerName={state.ownerName}
              readingCount={readingBooks.length}
              allBooks={state.books}
              upNextBooks={upNextBooks}
              finishedBooks={finishedBooks}
              dnfBooks={dnfBooks}
              pins={state.pins}
              shelves={state.shelves}
              onOpenBookFolio={openBookFolio}
              onOpenAllNotes={() => openTray('all-notes')}
              onStartOrResume={(bookId) => {
                const target = state.books.find((b) => b.id === bookId);
                const wasPausedOrDnf =
                  target?.status === 'paused' || target?.status === 'dnf';
                startOrResumeBook(bookId);
                navigateRoom('reading');
                if (target) {
                  showToast(
                    wasPausedOrDnf
                      ? `Resumed “${target.title}” at ${formatPosition(target, target.currentPage)}`
                      : `Started “${target.title}”`
                  );
                }
              }}
              onAddShelf={(name) => {
                addShelf(name);
                showToast(`Added “${name}” tag`);
              }}
              onDeleteShelf={(shelfId) => {
                deleteShelf(shelfId);
                showToast('Tag removed');
              }}
              onUpdateOwnerName={updateOwnerName}
              onExportBackup={() => {
                const blob = new Blob([JSON.stringify(state, null, 2)], {
                  type: 'application/json',
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `marginalia-backup-${toLocalDateISO(new Date())}.json`;
                a.click();
                URL.revokeObjectURL(url);
                showToast('Backup exported');
              }}
              onImportBackup={(rawJson) => {
                const restored = parseBackupState(rawJson);
                if (!restored) {
                  showToast('Could not read backup file');
                  return;
                }
                importState(restored);
                navigateRoom('reading');
                showToast('Backup restored');
              }}
              onLoadRichSample={() => {
                importState({
                  ...createRichSampleState(),
                  theme: state.theme,
                });
                navigateRoom('books');
                showToast('Loaded 26-book sample library');
              }}
              onResetDemo={() => {
                resetDemoData();
                navigateRoom('reading');
                showToast('Sample data reset');
              }}
            />
          }
          clubs={
            <ClubsRoom
              allBooks={state.books}
              clubs={state.clubs}
              clubNotes={state.clubNotes}
              stackCopies={liveStackCopies}
              stackLoans={state.stackLoans}
              noteReactions={noteReactions}
              appreciatedReaders={appreciatedReaders}
              onOpenBook={(bookId) => {
                const target = state.books.find((b) => b.id === bookId);
                if (target && (target.status === 'paused' || target.status === 'tbr')) {
                  startOrResumeBook(bookId);
                } else {
                  selectBook(bookId);
                }
                navigateRoom('reading');
              }}
              onOpenMarginTimeline={(bookId) => openMarginTimeline(bookId)}
              onOpenCreateClub={() => openTray('create-club')}
              onCheckoutStackCopy={handleCheckoutCopy}
              onRenewStackLoan={handleRenewLoan}
              onRequestReturnStackCopy={handleRequestReturnCopy}
              onToggleReaction={toggleNoteReaction}
            />
          }
          search={
            <SearchRoom
              isActive={activeRoom === 'search'}
              searchInputRef={searchInputRef}
              books={state.books}
              pins={state.pins}
              stackCopies={liveStackCopies}
              stackLoans={state.stackLoans}
              onOpenBook={handleOpenFromSearch}
              onOpenBooksRoom={() => navigateRoom('books')}
              onOpenCatalogInfo={openCatalogInfo}
              onQuickAddCatalogBook={handleQuickAddCatalogBook}
              onAddBook={(title, cat) => openAddBookTray(title, cat, 'search')}
              onCheckoutStackCopy={handleCheckoutCopy}
            />
          }
        />

        <BottomBar
          activeRoom={activeRoom}
          scrollProgress={scrollProgress}
          onSelectRoom={navigateRoom}
          onReselectRoom={handleReselectRoom}
        />

        <LogSessionTray
          isOpen={activeTray === 'log'}
          book={activeBook}
          onClose={closeTray}
          onSave={(payload) => {
            const target = state.books.find((b) => b.id === payload.bookId);
            const { reachedEnd, prevPercent, nextPercent } = logSession(payload);
            if (reachedEnd && target) {
              setFinishedBookId(target.id);
              setActiveTray('finish-book');
              return true;
            }
            if (target) {
              // Detect any borrowed-copy or club notes that JUST crossed their unlock threshold
              const bookLoan = state.stackLoans.find((l) => l.bookId === target.id);
              const bookCopy = bookLoan
                ? liveStackCopies.find((c) => c.id === bookLoan.copyId)
                : undefined;
              const bookClub = state.clubs.find((c) => c.bookId === target.id);
              const matchingClubNotes = bookClub
                ? state.clubNotes.filter(
                    (n) =>
                      (n.clubId ? n.clubId === bookClub.id : n.bookId === bookClub.bookId) &&
                      n.bookId === target.id
                  )
                : [];
              const newlyUnlocked = [
                ...(bookCopy?.notes ?? []),
                ...matchingClubNotes,
              ]
                .filter(
                  (n) =>
                    !isNoteUnlocked(n.percent, prevPercent) &&
                    isNoteUnlocked(n.percent, nextPercent)
                )
                .sort((a, b) => a.percent - b.percent);

              if (newlyUnlocked.length > 0) {
                const firstId = newlyUnlocked[0].id;
                showToast(
                  newlyUnlocked.length === 1
                    ? '1 margin note unlocked'
                    : `${newlyUnlocked.length} margin notes unlocked`,
                  {
                    label: 'Read',
                    onClick: () =>
                      openMarginTimeline(target.id, { focusNoteId: firstId }),
                  }
                );
              } else {
                const displayBook = payload.overrideFormat
                  ? { ...target, format: payload.overrideFormat }
                  : target;
                showToast(`Saved · ${formatPosition(displayBook, payload.toPage)}`);
              }
            }
            return false;
          }}
        />

        <PinPageTray
          isOpen={activeTray === 'pin'}
          book={focusedBook}
          presetPercent={pinPresetPercent}
          onClose={closeTray}
          onSave={(payload) => {
            const target = state.books.find((b) => b.id === payload.bookId);
            pinPage(payload);
            setPinPresetPercent(undefined);
            if (target) {
              showToast(`Note saved · ${formatPosition(target, payload.page)}`);
            }
          }}
        />

        <CatalogBookInfoTray
          isOpen={activeTray === 'catalog-info'}
          catalogBook={previewCatalogBook}
          existingBook={previewExistingBook}
          matchingStackCopies={previewMatchingCopies}
          loanedCopyIds={loanedCopyIds}
          appreciatedReaders={appreciatedReaders}
          onClose={closeTray}
          onOpenExistingBook={(bookId) => {
            setTargetBookId(bookId);
            openTray('folio');
          }}
          onStartReadingNow={(enriched, editionVerified) => {
            addCatalogBookDirect(enriched, 'reading', [], editionVerified);
          }}
          onOpenShelfPicker={(enriched, editionVerified) => {
            setShelfPickerCtx({
              kind: 'catalog',
              catalogBook: enriched,
              editionVerified,
            });
            openTray('shelf-picker', { pushCurrent: true });
          }}
          onCheckoutStackCopy={handleCheckoutCopy}
        />

        <ShelfPickerTray
          isOpen={activeTray === 'shelf-picker'}
          mode={shelfPickerCtx?.kind === 'catalog' ? 'add' : 'edit'}
          bookTitle={
            shelfPickerCtx?.kind === 'catalog'
              ? shelfPickerCtx.catalogBook.title
              : shelfPickerBook?.title ?? ''
          }
          initialStatus={
            shelfPickerCtx?.kind === 'book' && shelfPickerBook
              ? shelfPickerBook.status
              : 'tbr'
          }
          initialShelfIds={
            shelfPickerCtx?.kind === 'book' && shelfPickerBook
              ? shelfPickerBook.shelfIds ?? []
              : []
          }
          shelves={state.shelves}
          submitLabel={
            shelfPickerCtx?.kind === 'catalog' ? 'Add book' : 'Save'
          }
          onClose={closeTray}
          onCreateShelf={addShelf}
          onConfirm={(status, shelfIds) => {
            if (shelfPickerCtx?.kind === 'catalog') {
              addCatalogBookDirect(
                shelfPickerCtx.catalogBook,
                status,
                shelfIds,
                shelfPickerCtx.editionVerified
              );
              dismissAllTrays();
            } else if (shelfPickerCtx?.kind === 'book') {
              const target = state.books.find((b) => b.id === shelfPickerCtx.bookId);
              const wasFinished = target?.status === 'finished';
              updateBookShelves(shelfPickerCtx.bookId, status, shelfIds);
              if (!wasFinished && status === 'finished') {
                setFinishedBookId(shelfPickerCtx.bookId);
                openTray('finish-book');
              } else {
                closeTray();
                if (target && status === 'paused' && target.status !== 'paused') {
                  showToast(
                    `Paused “${target.title}” at ${formatPosition(target, target.currentPage)}`
                  );
                } else {
                  showToast('Updated status & tags');
                }
              }
            }
          }}
        />

        <AddBookTray
          isOpen={activeTray === 'add-book'}
          initialTitle={addBookInitialTitle}
          initialCatalogBook={addBookCatalog}
          shelves={state.shelves}
          onClose={closeTray}
          onSave={(payload) => {
            const createdId = addBook(payload);
            const destLabel =
              payload.initialStatus === 'tbr'
                ? 'Up Next'
                : payload.initialStatus === 'finished'
                  ? 'Finished'
                  : 'Reading';

            if (addBookSource === 'reading') {
              navigateRoom('reading');
              showToast(`Added “${payload.title}”`);
              return;
            }

            showToast(`Added to ${destLabel}`, {
              label: 'View',
              onClick: () => {
                if (payload.initialStatus === 'reading') {
                  selectBook(createdId);
                  navigateRoom('reading');
                } else {
                  openBookFolio(createdId);
                }
              },
            });
          }}
        />

        <EditBookTray
          isOpen={activeTray === 'edit-book'}
          book={focusedBook}
          noteCount={
            focusedBook
              ? state.pins.filter((p) => p.bookId === focusedBook.id).length
              : 0
          }
          onClose={closeTray}
          onSave={(bookId, payload) => {
            editBook(bookId, payload);
            showToast('Changes saved');
          }}
          onDelete={(bookId) => {
            const target = state.books.find((b) => b.id === bookId);
            deleteBook(bookId);
            dismissAllTrays();
            if (target) {
              showToast(`Removed “${target.title}”`);
            }
          }}
        />

        <BookFolioTray
          isOpen={activeTray === 'folio'}
          book={focusedBook}
          pins={state.pins}
          sessions={state.sessions}
          shelves={state.shelves}
          club={folioClub}
          clubNotes={state.clubNotes}
          activeLoan={folioActiveLoan}
          loanedCopy={folioLoanedCopy}
          availableCopies={folioAvailableCopies}
          seenUnlockedNoteIds={seenUnlockedNoteIds}
          appreciatedReaders={appreciatedReaders}
          onClose={closeTray}
          onOpenMargins={(bookId) =>
            openMarginTimeline(bookId, { pushCurrent: true })
          }
          onEditBook={(bookId) => {
            setTargetBookId(bookId);
            openTray('edit-book', { pushCurrent: true });
          }}
          onManageShelves={(bookId) => {
            setShelfPickerCtx({ kind: 'book', bookId });
            openTray('shelf-picker', { pushCurrent: true });
          }}
          onStartOrResume={(bookId) => {
            startOrResumeBook(bookId);
            dismissAllTrays();
            navigateRoom('reading');
          }}
          onStartReread={(bookId) => {
            const target = state.books.find((b) => b.id === bookId);
            startRereadBook(bookId);
            dismissAllTrays();
            navigateRoom('reading');
            if (target) {
              showToast(`Started re-read of “${target.title}”`);
            }
          }}
          onOpenInReading={(bookId) => {
            selectBook(bookId);
            dismissAllTrays();
            navigateRoom('reading');
          }}
          onUpdateFinalImpression={(bookId, text) => {
            updateFinalImpression(bookId, text);
            showToast('Closing thought saved');
          }}
          onCheckoutStackCopy={handleCheckoutCopy}
          onRenewStackLoan={handleRenewLoan}
          onRequestReturnStackCopy={handleRequestReturnCopy}
        />

        <MarginTimelineTray
          isOpen={activeTray === 'timeline'}
          book={focusedBook}
          pins={state.pins}
          club={folioClub}
          clubNotes={state.clubNotes}
          activeLoan={folioActiveLoan}
          loanedCopy={folioLoanedCopy}
          noteReactions={noteReactions}
          seenUnlockedNoteIds={seenUnlockedNoteIds}
          initialFocusNoteId={timelineFocusNoteId}
          onClose={closeTray}
          onMarkNotesSeen={markUnlockedNotesSeen}
          onToggleReaction={toggleNoteReaction}
          onPinNote={(bookId, presetPct) => {
            setTargetBookId(bookId);
            setPinPresetPercent(presetPct);
            openTray('pin', { pushCurrent: true });
          }}
          onEditPin={(pinId, updates) => {
            editPin(pinId, updates);
            showToast('Note updated');
          }}
          onDeletePin={(pinId) => {
            deletePin(pinId);
            showToast('Note removed');
          }}
          onRenewStackLoan={handleRenewLoan}
          onRequestReturnStackCopy={handleRequestReturnCopy}
        />

        <VerifyLengthTray
          isOpen={activeTray === 'verify-length'}
          book={verifyLengthBook}
          contextLabel={verifyLengthContext}
          onClose={closeTray}
          onConfirmLength={(bookId, fmt, total) => {
            verifyBookLength(bookId, fmt, total);
            showToast(
              fmt === 'percent'
                ? 'Tracking by % · Copy borrowed for 21 days'
                : `Set to ${total} pages · Copy borrowed for 21 days`
            );
          }}
        />

        <ReturnStackCopyTray
          isOpen={activeTray === 'return-copy'}
          copy={returningCopy}
          alreadyAppreciated={
            returningCopy ? Boolean(appreciatedReaders[returningCopy.readerId]) : false
          }
          onClose={closeTray}
          onConfirmReturn={(copy, moods, appreciate) => {
            returnStackCopyWithFeedback(copy, moods, appreciate);
            showToast(
              appreciate
                ? `Returned ${copy.readerLabel}’s copy · noted your appreciation`
                : 'Copy returned to The Stacks'
            );
          }}
        />

        <AllNotesTray
          isOpen={activeTray === 'all-notes'}
          books={state.books}
          pins={state.pins}
          onClose={closeTray}
          onOpenBookFolio={(bookId) => {
            setTargetBookId(bookId);
            openTray('folio', { pushCurrent: true });
          }}
          onDeletePin={(pinId) => {
            deletePin(pinId);
            showToast('Note removed');
          }}
        />

        <FinishBookTray
          isOpen={activeTray === 'finish-book'}
          book={finishedBook}
          noteCount={
            finishedBook
              ? state.pins.filter((p) => p.bookId === finishedBook.id).length
              : 0
          }
          onClose={closeTray}
          onSaveImpression={(bookId, impression) => {
            updateFinalImpression(bookId, impression);
            if (impression.trim()) {
              showToast('Saved to Finished');
            }
          }}
          onOpenFolio={(bookId) => {
            openMarginTimeline(bookId);
          }}
        />

        <CreateClubTray
          isOpen={activeTray === 'create-club'}
          books={state.books}
          onClose={closeTray}
          onSave={(payload) => {
            addClub(payload);
            showToast(`Created “${payload.name}”`);
          }}
        />

        {toast && (
          <div
            className={`toast-banner ${toast.onAction ? '' : 'toast-banner--passive'}`}
            role="status"
            aria-live="polite"
          >
            <span>{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                className="toast-banner__action"
                onClick={() => {
                  const fn = toast.onAction;
                  setToast(null);
                  fn?.();
                }}
              >
                {toast.actionLabel} ›
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
