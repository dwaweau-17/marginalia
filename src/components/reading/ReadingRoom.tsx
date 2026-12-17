import type { Book, Club, ClubNote, MarginPin } from '../../types/marginalia';
import { computePacing } from '../../utils/pacing';
import { BookHeroCard } from './BookHeroCard';
import { ProgressTrack } from './ProgressTrack';
import { LibraryDueSlip } from './LibraryDueSlip';

interface ReadingRoomProps {
  readingBooks: Book[];
  activeBook: Book | undefined;
  pins: MarginPin[];
  clubs: Club[];
  clubNotes: ClubNote[];
  onSelectBook: (bookId: string) => void;
  onUpdateDueDate: (bookId: string, dueDate: string) => void;
  onPauseBook: (bookId: string) => void;
  onOpenEditBook: () => void;
  onOpenReorder: () => void;
  onOpenClubs: () => void;
  onOpenLogSession: () => void;
  onOpenPinPage: () => void;
  onOpenAddBook: () => void;
}

export function ReadingRoom({
  readingBooks,
  activeBook,
  pins,
  clubs,
  clubNotes,
  onSelectBook,
  onUpdateDueDate,
  onPauseBook,
  onOpenEditBook,
  onOpenReorder,
  onOpenClubs,
  onOpenLogSession,
  onOpenPinPage,
  onOpenAddBook,
}: ReadingRoomProps) {
  if (!activeBook) {
    return (
      <div className="reading-room">
        <div className="reading-empty">
          <h2 className="reading-empty__title">Nothing here yet</h2>
          <p className="reading-empty__copy">
            Pick a book from Books or add one you’re reading now.
          </p>
          <button
            type="button"
            className="reading-action-btn reading-action-btn--primary"
            onClick={onOpenAddBook}
          >
            Add a book
          </button>
        </div>
      </div>
    );
  }

  const activeIndex = readingBooks.findIndex((b) => b.id === activeBook.id);
  const pacing = computePacing(activeBook);

  // Unified last note: picks the most recent pin/note on this book from either Pin note or Log session
  const latestNote = [...pins]
    .filter((p) => p.bookId === activeBook.id)
    .sort((a, b) => new Date(b.pinnedAt).getTime() - new Date(a.pinnedAt).getTime())[0];

  const matchingClub = clubs.find((c) => c.bookId === activeBook.id);
  const bookClubNotes = matchingClub
    ? clubNotes.filter((n) => n.bookId === activeBook.id)
    : [];
  const unlockedClubCount = bookClubNotes.filter(
    (n) => n.percent <= pacing.percent
  ).length;

  const goPrev = () => {
    if (readingBooks.length < 2) return;
    const prevIdx = (activeIndex - 1 + readingBooks.length) % readingBooks.length;
    onSelectBook(readingBooks[prevIdx].id);
  };

  const goNext = () => {
    if (readingBooks.length < 2) return;
    const nextIdx = (activeIndex + 1) % readingBooks.length;
    onSelectBook(readingBooks[nextIdx].id);
  };

  return (
    <div className="reading-room">
      <div className="reading-stage">
        <div className="reading-carousel">
          {readingBooks.length > 1 && (
            <button
              type="button"
              className="reading-carousel__nav reading-carousel__nav--prev"
              onClick={goPrev}
              aria-label="Previous book"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          )}

          <BookHeroCard
            book={activeBook}
            percent={pacing.percent}
            onEdit={onOpenEditBook}
          />

          {readingBooks.length > 1 && (
            <button
              type="button"
              className="reading-carousel__nav reading-carousel__nav--next"
              onClick={goNext}
              aria-label="Next book"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          )}
        </div>

        {readingBooks.length > 1 && (
          <div className="reading-carousel__dots" role="group" aria-label="Switch book">
            {readingBooks.map((book) => (
              <button
                key={book.id}
                type="button"
                className="reading-carousel__dot"
                aria-label={`Select ${book.title}`}
                aria-current={book.id === activeBook.id ? 'true' : undefined}
                onClick={() => onSelectBook(book.id)}
              />
            ))}
            <button
              type="button"
              className="reading-carousel__order-btn tabular-nums"
              onClick={onOpenReorder}
              aria-label="Reorder books"
              title="Jump or reorder books"
            >
              <span>
                {activeIndex + 1} / {readingBooks.length}
              </span>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 15l5 5 5-5M7 9l5-5 5 5" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <div className="reading-actions">
        <button
          type="button"
          className="reading-action-btn reading-action-btn--primary"
          onClick={onOpenLogSession}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
          <span>Log session</span>
        </button>

        <button
          type="button"
          className="reading-action-btn reading-action-btn--secondary"
          onClick={onOpenPinPage}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3h12v18l-6-4-6 4V3Z" />
          </svg>
          <span>Pin note</span>
        </button>
      </div>

      <ProgressTrack book={activeBook} percent={pacing.percent} />

      <LibraryDueSlip
        book={activeBook}
        pacing={pacing}
        onUpdateDueDate={onUpdateDueDate}
        onPauseLoan={onPauseBook}
      />

      {latestNote && (
        <section
          className="last-note-card"
          aria-label="Last note"
          data-testid="last-note-card"
        >
          <div className="last-note-card__top">
            <span className="last-note-card__label">
              Last {latestNote.kind === 'quote' ? 'quote' : 'note'}
            </span>
            <span className="last-note-card__page tabular-nums">
              {latestNote.percent}% · p. {latestNote.page}
            </span>
          </div>
          <p className="last-note-card__text">{latestNote.text}</p>
        </section>
      )}

      {matchingClub && (
        <button
          type="button"
          className="club-bridge-btn"
          onClick={onOpenClubs}
          data-testid="club-bridge-pill"
        >
          <span className="club-bridge-btn__left">
            <span className="club-bridge-btn__name">{matchingClub.name}</span>
            <span className="club-bridge-btn__meta tabular-nums">
              {bookClubNotes.length > 0
                ? `${unlockedClubCount} of ${bookClubNotes.length} notes unlocked`
                : `${matchingClub.memberCount} ${matchingClub.memberCount === 1 ? 'member' : 'members'}`}
            </span>
          </span>
          <span className="club-bridge-btn__right">
            <span>View</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
