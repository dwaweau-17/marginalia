import { useCallback, useEffect, useRef, useState } from 'react';
import type { Book, RoomId } from './types/marginalia';
import { useMarginaliaStore } from './hooks/useMarginaliaStore';
import { parseBackupState } from './utils/storage';
import { formatDuration, isAudioBook, toLocalDateISO } from './utils/pacing';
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
import { ReorderBooksTray } from './components/trays/ReorderBooksTray';
import { CreateClubTray } from './components/trays/CreateClubTray';

type ActiveTray =
  | 'none'
  | 'log'
  | 'pin'
  | 'add-book'
  | 'edit-book'
  | 'reorder'
  | 'create-club';

export default function App() {
  const {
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
  } = useMarginaliaStore();

  const [activeRoom, setActiveRoom] = useState<RoomId>('reading');
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [activeTray, setActiveTray] = useState<ActiveTray>('none');
  const [addBookInitialTitle, setAddBookInitialTitle] = useState('');
  const [toast, setToast] = useState<string | null>(null);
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
    (prefillTitle?: string) => {
      setAddBookInitialTitle(prefillTitle ?? '');
      openTray('add-book');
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

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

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
      if (book.status === 'reading') {
        selectBook(book.id);
        navigateRoom('reading');
      } else if (book.status === 'paused' || book.status === 'tbr') {
        startOrResumeBook(book.id);
        navigateRoom('reading');
        showToast(
          book.status === 'paused'
            ? `Resumed “${book.title}”`
            : `Started “${book.title}”`
        );
      } else {
        navigateRoom('books');
      }
    },
    [selectBook, startOrResumeBook, navigateRoom, showToast]
  );

  return (
    <div className="app-viewport">
      <div className="app-shell">
        <TopHeader
          activeRoom={activeRoom}
          theme={state.theme}
          onToggleTheme={toggleTheme}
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
              onSelectBook={selectBook}
              onUpdateDate={updateBookDate}
              onPauseBook={(bookId) => {
                const target = state.books.find((b) => b.id === bookId);
                pauseBook(bookId);
                if (target) {
                  const pos = isAudioBook(target)
                    ? formatDuration(target.currentPage)
                    : `p. ${target.currentPage}`;
                  showToast(`Paused “${target.title}” at ${pos}`);
                }
              }}
              onOpenEditBook={() => openTray('edit-book')}
              onOpenReorder={() => openTray('reorder')}
              onOpenClubs={() => navigateRoom('clubs')}
              onOpenLogSession={() => openTray('log')}
              onOpenPinPage={() => openTray('pin')}
              onOpenAddBook={() => openAddBookTray()}
            />
          }
          books={
            <BooksRoom
              ownerName={state.ownerName}
              allBooks={state.books}
              upNextBooks={upNextBooks}
              finishedBooks={finishedBooks}
              pins={state.pins}
              onStartOrResume={(bookId) => {
                const target = upNextBooks.find((b) => b.id === bookId);
                const wasPaused = target?.status === 'paused';
                startOrResumeBook(bookId);
                navigateRoom('reading');
                if (target) {
                  const pos = isAudioBook(target)
                    ? formatDuration(target.currentPage)
                    : `p. ${target.currentPage}`;
                  showToast(
                    wasPaused
                      ? `Resumed “${target.title}” at ${pos}`
                      : `Started “${target.title}”`
                  );
                }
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
              onOpenBook={(bookId) => {
                const target = state.books.find((b) => b.id === bookId);
                if (target && (target.status === 'paused' || target.status === 'tbr')) {
                  startOrResumeBook(bookId);
                } else {
                  selectBook(bookId);
                }
                navigateRoom('reading');
              }}
              onOpenCreateClub={() => openTray('create-club')}
            />
          }
          search={
            <SearchRoom
              searchInputRef={searchInputRef}
              books={state.books}
              pins={state.pins}
              onOpenBook={handleOpenFromSearch}
              onAddBook={openAddBookTray}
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
            logSession(payload);
            const isAudio = activeBook ? isAudioBook(activeBook) : false;
            showToast(
              isAudio
                ? `Saved · ${formatDuration(payload.toPage)}`
                : `Saved · page ${payload.toPage}`
            );
          }}
        />

        <PinPageTray
          isOpen={activeTray === 'pin'}
          book={activeBook}
          onClose={closeTray}
          onSave={(payload) => {
            pinPage(payload);
            const isAudio = activeBook ? isAudioBook(activeBook) : false;
            showToast(
              isAudio
                ? `Note saved · ${formatDuration(payload.page)}`
                : `Note saved · p. ${payload.page}`
            );
          }}
        />

        <AddBookTray
          isOpen={activeTray === 'add-book'}
          initialTitle={addBookInitialTitle}
          onClose={closeTray}
          onSave={(payload) => {
            addBook(payload);
            navigateRoom('reading');
            showToast(`Added “${payload.title}”`);
          }}
        />

        <EditBookTray
          isOpen={activeTray === 'edit-book'}
          book={activeBook}
          onClose={closeTray}
          onSave={(bookId, payload) => {
            editBook(bookId, payload);
            showToast('Changes saved');
          }}
          onPause={(bookId) => {
            const target = state.books.find((b) => b.id === bookId);
            pauseBook(bookId);
            if (target) {
              const pos = isAudioBook(target)
                ? formatDuration(target.currentPage)
                : `p. ${target.currentPage}`;
              showToast(`Paused “${target.title}” at ${pos}`);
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

        <ReorderBooksTray
          isOpen={activeTray === 'reorder'}
          books={readingBooks}
          activeBookId={activeBook?.id ?? ''}
          onClose={closeTray}
          onSelect={selectBook}
          onReorder={reorderReadingBook}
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
          <div className="toast-banner" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
