import { useEffect, useMemo, useState } from 'react';
import type { Book, MarginPin } from '../../types/marginalia';
import { formatPinAnchor, formatShortDate } from '../../utils/pacing';
import { BaseTray } from './BaseTray';

interface AllNotesTrayProps {
  isOpen: boolean;
  books: Book[];
  pins: MarginPin[];
  onClose: () => void;
  onOpenBookFolio: (bookId: string) => void;
  onDeletePin: (pinId: string) => void;
}

export function AllNotesTray({
  isOpen,
  books,
  pins,
  onClose,
  onOpenBookFolio,
  onDeletePin,
}: AllNotesTrayProps) {
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'note' | 'quote'>('all');
  const [bookFilter, setBookFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'recent' | 'by-book'>('recent');

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setKindFilter('all');
      setBookFilter('all');
    }
  }, [isOpen]);

  const bookMap = useMemo(() => {
    const map = new Map<string, Book>();
    for (const b of books) map.set(b.id, b);
    return map;
  }, [books]);

  // Books that have at least 1 note, sorted by count desc
  const booksWithNotes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pins) {
      counts.set(p.bookId, (counts.get(p.bookId) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([bookId, count]) => ({ book: bookMap.get(bookId), bookId, count }))
      .filter((entry): entry is { book: Book; bookId: string; count: number } => Boolean(entry.book))
      .sort((a, b) => b.count - a.count);
  }, [pins, bookMap]);

  const topAuthor = useMemo(() => {
    const authorCounts = new Map<string, number>();
    for (const p of pins) {
      const b = bookMap.get(p.bookId);
      if (!b) continue;
      authorCounts.set(b.author, (authorCounts.get(b.author) ?? 0) + 1);
    }
    let best: { name: string; count: number } | null = null;
    for (const [name, count] of authorCounts.entries()) {
      if (!best || count > best.count) best = { name, count };
    }
    return best;
  }, [pins, bookMap]);

  const filteredPins = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...pins]
      .filter((p) => (kindFilter === 'all' ? true : p.kind === kindFilter))
      .filter((p) => (bookFilter === 'all' ? true : p.bookId === bookFilter))
      .filter((p) => {
        if (!q) return true;
        const b = bookMap.get(p.bookId);
        return (
          p.text.toLowerCase().includes(q) ||
          b?.title.toLowerCase().includes(q) ||
          b?.author.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.pinnedAt).getTime() - new Date(a.pinnedAt).getTime());
  }, [pins, bookMap, kindFilter, bookFilter, query]);

  const groupedByBook = useMemo(() => {
    const groups = new Map<string, MarginPin[]>();
    for (const pin of filteredPins) {
      const arr = groups.get(pin.bookId) ?? [];
      arr.push(pin);
      groups.set(pin.bookId, arr);
    }
    return [...groups.entries()]
      .map(([bookId, items]) => ({
        book: bookMap.get(bookId),
        bookId,
        items: [...items].sort((a, b) => a.percent - b.percent),
      }))
      .sort((a, b) => b.items.length - a.items.length);
  }, [filteredPins, bookMap]);

  const quotesCount = pins.filter((p) => p.kind === 'quote').length;
  const notesCount = pins.length - quotesCount;

  return (
    <BaseTray
      isOpen={isOpen}
      title="Notes & quotes"
      subtitle={`${pins.length} saved across ${booksWithNotes.length} ${
        booksWithNotes.length === 1 ? 'book' : 'books'
      }`}
      onClose={onClose}
    >
      {pins.length === 0 ? (
        <div className="folio-empty">
          <p className="club-card__book">
            No notes yet. Tap “Pin note” while reading to keep a quote or thought.
          </p>
        </div>
      ) : (
        <>
          {/* Quiet factual summary for heavy annotators */}
          <div className="notes-summary-strip tabular-nums">
            <span>
              {notesCount} {notesCount === 1 ? 'note' : 'notes'} · {quotesCount}{' '}
              {quotesCount === 1 ? 'quote' : 'quotes'}
            </span>
            {topAuthor && booksWithNotes.length > 1 && (
              <span className="field-hint">
                Most noted: {topAuthor.name} ({topAuthor.count})
              </span>
            )}
          </div>

          <div className="search-box">
            <span className="search-box__icon" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7.5" />
                <path d="M20 20l-3.8-3.8" />
              </svg>
            </span>
            <input
              type="text"
              className="search-box__input"
              style={{ height: '40px', fontSize: '0.88rem' }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes, quotes, or authors…"
              aria-label="Search all notes and quotes"
            />
            {query && (
              <button
                type="button"
                className="field-clear-btn"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="folio-filter-row">
            <div className="note-composer__toggle" role="tablist" aria-label="Note type">
              {(['all', 'note', 'quote'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={kindFilter === k}
                  className={`note-composer__pill ${
                    kindFilter === k ? 'note-composer__pill--active' : ''
                  }`}
                  onClick={() => setKindFilter(k)}
                >
                  {k === 'all' ? 'All' : k === 'note' ? 'Notes' : 'Quotes'}
                </button>
              ))}
            </div>

            <div className="note-composer__toggle" role="tablist" aria-label="Group view">
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'recent'}
                className={`note-composer__pill ${
                  viewMode === 'recent' ? 'note-composer__pill--active' : ''
                }`}
                onClick={() => setViewMode('recent')}
              >
                Recent
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'by-book'}
                className={`note-composer__pill ${
                  viewMode === 'by-book' ? 'note-composer__pill--active' : ''
                }`}
                onClick={() => setViewMode('by-book')}
              >
                By book
              </button>
            </div>
          </div>

          {booksWithNotes.length > 1 && (
            <select
              className="field-input"
              style={{ height: '38px', fontSize: '0.84rem' }}
              value={bookFilter}
              onChange={(e) => setBookFilter(e.target.value)}
              aria-label="Filter by book"
            >
              <option value="all">All books ({booksWithNotes.length})</option>
              {booksWithNotes.map(({ book, count }) => (
                <option key={book.id} value={book.id}>
                  {book.title} ({count})
                </option>
              ))}
            </select>
          )}

          {filteredPins.length === 0 ? (
            <div className="folio-empty">
              <p className="field-hint">No notes match your filter.</p>
            </div>
          ) : viewMode === 'recent' ? (
            <div className="ledger-list">
              {filteredPins.map((pin) => {
                const book = bookMap.get(pin.bookId);
                return (
                  <article key={pin.id} className="ledger-entry">
                    <div className="ledger-entry__top">
                      <span className="ledger-entry__tag">
                        {pin.kind === 'quote' ? 'Quote' : 'Note'}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="anchor-badge tabular-nums">
                          {formatPinAnchor(book, pin)}
                        </span>
                        <span className="ledger-entry__date tabular-nums">
                          {formatShortDate(pin.pinnedAt)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="ledger-entry__book-link"
                      onClick={() => book && onOpenBookFolio(book.id)}
                    >
                      {book?.title ?? 'Untitled'}
                      {book?.author ? ` · ${book.author}` : ''}
                    </button>
                    <p className="ledger-entry__quote">{pin.text}</p>
                    <div className="pin-card-actions">
                      {book && (
                        <button
                          type="button"
                          className="pin-card-action"
                          onClick={() => onOpenBookFolio(book.id)}
                        >
                          Open book
                        </button>
                      )}
                      <button
                        type="button"
                        className="pin-card-action pin-card-action--danger"
                        onClick={() => onDeletePin(pin.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="notes-grouped-list">
              {groupedByBook.map(({ book, bookId, items }) => (
                <section key={bookId} className="notes-book-group">
                  <button
                    type="button"
                    className="notes-book-group__header"
                    onClick={() => book && onOpenBookFolio(book.id)}
                  >
                    <span>
                      <span className="notes-book-group__title">
                        {book?.title ?? 'Untitled'}
                      </span>
                      {book?.author && (
                        <span className="notes-book-group__author">{book.author}</span>
                      )}
                    </span>
                    <span className="anchor-badge tabular-nums">{items.length} ›</span>
                  </button>
                  <div className="ledger-list">
                    {items.map((pin) => (
                      <article key={pin.id} className="ledger-entry">
                        <div className="ledger-entry__top">
                          <span className="ledger-entry__tag">
                            {pin.kind === 'quote' ? 'Quote' : 'Note'}
                          </span>
                          <span className="anchor-badge tabular-nums">
                            {formatPinAnchor(book, pin)}
                          </span>
                        </div>
                        <p className="ledger-entry__quote">{pin.text}</p>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </BaseTray>
  );
}
