import type { Book, Club, ClubNote } from '../../types/marginalia';
import { computePacing } from '../../utils/pacing';

interface ClubsRoomProps {
  allBooks: Book[];
  clubs: Club[];
  clubNotes: ClubNote[];
  onOpenBook: (bookId: string) => void;
  onOpenCreateClub: () => void;
}

export function ClubsRoom({
  allBooks,
  clubs,
  clubNotes,
  onOpenBook,
  onOpenCreateClub,
}: ClubsRoomProps) {
  return (
    <div className="room-stack">
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="section-action-btn"
          onClick={onOpenCreateClub}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>New club</span>
        </button>
      </div>

      {clubs.map((club) => {
        const clubBook = allBooks.find((b) => b.id === club.bookId);
        const userPercent = clubBook ? computePacing(clubBook).percent : 0;

        const sortedNotes = [...clubNotes]
          .filter(
            (n) =>
              (n.clubId ? n.clubId === club.id : n.bookId === club.bookId) &&
              n.bookId === club.bookId
          )
          .sort((a, b) => a.percent - b.percent);

        const unlockedCount = sortedNotes.filter((n) => n.percent <= userPercent).length;
        const extraMembers = Math.max(0, club.memberCount - club.memberInitials.length);

        return (
          <section key={club.id} aria-label={club.name}>
            <div className="club-card">
              <div className="club-card__header">
                <div>
                  <h3 className="club-card__name">{club.name}</h3>
                  <p className="club-card__book">
                    {clubBook ? `${clubBook.title} · ${clubBook.author}` : 'No book selected'}
                  </p>
                </div>
                <div
                  className="club-avatars"
                  aria-label={`${club.memberCount} ${club.memberCount === 1 ? 'member' : 'members'}`}
                >
                  {club.memberInitials.map((initials) => (
                    <span key={initials} className="club-avatar">
                      {initials}
                    </span>
                  ))}
                  {extraMembers > 0 && (
                    <span className="club-avatar club-avatar--count">
                      +{extraMembers}
                    </span>
                  )}
                </div>
              </div>

              <div className="club-status-bar tabular-nums" data-testid="club-progress-bar">
                <span className="club-status-bar__text">
                  Your progress: {userPercent}%
                  {sortedNotes.length > 0 &&
                    ` · ${unlockedCount} of ${sortedNotes.length} unlocked`}
                </span>
                {clubBook && (
                  <button
                    type="button"
                    className="club-open-book-btn"
                    onClick={() => onOpenBook(clubBook.id)}
                  >
                    Open book
                  </button>
                )}
              </div>

              {sortedNotes.length === 0 ? (
                <p className="club-card__book">
                  No club notes yet.
                </p>
              ) : (
                <div className="club-notes-list">
                  {sortedNotes.map((note) => {
                    const isLocked = note.percent > userPercent;
                    const anchorLabel = `${note.percent}% · ${note.chapter}`;

                    return (
                      <article
                        key={note.id}
                        className={`club-note ${isLocked ? 'club-note--locked' : ''}`}
                        data-testid={`club-note-${note.percent}`}
                        data-locked={isLocked ? 'true' : 'false'}
                      >
                        <div className="club-note__top">
                          <div className="club-note__reader">
                            <span className="club-note__initials">{note.memberInitials}</span>
                            <span className="club-note__name">{note.memberName}</span>
                          </div>
                          <span
                            className={`anchor-badge tabular-nums ${
                              isLocked ? 'anchor-badge--locked' : ''
                            }`}
                          >
                            {anchorLabel}
                          </span>
                        </div>

                        <div className="club-note__body-wrap">
                          <p
                            className={`club-note__text ${
                              isLocked ? 'club-note__text--blurred' : ''
                            }`}
                            aria-hidden={isLocked || undefined}
                          >
                            {note.text}
                          </p>

                          {isLocked && (
                            <div className="club-note__veil">
                              <span className="club-note__seal tabular-nums">
                                <span className="club-note__seal-dot" aria-hidden="true" />
                                Unlocks at {anchorLabel}
                              </span>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
