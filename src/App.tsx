import { useCallback, useEffect, useRef, useState } from 'react';
import type { Book, RoomId, StackCopy } from './types/marginalia';
import { useMarginaliaStore } from './hooks/useMarginaliaStore';
import { parseBackupState } from './utils/storage';
import { formatPosition, toLocalDateISO } from './utils/pacing';
import type { CatalogBook } from './utils/catalog';
import {
  doesStackCopyMatchBook,
  getStackCopyById,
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
import { AllNotesTray } from './components/trays/AllNotesTray';
import { FinishBookTray } from './components/trays/FinishBookTray';
import { CatalogBookInfoTray } from './components/trays/CatalogBookInfoTray';

type ActiveTray =
  | 'none'
  | 'log'
  | 'pin'
  | 'add-book'
  | 'edit-book'
  | 'create-club'
  | 'folio'
  | 'all-notes'
  | 'finish-book'
  | 'catalog-info';

interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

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
    returnStackCopy,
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
  const [targetBookId, setTargetBookId] = useState<string | null>(null);
  const [finishedBookId, setFinishedBookId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pagerHandleRef = useRef<RoomPagerHandle>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeTrayRef = useRef<ActiveTray>('none');
  const activeRoomRef = useRef<RoomId>('reading');
  const trayHistoryPushedRef = useRef(false);
  const roomHistoryPushedRef = useRef(false);
  const ignoreNextPopRef = useRef(false);

  activeTrayRef.current = activeTray;
  activeRoomRef.current = activeRoom;

  const openTray = useCallback((tray: ActiveTray) => {
    if (tray === 'none') return;
    if (!trayHistoryPushedRef.current) {
      window.history.pushState({ marginalia: 'tray', tray }, '');
      trayHistoryPushedRef.current = true;
    }
    setActiveTray(tray);
  }, []);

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

  const openEditForBook = useCallback(
    (bookId: string) => {
      setTargetBookId(bookId);
      openTray('edit-book');
    },
    [openTray]
  );

  const openPinForBook = useCallback(
    (bookId: string) => {
      setTargetBookId(bookId);
      openTray('pin');
    },
    [openTray]
  );

  const closeTray = useCallback(() => {
    setActiveTray('none');
    if (trayHistoryPushedRef.current) {
      trayHistoryPushedRef.current = false;
      ignoreNextPopRef.current = true;
      window.history.back();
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
      !trayHistoryPushedRef.current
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
        trayHistoryPushedRef.current = false;
        setActiveTray('none');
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

  // Instant Light/Dark swap: briefly suppress CSS color transitions so every element updates in lockstep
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
      // Focus synchronously inside tap gesture so mobile OS opens the keyboard cleanly
      searchInputRef.current?.focus();
    }
  }, []);

  const handleOpenFromSearch = useCallback(
    (book: Book) => {
      openBookFolio(book.id);
    },
    [openBookFolio]
  );

  const handleQuickAddCatalogBook = useCallback(
    (item: CatalogBook) => {
      const createdId = addBook({
        title: item.title,
        author: item.author,
        format: item.pageCount ? 'pages' : 'percent',
        totalPages: item.pageCount ?? 100,
        currentPage: 0,
        provenance: 'Paperback',
        initialStatus: 'tbr',
        coverMode: item.coverUrl ? 'catalog' : 'cloth',
        coverUrl: item.coverUrl,
        workKey: item.key,
        isbn: item.isbn,
      });
      showToast(`Added “${item.title}” to Up Next`, {
        label: 'View',
        onClick: () => openBookFolio(createdId),
      });
    },
    [addBook, showToast, openBookFolio]
  );

  const handleCheckoutCopy = useCallback(
    (copy: StackCopy) => {
      checkoutStackCopy(copy, 14);
      showToast(`Checked out ${copy.readerLabel}’s copy for 14 days`);
    },
    [checkoutStackCopy, showToast]
  );

  const focusedBook =
    (targetBookId ? state.books.find((b) => b.id === targetBookId) : undefined) ??
    activeBook;

  const folioActiveLoan = focusedBook
    ? state.stackLoans.find((l) => l.bookId === focusedBook.id)
    : undefined;
  const folioLoanedCopy = folioActiveLoan
    ? getStackCopyById(folioActiveLoan.copyId)
    : undefined;
  const folioAvailableCopy =
    focusedBook && !folioActiveLoan
      ? LOCAL_STACK_COPIES.find(
          (copy) =>
            doesStackCopyMatchBook(copy, focusedBook) &&
            !state.stackLoans.some((l) => l.copyId === copy.id)
        )
      : undefined;

  const previewExistingBook = previewCatalogBook
    ? state.books.find(
        (b) =>
          (b.workKey && b.workKey === previewCatalogBook.key) ||
          (b.title.toLowerCase() === previewCatalogBook.title.toLowerCase() &&
            b.author.toLowerCase() === previewCatalogBook.author.toLowerCase())
      )
    : undefined;

  const previewMatchingCopy = previewCatalogBook
    ? LOCAL_STACK_COPIES.find((copy) =>
        doesStackCopyMatchBook(copy, {
          workKey: previewCatalogBook.key,
          title: previewCatalogBook.title,
          author: previewCatalogBook.author,
        })
      )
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
              stackCopies={LOCAL_STACK_COPIES}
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
              onOpenEditBook={() => activeBook && openEditForBook(activeBook.id)}
              onOpenBookFolio={openBookFolio}
              onOpenClubs={() => navigateRoom('clubs')}
              onOpenLogSession={() => openTray('log')}
              onOpenPinPage={() => activeBook && openPinForBook(activeBook.id)}
              onOpenAddBook={() => openAddBookTray(undefined, null, 'reading')}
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
                showToast(`Added “${name}” shelf`);
              }}
              onDeleteShelf={(shelfId) => {
                deleteShelf(shelfId);
                showToast('Shelf removed');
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
              stackCopies={LOCAL_STACK_COPIES}
              stackLoans={state.stackLoans}
              onOpenBook={(bookId) => {
                const target = state.books.find((b) => b.id === bookId);
                if (target && (target.status === 'paused' || target.status === 'tbr')) {
                  startOrResumeBook(bookId);
                } else {
                  selectBook(bookId);
                }
                navigateRoom('reading');
              }}
              onOpenBookFolio={openBookFolio}
              onOpenCreateClub={() => openTray('create-club')}
              onCheckoutStackCopy={handleCheckoutCopy}
              onReturnStackCopy={(copyId) => {
                returnStackCopy(copyId);
                showToast('Copy returned to The Stacks');
              }}
            />
          }
          search={
            <SearchRoom
              isActive={activeRoom === 'search'}
              searchInputRef={searchInputRef}
              books={state.books}
              pins={state.pins}
              stackCopies={LOCAL_STACK_COPIES}
              stackLoans={state.stackLoans}
              onOpenBook={handleOpenFromSearch}
              onOpenCatalogInfo={openCatalogInfo}
              onQuickAddCatalogBook={handleQuickAddCatalogBook}
              onAddBook={(title, cat) => openAddBookTray(title, cat, 'search')}
              onCheckoutStackCopy={(copy) => {
                const { bookId } = checkoutStackCopy(copy, 14);
                showToast(`Checked out ${copy.readerLabel}’s copy for 14 days`, {
                  label: 'Read',
                  onClick: () => {
                    if (bookId) selectBook(bookId);
                    navigateRoom('reading');
                  },
                });
              }}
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
            const { reachedEnd } = logSession(payload);
            if (reachedEnd && target) {
              setFinishedBookId(target.id);
              setActiveTray('finish-book');
              return true;
            }
            if (target) {
              showToast(`Saved · ${formatPosition(target, payload.toPage)}`);
            }
            return false;
          }}
        />

        <PinPageTray
          isOpen={activeTray === 'pin'}
          book={focusedBook}
          onClose={closeTray}
          onSave={(payload) => {
            const target = state.books.find((b) => b.id === payload.bookId);
            pinPage(payload);
            if (target) {
              showToast(`Note saved · ${formatPosition(target, payload.page)}`);
            }
          }}
        />

        <CatalogBookInfoTray
          isOpen={activeTray === 'catalog-info'}
          catalogBook={previewCatalogBook}
          existingBook={previewExistingBook}
          matchingStackCopy={previewMatchingCopy}
          isStackCopyLoaned={
            previewMatchingCopy
              ? state.stackLoans.some((l) => l.copyId === previewMatchingCopy.id)
              : false
          }
          onClose={closeTray}
          onOpenExistingBook={(bookId) => {
            setTargetBookId(bookId);
            setActiveTray('folio');
          }}
          onQuickAddToUpNext={handleQuickAddCatalogBook}
          onCustomizeAdd={(enriched) => {
            setAddBookInitialTitle(enriched.title);
            setAddBookCatalog(enriched);
            setAddBookSource('search');
            setActiveTray('add-book');
          }}
          onCheckoutStackCopy={handleCheckoutCopy}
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

            // Stay in Search so users can keep adding books; offer 1-tap View jump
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
          onClose={closeTray}
          onSave={(bookId, payload) => {
            editBook(bookId, payload);
            showToast('Changes saved');
          }}
          onPause={(bookId) => {
            const target = state.books.find((b) => b.id === bookId);
            pauseBook(bookId);
            if (target) {
              showToast(
                `Paused “${target.title}” at ${formatPosition(target, target.currentPage)}`
              );
            }
          }}
          onMarkDnf={(bookId) => {
            const target = state.books.find((b) => b.id === bookId);
            markBookDnf(bookId);
            if (target) {
              showToast(`Moved “${target.title}” to DNF`);
            }
          }}
          onDelete={(bookId) => {
            const target = state.books.find((b) => b.id === bookId);
            deleteBook(bookId);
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
          activeLoan={folioActiveLoan}
          loanedCopy={folioLoanedCopy}
          availableCopy={folioAvailableCopy}
          onClose={closeTray}
          onPinNote={(bookId) => {
            setTargetBookId(bookId);
            setActiveTray('pin');
          }}
          onEditBook={(bookId) => {
            setTargetBookId(bookId);
            setActiveTray('edit-book');
          }}
          onStartOrResume={(bookId) => {
            startOrResumeBook(bookId);
            closeTray();
            navigateRoom('reading');
          }}
          onOpenInReading={(bookId) => {
            selectBook(bookId);
            closeTray();
            navigateRoom('reading');
          }}
          onEditPin={(pinId, updates) => {
            editPin(pinId, updates);
            showToast('Note updated');
          }}
          onDeletePin={(pinId) => {
            deletePin(pinId);
            showToast('Note removed');
          }}
          onUpdateFinalImpression={(bookId, text) => {
            updateFinalImpression(bookId, text);
            showToast('Closing thought saved');
          }}
          onToggleShelf={toggleBookShelf}
          onCheckoutStackCopy={handleCheckoutCopy}
          onReturnStackCopy={(copyId) => {
            returnStackCopy(copyId);
            showToast('Copy returned to The Stacks');
          }}
        />

        <AllNotesTray
          isOpen={activeTray === 'all-notes'}
          books={state.books}
          pins={state.pins}
          onClose={closeTray}
          onOpenBookFolio={(bookId) => {
            setTargetBookId(bookId);
            setActiveTray('folio');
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
            setTargetBookId(bookId);
            setActiveTray('folio');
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
