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
  formatDistanceToPercent,
  isNoteUnlocked,
} from '../../utils/pacing';
import { BookHeroCard, type ReadingStamp } from './BookHeroCard';
import { ProgressTrack, type ProgressTrackMarker } from './ProgressTrack';
import { LibraryDueSlip } from './LibraryDueSlip';

interface ReadingRoomProps {
  readingBooks: Book[];
  activeBook: Book | undefined;
  pins: MarginPin[];
  clubs: Club[];
  clubNotes: ClubNote[];
  stackLoans: StackLoan[];
  stackCopies: StackCopy[];
  seenUnlockedNoteIds: string[];
  onSelectBook: (bookId: string) => void;
  onUpdateDate: (bookId: string, nextDate: string) => void;
  onPauseBook: (bookId: string) => void;
  onOpenBookFolio: (bookId: string) => void;
  onOpenMarginTimeline: (bookId: string) => void;
  onOpenLogSession: () => void;
  onOpenPinPage: () => void;
  onOpenAddBook: () => void;
  onRenewStackLoan: (copyId: string) => void;
  onRequestReturnStackCopy: (copy: StackCopy) => void;
}

export function ReadingRoom({
  readingBooks,
  activeBook,
  pins,
  clubs,
  clubNotes,
  stackLoans,
  stackCopies,
  seenUnlockedNoteIds,
  onSelectBook,
  onUpdateDate,
  onPauseBook,
  onOpenBookFolio,
  onOpenMarginTimeline,
  onOpenLogSession,
  onOpenPinPage,
  onOpenAddBook,
  onRenewStackLoan,
  onRequestReturnStackCopy,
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
  const seenSet = new Set(seenUnlockedNoteIds);

  const bookPins = pins.filter((p) => p.bookId === activeBook.id);
  const matchingClub = clubs.find((c) => c.bookId === activeBook.id);
  const bookClubNotes = matchingClub
    ? clubNotes.filter(
        (n) =>
          (n.clubId ? n.clubId === matchingClub.id : n.bookId === matchingClub.bookId) &&
          n.bookId === activeBook.id
      )
    : [];

  const activeLoan = stackLoans.find((l) => l.bookId === activeBook.id);
  const loanedCopy = activeLoan
    ? stackCopies.find((c) => c.id === activeLoan.copyId)
    : undefined;

  const sharedNotes = [
    ...(loanedCopy?.notes.map((n) => ({
      id: n.id,
      percent: n.percent,
      source: 'borrowed' as const,
    })) ?? []),
    ...bookClubNotes.map((n) => ({
      id: n.id,
      percent: n.percent,
      source: 'club' as const,
    })),
  ].sort((a, b) => a.percent - b.percent);

  const unreadShared = sharedNotes.filter(
    (n) => isNoteUnlocked(n.percent, pacing.percent) && !seenSet.has(n.id)
  );
  const unreadBorrowed = unreadShared.some((n) => n.source === 'borrowed');
  const unreadClub = unreadShared.some((n) => n.source === 'club');

  const nextLockedShared = sharedNotes.find(
    (n) => !isNoteUnlocked(n.percent, pacing.percent)
  );
  const nextUnlockDistance = nextLockedShared
    ? formatDistanceToPercent(activeBook, nextLockedShared.percent)
    : null;

  const progressMarkers: ProgressTrackMarker[] = [
    ...bookPins.map((p) => ({
      id: `own-${p.id}`,
      percent: p.percent,
      locked: false,
      isNew: false,
      source: 'own' as const,
    })),
    ...sharedNotes.map((n) => {
      const unlocked = isNoteUnlocked(n.percent, pacing.percent);
      return {
        id: `shared-${n.id}`,
        percent: n.percent,
        locked: !unlocked,
        isNew: unlocked && !seenSet.has(n.id),
        source: n.source,
      };
    }),
  ];

  // Universal side-margin icon stamps (off the cover, consistent meaning app-wide)
  const marginStamps: ReadingStamp[] = [];
  if (activeBook.provenance === 'Library Loan') {
    marginStamps.push({
      id: 'library',
      label: 'Library loan',
      onClick: () => {
        const slip = document.getElementById('reading-dates-slip');
        if (slip) {
          slip.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          onOpenBookFolio(activeBook.id);
        }
      },
    });
  }
  if (loanedCopy) {
    marginStamps.push({
      id: 'borrowed',
      label: `Borrowed copy · ${loanedCopy.readerLabel}`,
      hasAlert: unreadBorrowed,
      onClick: () => onOpenMarginTimeline(activeBook.id),
    });
  }
  if (matchingClub) {
    marginStamps.push({
      id: 'club',
      label: `Club · ${matchingClub.name}`,
      hasAlert: unreadClub,
      onClick: () => onOpenMarginTimeline(activeBook.id),
    });
  }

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
          <BookHeroCard
            key={activeBook.id}
            book={activeBook}
            percent={pacing.percent}
            canSwipe={readingBooks.length > 1}
            enterDirection={enterDirection}
            stamps={marginStamps}
            onSwipePrev={goPrev}
            onSwipeNext={goNext}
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

      <ProgressTrack
        book={activeBook}
        percent={pacing.percent}
        markers={progressMarkers}
        unreadCount={unreadShared.length}
        firstUnreadPercent={unreadShared[0]?.percent ?? null}
        nextLockedPercent={nextLockedShared?.percent ?? null}
        nextUnlockDistance={nextUnlockDistance}
        onOpenTimeline={() => onOpenMarginTimeline(activeBook.id)}
      />

      <LibraryDueSlip
        book={activeBook}
        pacing={pacing}
        activeLoan={activeLoan}
        loanedCopy={loanedCopy}
        onUpdateDate={onUpdateDate}
        onPauseLoan={onPauseBook}
        onRenewStackLoan={onRenewStackLoan}
        onRequestReturnStackCopy={onRequestReturnStackCopy}
      />
    </div>
  );
}
