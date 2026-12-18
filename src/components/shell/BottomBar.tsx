import type { RoomId } from '../../types/marginalia';

interface BottomBarProps {
  activeRoom: RoomId;
  scrollProgress: number;
  onSelectRoom: (room: RoomId) => void;
  onReselectRoom?: (room: RoomId) => void;
}

const ROOMS: { id: RoomId; label: string }[] = [
  { id: 'reading', label: 'Reading' },
  { id: 'books', label: 'Books' },
  { id: 'clubs', label: 'Clubs' },
  { id: 'search', label: 'Search' },
];

export function BottomBar({
  activeRoom,
  scrollProgress,
  onSelectRoom,
  onReselectRoom,
}: BottomBarProps) {
  const clampedProgress = Math.max(0, Math.min(ROOMS.length - 1, scrollProgress));

  return (
    <nav className="bottom-bar" role="tablist" aria-label="Main navigation">
      <div className="bottom-bar__indicator-track" aria-hidden="true">
        <div
          className="bottom-bar__indicator"
          style={{ transform: `translate3d(${clampedProgress * 100}%, 0, 0)` }}
        >
          <span className="bottom-bar__indicator-ink" />
        </div>
      </div>

      {ROOMS.map((room) => {
        const isActive = activeRoom === room.id;
        return (
          <button
            key={room.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className="bottom-bar__tab"
            onClick={() => {
              if (isActive) {
                onReselectRoom?.(room.id);
              } else {
                onSelectRoom(room.id);
              }
            }}
          >
            {room.id === 'reading' && (
              <svg width="22" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 5.5c3.2 0 6.5.6 9.5 2.3 3-1.7 6.3-2.3 9.5-2.3v13c-3.2 0-6.5.6-9.5 2.2-3-1.6-6.3-2.2-9.5-2.2v-13Z" />
                <line x1="12" y1="7.8" x2="12" y2="20.7" />
                <path
                  d="M15.2 6.2v6.6l1.4-1.2 1.4 1.2V5.8"
                  fill={isActive ? 'currentColor' : 'none'}
                  fillOpacity={isActive ? 0.24 : 0}
                />
              </svg>
            )}
            {room.id === 'books' && (
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="4.5" width="4" height="15" rx="0.8" />
                <line x1="4" y1="8" x2="8" y2="8" />
                <rect x="9.5" y="3.5" width="4.5" height="16" rx="0.8" />
                <line x1="9.5" y1="15.5" x2="14" y2="15.5" />
                <path d="M15.8 5.2l3.8-.7 2.1 14.3-3.8.7z" />
              </svg>
            )}
            {room.id === 'clubs' && (
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="8.5" r="3" />
                <path d="M3.5 19c.6-3.1 2.7-4.8 5.5-4.8s4.9 1.7 5.5 4.8" />
                <circle cx="16.5" cy="9.5" r="2.3" />
                <path d="M16.5 14.3c2 .2 3.5 1.6 4 4.2" />
              </svg>
            )}
            {room.id === 'search' && (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.9-3.9" />
              </svg>
            )}
            <span className="bottom-bar__label">{room.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
