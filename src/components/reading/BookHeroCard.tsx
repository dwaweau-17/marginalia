import type { Book } from '../../types/marginalia';

interface BookHeroCardProps {
  book: Book;
  percent: number;
  onEdit: () => void;
}

export function BookHeroCard({ book, percent, onEdit }: BookHeroCardProps) {
  const ribbonHeightPx = Math.round(46 + (Math.max(0, Math.min(100, percent)) / 100) * 216);

  return (
    <article
      className={`book-hero book-hero--${book.coverTone}`}
      aria-label={`${book.title} by ${book.author}, ${percent}%`}
    >
      <div
        className="book-ribbon"
        style={{ height: `${ribbonHeightPx}px` }}
        data-testid="bookmark-ribbon"
        data-percent={percent}
        aria-hidden="true"
      />

      <div className="book-hero__cover">
        <div className="book-hero__spine" aria-hidden="true" />
        <div className="book-hero__frame" aria-hidden="true" />

        <div className="book-hero__meta">
          <p className="book-hero__author">{book.author}</p>
          <h2 className="book-hero__title">{book.title}</h2>
          <div className="book-hero__rule" aria-hidden="true" />
        </div>

        <div className="book-hero__footer">
          <span className="provenance-stamp">{book.provenance}</span>
          <button
            type="button"
            className="book-hero__edit-btn"
            onClick={onEdit}
            aria-label={`Edit ${book.title}`}
            title="Edit book"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}
