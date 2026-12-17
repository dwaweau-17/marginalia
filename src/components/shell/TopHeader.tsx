import type { RoomId, ThemeMode } from '../../types/marginalia';

interface TopHeaderProps {
  activeRoom: RoomId;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAddBook?: () => void;
}

const ROOM_TITLES: Record<RoomId, string> = {
  clubs: 'Clubs',
  reading: 'Reading',
  books: 'Books',
};

export function TopHeader({
  activeRoom,
  theme,
  onToggleTheme,
  onOpenAddBook,
}: TopHeaderProps) {
  return (
    <header className="top-header">
      <div className="top-header__left">
        <h1 className="top-header__room">{ROOM_TITLES[activeRoom]}</h1>
      </div>

      <div className="top-header__actions">
        {onOpenAddBook && (
          <button
            type="button"
            className="header-add-btn"
            onClick={onOpenAddBook}
            aria-label="Add a book"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Book</span>
          </button>
        )}

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          title={theme === 'light' ? 'Dark mode' : 'Light mode'}
        >
          {theme === 'light' ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
            </svg>
          )}
        </button>
      </div>
    </header>
  );
}
