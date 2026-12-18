import { useMemo, useRef, useState, type RefObject } from 'react';
import type { Book, MarginPin } from '../../types/marginalia';
import {
  computePacing,
  formatDuration,
  formatShortDate,
  isAudioBook,
} from '../../utils/pacing';

interface SearchRoomProps {
  searchInputRef?: RefObject<HTMLInputElement | null>;
  books: Book[];
  pins: MarginPin[];
  onOpenBook: (book: Book) => void;
  onAddBook: (prefillTitle?: string) => void;
}

const STATUS_LABELS: Record<Book['status'], string> = {
  reading: 'Reading',
  paused: 'Paused',
  tbr: 'Up Next',
  finished: 'Finished',
};

export function SearchRoom({
  searchInputRef,
  books,
  pins,
  onOpenBook,
  onAddBook,
}: SearchRoomProps) {
  const [query, setQuery] = useState('');
  const fallbackRef = useRef<HTMLInputElement>(null);
  const inputRef = searchInputRef ?? fallbackRef;

  const trimmed = query.trim();
  const normalized = trimmed.toLowerCase();

  const bookMap = useMemo(() => {
    const map = new Map<string, Book>();
    for (const b of books) map.set(b.id, b);
    return map;
  }, [books]);

  const matchedBooks = useMemo(() => {
    if (!normalized) return [];
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(normalized) ||
        b.author.toLowerCase().includes(normalized)
    );
  }, [books, normalized]);

  const matchedPins = useMemo(() => {
    if (!normalized) return [];
    return pins.filter((p) => {
      const book = bookMap.get(p.bookId);
      return (
        p.text.toLowerCase().includes(normalized) ||
        book?.title.toLowerCase().includes(normalized)
      );
    });
  }, [pins, bookMap, normalized]);

  const recentBooks = useMemo(() => books.slice(0, 4), [books]);

  return (
    <div className="room-stack">
      <div className="search-box">
        <span className="search-box__icon" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7.5" />
            <path d="M20 20l-3.8-3.8" />
          </svg>
        </span>
        <input
          ref={inputRef}
          type="text"
          className="search-box__input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your books & notes…"
          aria-label="Search books and notes"
        />
        {query.length > 0 && (
          <button
            type="button"
            className="field-clear-btn"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </div>

      {/* Primary thumb-zone action to add a book (pre-fills title if user typed one!) */}
      <button
        type="button"
        className="search-add-card"
        onClick={() => onAddBook(trimmed || undefined)}
        data-testid="search-add-book-btn"
      >
        <span>
          <span className="search-add-card__title">
            {trimmed ? `Add “${trimmed}”` : 'Add a book'}
          </span>
          <span className="search-add-card__sub">
            Print, e-book, or audiobook
          </span>
        </span>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      {!trimmed ? (
        <section aria-label="Your books">
          <div className="section-heading">
            <h2 className="section-heading__title">In your library</h2>
            <span className="section-heading__meta tabular-nums">
              {books.length} {books.length === 1 ? 'book' : 'books'}
            </span>
          </div>
          <div className="tbr-list">
            {recentBooks.map((book) => {
              const { percent } = computePacing(book);
              const audio = isAudioBook(book);
              return (
                <button
                  key={book.id}
                  type="button"
                  className="search-result-btn"
                  onClick={() => onOpenBook(book)}
                >
                  <span className="tbr-item__info">
                    <span className="tbr-item__title" style={{ display: 'block' }}>
                      {book.title}
                    </span>
                    <span className="tbr-item__meta tabular-nums" style={{ display: 'block', margin: 0 }}>
                      {book.author} ·{' '}
                      {audio ? formatDuration(book.totalPages) : `${book.totalPages} pp`}
                    </span>
                  </span>
                  <span className="search-result-btn__status tabular-nums">
                    {book.status === 'reading' ? `${percent}%` : STATUS_LABELS[book.status]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <>
          {matchedBooks.length > 0 && (
            <section aria-label="Matching books">
              <div className="section-heading">
                <h2 className="section-heading__title">Books</h2>
                <span className="section-heading__meta tabular-nums">
                  {matchedBooks.length}
                </span>
              </div>
              <div className="tbr-list">
                {matchedBooks.map((book) => {
                  const { percent } = computePacing(book);
                  return (
                    <button
                      key={book.id}
                      type="button"
                      className="search-result-btn"
                      onClick={() => onOpenBook(book)}
                    >
                      <span className="tbr-item__info">
                        <span className="tbr-item__title" style={{ display: 'block' }}>
                          {book.title}
                        </span>
                        <span className="tbr-item__meta" style={{ display: 'block', margin: 0 }}>
                          {book.author}
                        </span>
                      </span>
                      <span className="search-result-btn__status tabular-nums">
                        {book.status === 'reading' ? `${percent}%` : STATUS_LABELS[book.status]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {matchedPins.length > 0 && (
            <section aria-label="Matching notes">
              <div className="section-heading">
                <h2 className="section-heading__title">Notes</h2>
                <span className="section-heading__meta tabular-nums">
                  {matchedPins.length}
                </span>
              </div>
              <div className="ledger-list">
                {matchedPins.map((pin) => {
                  const book = bookMap.get(pin.bookId);
                  const audio = book ? isAudioBook(book) : false;
                  return (
                    <article key={pin.id} className="ledger-entry">
                      <div className="ledger-entry__top">
                        <span className="ledger-entry__tag">
                          {pin.kind === 'quote' ? 'Quote' : 'Note'}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="anchor-badge tabular-nums">
                            {pin.percent}% ·{' '}
                            {audio ? formatDuration(pin.page) : `p. ${pin.page}`}
                          </span>
                          <span className="ledger-entry__date tabular-nums">
                            {formatShortDate(pin.pinnedAt)}
                          </span>
                        </div>
                      </div>
                      <h3 className="ledger-entry__title">
                        {book?.title ?? 'Untitled'}
                      </h3>
                      <p className="ledger-entry__quote">{pin.text}</p>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {matchedBooks.length === 0 && matchedPins.length === 0 && (
            <div className="club-card">
              <p className="club-card__book">
                No matches in your library yet. Tap above to add “{trimmed}”.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
