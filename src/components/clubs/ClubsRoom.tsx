import { useState } from 'react';
import type {
  Book,
  Club,
  ClubNote,
  StackCopy,
  StackLoan,
} from '../../types/marginalia';
import { computePacing, getRemainingDays, isNoteUnlocked } from '../../utils/pacing';
import { BookCoverThumb } from '../common/BookCoverThumb';
import { NoteProgressTrack } from '../common/NoteProgressTrack';
import { NOTE_REACTIONS } from '../trays/MarginTimelineTray';

interface ClubsRoomProps {
  allBooks: Book[];
  clubs: Club[];
  clubNotes: ClubNote[];
  stackCopies: StackCopy[];
  stackLoans: StackLoan[];
  noteReactions: Record<string, string[]>;
  appreciatedReaders: Record<string, { lastBookTitle: string; savedAt: string }>;
  onOpenBook: (bookId: string) => void;
  onOpenMarginTimeline: (bookId: string) => void;
  onOpenCreateClub: () => void;
  onCheckoutStackCopy: (copy: StackCopy) => void;
  onRenewStackLoan: (copyId: string) => void;
  onRequestReturnStackCopy: (copy: StackCopy) => void;
  onToggleReaction: (noteId: string, emoji: string) => void;
}

export function ClubsRoom({
  allBooks,
  clubs,
  clubNotes,
  stackCopies,
  stackLoans,
  noteReactions,
  appreciatedReaders,
  onOpenBook,
  onOpenMarginTimeline,
  onOpenCreateClub,
  onCheckoutStackCopy,
  onRenewStackLoan,
  onRequestReturnStackCopy,
  onToggleReaction,
}: ClubsRoomProps) {
  const [view, setView] = useState<'clubs' | 'stacks'>('clubs');

  const loanedCopyIds = new Set(stackLoans.map((l) => l.copyId));
  const availableCopies = [...stackCopies]
    .filter((c) => !loanedCopyIds.has(c.id))
    .sort((a, b) => {
      const aFav = appreciatedReaders[a.readerId] ? 1 : 0;
      const bFav = appreciatedReaders[b.readerId] ? 1 : 0;
      return bFav - aFav;
    });

  const handlePickRandomCopy = () => {
    if (availableCopies.length === 0) return;
    const chosen = availableCopies[Math.floor(Math.random() * availableCopies.length)];
    onCheckoutStackCopy(chosen);
  };

  return (
    <div className="room-stack">
      <div className="clubs-top-bar">
        <div
          className="books-segmented"
          role="tablist"
          aria-label="Shared reading views"
          style={{ gridTemplateColumns: '1fr 1fr', flex: 1 }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'clubs'}
            className="books-segmented__tab tabular-nums"
            onClick={() => setView('clubs')}
          >
            Clubs ({clubs.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'stacks'}
            className="books-segmented__tab tabular-nums"
            onClick={() => setView('stacks')}
          >
            The Stacks{stackLoans.length > 0 ? ` (${stackLoans.length})` : ''}
          </button>
        </div>

        {view === 'clubs' && (
          <button
            type="button"
            className="section-action-btn"
            onClick={onOpenCreateClub}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>New</span>
          </button>
        )}
      </div>

      {view === 'clubs' &&
        clubs.map((club) => {
          const clubBook = allBooks.find((b) => b.id === club.bookId);
          const userPercent = clubBook ? computePacing(clubBook).percent : 0;

          const sortedNotes = [...clubNotes]
            .filter(
              (n) =>
                (n.clubId ? n.clubId === club.id : n.bookId === club.bookId) &&
                n.bookId === club.bookId
            )
            .sort((a, b) => a.percent - b.percent);

          const unlockedCount = sortedNotes.filter((n) =>
            isNoteUnlocked(n.percent, userPercent)
          ).length;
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
                    <div className="loan-header-actions">
                      <button
                        type="button"
                        className="pin-card-action"
                        onClick={() => onOpenMarginTimeline(clubBook.id)}
                      >
                        Timeline
                      </button>
                      <button
                        type="button"
                        className="club-open-book-btn"
                        onClick={() => onOpenBook(clubBook.id)}
                      >
                        Open book
                      </button>
                    </div>
                  )}
                </div>

                {sortedNotes.length === 0 ? (
                  <p className="club-card__book">No club notes yet.</p>
                ) : (
                  <div className="club-notes-list">
                    {sortedNotes.map((note) => {
                      const isLocked = !isNoteUnlocked(note.percent, userPercent);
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

      {view === 'stacks' && (
        <>
          {stackLoans.length > 0 && (
            <section className="room-stack" style={{ gap: '12px' }} aria-label="Borrowed annotated copies">
              <div className="section-heading" style={{ marginBottom: 0 }}>
                <h2 className="section-heading__title">Borrowed</h2>
                <span className="section-heading__meta tabular-nums">
                  {stackLoans.length} active
                </span>
              </div>

              {stackLoans.map((loan) => {
                const copy = stackCopies.find((c) => c.id === loan.copyId);
                const book = allBooks.find((b) => b.id === loan.bookId);
                if (!copy) return null;

                const userPercent = book ? computePacing(book).percent : 0;
                const sortedNotes = [...copy.notes].sort((a, b) => a.percent - b.percent);
                const unlockedCount = sortedNotes.filter((n) =>
                  isNoteUnlocked(n.percent, userPercent)
                ).length;
                const daysLeft = getRemainingDays(loan.dueAt);

                return (
                  <div key={loan.copyId} className="club-card">
                    <div className="club-card__header">
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', minWidth: 0 }}>
                        <BookCoverThumb
                          title={copy.bookTitle}
                          coverTone={copy.coverTone}
                          size="sm"
                        />
                        <div style={{ minWidth: 0 }}>
                          <h3 className="club-card__name">{copy.bookTitle}</h3>
                          <p className="club-card__book">
                            Marked by {copy.readerLabel}
                            {daysLeft !== null &&
                              ` · ${daysLeft <= 0 ? 'Due today' : `${daysLeft} days left`}`}
                          </p>
                        </div>
                      </div>
                      <div className="loan-header-actions">
                        <button
                          type="button"
                          className="pin-card-action"
                          onClick={() => onRenewStackLoan(copy.id)}
                        >
                          Renew +14d
                        </button>
                        <button
                          type="button"
                          className="pin-card-action"
                          onClick={() => onRequestReturnStackCopy(copy)}
                        >
                          Return
                        </button>
                      </div>
                    </div>

                    <div className="club-status-bar tabular-nums">
                      <span className="club-status-bar__text">
                        Your progress: {userPercent}% · {unlockedCount} of {sortedNotes.length} unlocked
                      </span>
                      {book && (
                        <button
                          type="button"
                          className="club-open-book-btn"
                          onClick={() => onOpenMarginTimeline(book.id)}
                        >
                          Margins ›
                        </button>
                      )}
                    </div>

                    <NoteProgressTrack
                      percent={userPercent}
                      markers={sortedNotes.map((n) => ({
                        id: n.id,
                        percent: n.percent,
                        kind: n.kind,
                      }))}
                    />

                    <div className="club-notes-list">
                      {sortedNotes.map((note) => {
                        const isLocked = !isNoteUnlocked(note.percent, userPercent);
                        const anchorLabel = note.chapter
                          ? `${note.percent}% · ${note.chapter}`
                          : `${note.percent}%`;
                        const reactions = noteReactions[note.id] ?? [];

                        return (
                          <article
                            key={note.id}
                            className={`club-note ${isLocked ? 'club-note--locked' : ''}`}
                            data-locked={isLocked ? 'true' : 'false'}
                          >
                            <div className="club-note__top">
                              <div className="club-note__reader">
                                <span className="club-note__initials">{copy.readerInitials}</span>
                                <span className="club-note__name">
                                  {note.kind === 'quote' ? 'Quote' : copy.readerLabel}
                                </span>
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

                            {!isLocked && (
                              <div className="margin-marks-row">
                                <div className="reaction-picker" role="group" aria-label="React with emoji">
                                  {NOTE_REACTIONS.map((emoji) => {
                                    const active = reactions.includes(emoji);
                                    return (
                                      <button
                                        key={emoji}
                                        type="button"
                                        aria-pressed={active}
                                        className={`reaction-btn ${
                                          active ? 'reaction-btn--active' : ''
                                        }`}
                                        onClick={() => onToggleReaction(note.id, emoji)}
                                      >
                                        {emoji}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          <section className="room-stack" style={{ gap: '10px' }} aria-label="Available copies in The Stacks">
            <div className="section-heading" style={{ marginBottom: 0 }}>
              <h2 className="section-heading__title">On the shelf</h2>
              {availableCopies.length > 0 && (
                <button
                  type="button"
                  className="section-action-btn"
                  onClick={handlePickRandomCopy}
                >
                  Pick one for me
                </button>
              )}
            </div>

            {availableCopies.length === 0 ? (
              <div className="club-card">
                <p className="club-card__book">
                  You’ve borrowed every sample copy on the shelf right now. Return one anytime to put it back.
                </p>
              </div>
            ) : (
              <div className="tbr-list">
                {availableCopies.map((copy) => {
                  const affinity = appreciatedReaders[copy.readerId];
                  return (
                    <article key={copy.id} className="tbr-item">
                      <BookCoverThumb
                        title={copy.bookTitle}
                        coverTone={copy.coverTone}
                        size="sm"
                      />
                      <div className="tbr-item__info">
                        <h3 className="tbr-item__title">{copy.bookTitle}</h3>
                        <p className="tbr-item__meta tabular-nums">
                          {copy.bookAuthor} · {copy.notes.length} notes by {copy.readerLabel}
                        </p>
                        <p className="stack-copy__note">{copy.copyNote}</p>
                        <div style={{ marginTop: '6px' }}>
                          <NoteProgressTrack
                            compact
                            percent={null}
                            markers={copy.notes.map((n) => ({
                              id: n.id,
                              percent: n.percent,
                              kind: n.kind,
                            }))}
                          />
                        </div>
                        <div className="tbr-item__badges" style={{ marginTop: '5px' }}>
                          {affinity && (
                            <span className="copy-badge copy-badge--accent">
                              Reader you enjoyed on {affinity.lastBookTitle}
                            </span>
                          )}
                          {copy.moodTags.map((tag) => (
                            <span key={tag} className="copy-badge">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="tbr-item__btn"
                        onClick={() => onCheckoutStackCopy(copy)}
                      >
                        Borrow
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
