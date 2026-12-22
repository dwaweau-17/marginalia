import { useState } from 'react';
import type {
  Book,
  Club,
  ClubNote,
  MarginPin,
  StackCopy,
  StackLoan,
} from '../../types/marginalia';
import {
  computePacing,
  formatPinAnchor,
  getRemainingDays,
  isNoteUnlocked,
} from '../../utils/pacing';
import { BookHeroCard } from './BookHeroCard';
import { ProgressTrack } from './ProgressTrack';
import { LibraryDueSlip } from './LibraryDueSlip';

interface ReadingRoomProps {
  readingBooks: Book[];
  activeBook: Book | undefined;
  pins: MarginPin[];
  clubs: Club[];
  clubNotes: ClubNote[];
  stackLoans: StackLoan[];
  stackCopies: StackCopy[];
  onSelectBook: (bookId: string) => void;
  onUpdateDate: (bookId: string, nextDate: string) => void;
  onPauseBook: (bookId: string) => void;
  onOpenEditBook: () => void;
  onOpenBookFolio: (bookId: string) => void;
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
  stackLoans,
  stackCopies,
  onSelectBook,
  onUpdateDate,
  onPauseBook,
  onOpenEditBook,
  onOpenBookFolio,
  onOpenReorder,
  onOpenClubs,
  onOpenLogSession,
  onOpenPinPage,
  onOpenAddBook,
}: ReadingRoomProps) {
  const [enterDirection, setEnterDirection] = useState<'next' | 'prev' | null>(null);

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

  const bookPins = [...pins]
    .filter((p) => p.bookId === activeBook.id)
    .sort((a, b) => new Date(b.pinnedAt).getTime() - new Date(a.pinnedAt).getTime());
  const latestNote = bookPins[0];

  const matchingClub = clubs.find((c) => c.bookId === activeBook.id);
  const bookClubNotes = matchingClub
    ? clubNotes.filter((n) => n.bookId === activeBook.id)
    : [];
  const unlockedClubCount = bookClubNotes.filter((n) =>
    isNoteUnlocked(n.percent, pacing.percent)
  ).length;

  const activeLoan = stackLoans.find((l) => l.bookId === activeBook.id);
  const loanedCopy = activeLoan
    ? stackCopies.find((c) => c.id === activeLoan.copyId)
    : undefined;
  const unlockedLoanCount = loanedCopy
    ? loanedCopy.notes.filter((n) => isNoteUnlocked(n.percent, pacing.percent)).length
    : 0;
  const loanDaysLeft = activeLoan ? getRemainingDays(activeLoan.dueAt) : null;

  const goPrev = () => {
    if (readingBooks.length < 2) return;
    setEnterDirection('prev');
    const prevIdx = (activeIndex - 1 + readingBooks.length) % readingBooks.length;
    onSelectBook(readingBooks[prevIdx].id);
  };

  const goNext = () => {
    if (readingBooks.length < 2) return;
    setEnterDirection('next');
    const nextIdx = (activeIndex + 1) % readingBooks.length;
    onSelectBook(readingBooks[nextIdx].id);
  };

  const selectDirect = (bookId: string, idx: number) => {
    if (idx === activeIndex) return;
    setEnterDirection(idx > activeIndex ? 'next' : 'prev');
    onSelectBook(bookId);
  };

  return (
    <div className="reading-room">
      <div className="reading-stage">
        <div className="reading-carousel">
          {readingBooks.length > 1 && (
            <>
              <span className="reading-carousel__peek reading-carousel__peek--left" aria-hidden="true" />
              <span className="reading-carousel__peek reading-carousel__peek--right" aria-hidden="true" />
            </>
          )}

          <BookHeroCard
            key={activeBook.id}
            book={activeBook}
            percent={pacing.percent}
            canSwipe={readingBooks.length > 1}
            enterDirection={enterDirection}
            onSwipePrev={goPrev}
            onSwipeNext={goNext}
            onEdit={onOpenEditBook}
            onOpenFolio={() => onOpenBookFolio(activeBook.id)}
          />
        </div>

        {readingBooks.length > 1 && (
          <div className="reading-switcher-bar" role="group" aria-label="Switch book">
            <button
              type="button"
              className="reading-switcher__arrow"
              onClick={goPrev}
              aria-label="Previous book"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <div className="reading-carousel__dots">
              {readingBooks.map((book, idx) => (
                <button
                  key={book.id}
                  type="button"
                  className="reading-carousel__dot"
                  aria-label={`Select ${book.title}`}
                  aria-current={book.id === activeBook.id ? 'true' : undefined}
                  onClick={() => selectDirect(book.id, idx)}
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

            <button
              type="button"
              className="reading-switcher__arrow"
              onClick={goNext}
              aria-label="Next book"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6" />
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
        onUpdateDate={onUpdateDate}
        onPauseLoan={onPauseBook}
      />

      {latestNote && (
        <button
          type="button"
          className="last-note-card last-note-card--btn"
          aria-label="Open book notes"
          data-testid="last-note-card"
          onClick={() => onOpenBookFolio(activeBook.id)}
        >
          <div className="last-note-card__top">
            <span className="last-note-card__label">
              Last {latestNote.kind === 'quote' ? 'quote' : 'note'}
              {bookPins.length > 1 ? ` · All ${bookPins.length} ›` : ' ›'}
            </span>
            <span className="last-note-card__page tabular-nums">
              {formatPinAnchor(activeBook, latestNote)}
            </span>
          </div>
          <p className="last-note-card__text">{latestNote.text}</p>
        </button>
      )}

      {loanedCopy && (
        <button
          type="button"
          className="club-bridge-btn"
          onClick={() => onOpenBookFolio(activeBook.id)}
          data-testid="stack-loan-bridge"
        >
          <span className="club-bridge-btn__left">
            <span className="club-bridge-btn__name">
              Borrowed copy · {loanedCopy.readerLabel}
            </span>
            <span className="club-bridge-btn__meta tabular-nums">
              {unlockedLoanCount} of {loanedCopy.notes.length} notes unlocked
              {loanDaysLeft !== null &&
                ` · ${loanDaysLeft <= 0 ? 'due today' : `${loanDaysLeft}d left`}`}
            </span>
          </span>
          <span className="club-bridge-btn__right">
            <span>Read</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </span>
        </button>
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
