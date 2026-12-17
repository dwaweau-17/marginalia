import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoomId } from './types/marginalia';
import { useMarginaliaStore } from './hooks/useMarginaliaStore';
import { parseBackupState } from './utils/storage';
import { toLocalDateISO } from './utils/pacing';
import { TopHeader } from './components/shell/TopHeader';
import { RoomPager } from './components/shell/RoomPager';
import { BottomBar } from './components/shell/BottomBar';
import { ClubsRoom } from './components/clubs/ClubsRoom';
import { ReadingRoom } from './components/reading/ReadingRoom';
import { BooksRoom } from './components/books/BooksRoom';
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
    updateDueDate,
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
  const [scrollProgress, setScrollProgress] = useState<number>(1);
  const [activeTray, setActiveTray] = useState<ActiveTray>('none');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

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
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        state.theme === 'light' ? '#F3F5F7' : '#16181C'
      );
    }
  }, [state.theme]);

  const closeTray = useCallback(() => setActiveTray('none'), []);

  return (
    <div className="app-viewport">
      <div className="app-shell">
        <TopHeader
          activeRoom={activeRoom}
          theme={state.theme}
          onToggleTheme={toggleTheme}
          onOpenAddBook={() => setActiveTray('add-book')}
        />

        <RoomPager
          activeRoom={activeRoom}
          onRoomChange={setActiveRoom}
          onScrollProgress={setScrollProgress}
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
                setActiveRoom('reading');
              }}
              onOpenCreateClub={() => setActiveTray('create-club')}
            />
          }
          reading={
            <ReadingRoom
              readingBooks={readingBooks}
              activeBook={activeBook}
              pins={state.pins}
              clubs={state.clubs}
              clubNotes={state.clubNotes}
              onSelectBook={selectBook}
              onUpdateDueDate={updateDueDate}
              onPauseBook={(bookId) => {
                const target = state.books.find((b) => b.id === bookId);
                pauseBook(bookId);
                if (target) {
                  showToast(`Paused “${target.title}” at p. ${target.currentPage}`);
                }
              }}
              onOpenEditBook={() => setActiveTray('edit-book')}
              onOpenReorder={() => setActiveTray('reorder')}
              onOpenClubs={() => setActiveRoom('clubs')}
              onOpenLogSession={() => setActiveTray('log')}
              onOpenPinPage={() => setActiveTray('pin')}
              onOpenAddBook={() => setActiveTray('add-book')}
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
                setActiveRoom('reading');
                if (target) {
                  showToast(
                    wasPaused
                      ? `Resumed “${target.title}” at p. ${target.currentPage}`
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
                setActiveRoom('reading');
                showToast('Backup restored');
              }}
              onResetDemo={() => {
                resetDemoData();
                setActiveRoom('reading');
                showToast('Sample data reset');
              }}
            />
          }
        />

        <BottomBar
          activeRoom={activeRoom}
          scrollProgress={scrollProgress}
          onSelectRoom={setActiveRoom}
        />

        <LogSessionTray
          isOpen={activeTray === 'log'}
          book={activeBook}
          onClose={closeTray}
          onSave={(payload) => {
            logSession(payload);
            showToast(`Saved · page ${payload.toPage}`);
          }}
        />

        <PinPageTray
          isOpen={activeTray === 'pin'}
          book={activeBook}
          onClose={closeTray}
          onSave={(payload) => {
            pinPage(payload);
            showToast(`Note saved · p. ${payload.page}`);
          }}
        />

        <AddBookTray
          isOpen={activeTray === 'add-book'}
          onClose={closeTray}
          onSave={(payload) => {
            addBook(payload);
            setActiveRoom('reading');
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
              showToast(`Paused “${target.title}” at p. ${target.currentPage}`);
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
