import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { Book, MarginPin, StackCopy, StackLoan } from '../../types/marginalia';
import {
  searchOpenLibrary,
  type CatalogBook,
  type CatalogSearchMode,
} from '../../utils/catalog';
import {
  computePacing,
  formatPinAnchor,
  formatShortDate,
  formatTotalLength,
  normalizeBookKey,
} from '../../utils/pacing';
import { BookCoverThumb, resolveBookCoverSrc } from '../common/BookCoverThumb';

interface SearchRoomProps {
  isActive: boolean;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  books: Book[];
  pins: MarginPin[];
  stackCopies: StackCopy[];
  stackLoans: StackLoan[];
  onOpenBook: (book: Book) => void;
  onOpenBooksRoom: () => void;
  onOpenCatalogInfo: (catalogBook: CatalogBook) => void;
  onQuickAddCatalogBook: (catalogBook: CatalogBook) => void;
  onAddBook: (prefillTitle?: string, catalogBook?: CatalogBook | null) => void;
  onCheckoutStackCopy: (copy: StackCopy) => void;
}

const STATUS_LABELS: Record<Book['status'], string> = {
  reading: 'Reading',
  paused: 'Paused',
  tbr: 'Up Next',
  finished: 'Finished',
  dnf: 'DNF',
};

export function SearchRoom({
  isActive,
  searchInputRef,
  books,
  pins,
  stackCopies,
  stackLoans,
  onOpenBook,
  onOpenBooksRoom,
  onOpenCatalogInfo,
  onQuickAddCatalogBook,
  onAddBook,
  onCheckoutStackCopy,
}: SearchRoomProps) {
  const [query, setQuery] = useState('');
  const [searchMode, setSearchMode] = useState<CatalogSearchMode>('all');
  const [catalogResults, setCatalogResults] = useState<CatalogBook[]>([]);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [catalogPage, setCatalogPage] = useState(1);
  const [hasMoreCatalog, setHasMoreCatalog] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [catalogStatus, setCatalogStatus] = useState<'idle' | 'loading' | 'done' | 'offline'>('idle');

  const fallbackRef = useRef<HTMLInputElement>(null);
  const inputRef = searchInputRef ?? fallbackRef;
  const wasActiveRef = useRef(isActive);

  // Clear previous search cleanly whenever navigating away from the Search tab
  useEffect(() => {
    if (wasActiveRef.current && !isActive) {
      setQuery('');
      setSearchMode('all');
      setCatalogResults([]);
      setCatalogStatus('idle');
      setCatalogPage(1);
      setHasMoreCatalog(false);
    }
    wasActiveRef.current = isActive;
  }, [isActive]);

  const trimmed = query.trim();
  const normalized = trimmed.toLowerCase();

  useEffect(() => {
    if (trimmed.length < 2) {
      setCatalogResults([]);
      setCatalogTotal(0);
      setCatalogPage(1);
      setHasMoreCatalog(false);
      setCatalogStatus('idle');
      return;
    }

    const controller = new AbortController();
    setCatalogStatus('loading');
    setCatalogPage(1);

    const timer = window.setTimeout(async () => {
      try {
        const res = await searchOpenLibrary(trimmed, {
          mode: searchMode,
          page: 1,
          limit: 12,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setCatalogResults(res.items);
          setCatalogTotal(res.numFound);
          setHasMoreCatalog(res.hasMore);
          setCatalogStatus('done');
        }
      } catch {
        if (!controller.signal.aborted) {
          setCatalogResults([]);
          setCatalogTotal(0);
          setHasMoreCatalog(false);
          setCatalogStatus('offline');
        }
      }
    }, 340);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, searchMode]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMoreCatalog) return;
    const nextPage = catalogPage + 1;
    setLoadingMore(true);
    try {
      const res = await searchOpenLibrary(trimmed, {
        mode: searchMode,
        page: nextPage,
        limit: 12,
      });
      setCatalogResults((prev) => {
        const existingKeys = new Set(prev.map((i) => i.key));
        const fresh = res.items.filter((i) => !existingKeys.has(i.key));
        return [...prev, ...fresh];
      });
      setCatalogPage(nextPage);
      setHasMoreCatalog(res.hasMore);
    } catch {
      setHasMoreCatalog(false);
    } finally {
      setLoadingMore(false);
    }
  };

  const bookMap = useMemo(() => {
    const map = new Map<string, Book>();
    for (const b of books) map.set(b.id, b);
    return map;
  }, [books]);

  const existingLibraryByKey = useMemo(() => {
    const map = new Map<string, Book>();
    for (const b of books) {
      if (b.workKey) map.set(b.workKey, b);
      map.set(normalizeBookKey(b.title, b.author), b);
    }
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
        book?.title.toLowerCase().includes(normalized) ||
        book?.author.toLowerCase().includes(normalized)
      );
    });
  }, [pins, bookMap, normalized]);

  const matchedStackCopies = useMemo(() => {
    if (!normalized) return [];
    return stackCopies.filter(
      (c) =>
        c.bookTitle.toLowerCase().includes(normalized) ||
        c.bookAuthor.toLowerCase().includes(normalized)
    );
  }, [stackCopies, normalized]);

  const loanedCopyIds = useMemo(
    () => new Set(stackLoans.map((l) => l.copyId)),
    [stackLoans]
  );

  const recentBooks = useMemo(() => books.slice(0, 5), [books]);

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
          onFocus={(e) => {
            if (e.currentTarget.value.length > 0) {
              e.currentTarget.select();
            }
          }}
          placeholder="Search books, authors, or notes…"
          aria-label="Search books, authors, or notes"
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

      {/* Primary thumb-zone manual add action */}
      <button
        type="button"
        className="search-add-card"
        onClick={() => onAddBook(trimmed || undefined, null)}
        data-testid="search-add-book-btn"
      >
        <span>
          <span className="search-add-card__title">
            {trimmed ? `Add “${trimmed}” manually` : 'Add a book manually'}
          </span>
          <span className="search-add-card__sub">
            Print, e-book, audiobook, or % tracked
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
            {books.length > recentBooks.length ? (
              <button
                type="button"
                className="pin-card-action"
                onClick={onOpenBooksRoom}
              >
                View all ({books.length}) ›
              </button>
            ) : (
              <span className="section-heading__meta tabular-nums">
                {books.length} {books.length === 1 ? 'book' : 'books'}
              </span>
            )}
          </div>
          <div className="tbr-list">
            {recentBooks.map((book) => {
              const { percent } = computePacing(book);
              return (
                <button
                  key={book.id}
                  type="button"
                  className="search-result-btn"
                  onClick={() => onOpenBook(book)}
                >
                  <BookCoverThumb
                    title={book.title}
                    coverTone={book.coverTone}
                    coverSrc={resolveBookCoverSrc(book)}
                    size="sm"
                  />
                  <span className="tbr-item__info">
                    <span className="tbr-item__title" style={{ display: 'block' }}>
                      {book.title}
                    </span>
                    <span className="tbr-item__meta tabular-nums" style={{ display: 'block', margin: 0 }}>
                      {book.author} · {formatTotalLength(book)}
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
            <section aria-label="Matching books in your library">
              <div className="section-heading">
                <h2 className="section-heading__title">Your books</h2>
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
                      <BookCoverThumb
                        title={book.title}
                        coverTone={book.coverTone}
                        coverSrc={resolveBookCoverSrc(book)}
                        size="sm"
                      />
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

          {matchedStackCopies.length > 0 && (
            <section aria-label="Annotated copies in The Stacks">
              <div className="section-heading">
                <h2 className="section-heading__title">Annotated copies</h2>
                <span className="section-heading__meta tabular-nums">
                  {matchedStackCopies.length} available
                </span>
              </div>
              <div className="tbr-list">
                {matchedStackCopies.map((copy) => {
                  const isLoaned = loanedCopyIds.has(copy.id);
                  return (
                    <article key={copy.id} className="tbr-item">
                      <BookCoverThumb
                        title={copy.bookTitle}
                        coverTone={copy.coverTone}
                        size="sm"
                      />
                      <div className="tbr-item__info">
                        <h3 className="tbr-item__title">{copy.bookTitle}</h3>
                        <p className="tbr-item__meta">
                          Marked by {copy.readerLabel} · {copy.notes.length} notes
                        </p>
                        <p className="stack-copy__note">{copy.copyNote}</p>
                      </div>
                      <button
                        type="button"
                        className="tbr-item__btn"
                        disabled={isLoaned}
                        onClick={() => onCheckoutStackCopy(copy)}
                      >
                        {isLoaned ? 'Borrowed' : 'Borrow'}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {matchedPins.length > 0 && (
            <section aria-label="Matching notes">
              <div className="section-heading">
                <h2 className="section-heading__title">Your notes</h2>
                <span className="section-heading__meta tabular-nums">
                  {matchedPins.length}
                </span>
              </div>
              <div className="ledger-list">
                {matchedPins.map((pin) => {
                  const book = bookMap.get(pin.bookId);
                  return (
                    <article
                      key={pin.id}
                      className="ledger-entry ledger-entry--clickable"
                      onClick={() => book && onOpenBook(book)}
                    >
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

          {trimmed.length >= 2 && (
            <section aria-label="Book catalog results">
              <div className="section-heading">
                <h2 className="section-heading__title">Catalog</h2>
                <span className="section-heading__meta tabular-nums">
                  {catalogStatus === 'loading'
                    ? 'Searching…'
                    : catalogStatus === 'offline'
                      ? 'Offline'
                      : `${catalogResults.length}${
                          catalogTotal > catalogResults.length
                            ? ` of ${catalogTotal.toLocaleString()}`
                            : ''
                        }`}
                </span>
              </div>

              <div className="catalog-mode-chips" role="tablist" aria-label="Search scope">
                {(['all', 'title', 'author'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={searchMode === m}
                    className={`tray-chip ${searchMode === m ? 'tray-chip--active' : ''}`}
                    onClick={() => setSearchMode(m)}
                  >
                    {m === 'all' ? 'All' : m === 'title' ? 'Title' : 'Author'}
                  </button>
                ))}
              </div>

              {catalogStatus === 'offline' ? (
                <div className="club-card">
                  <p className="club-card__book">
                    Catalog search isn’t reachable offline. You can still search your library or add “{trimmed}” above.
                  </p>
                </div>
              ) : catalogStatus === 'done' && catalogResults.length === 0 ? (
                <div className="club-card">
                  <p className="club-card__book">
                    No catalog matches for “{trimmed}”. Tap above to add it manually.
                  </p>
                </div>
              ) : (
                <div className="tbr-list">
                  {catalogResults.map((item) => {
                    const existing =
                      existingLibraryByKey.get(item.key) ??
                      existingLibraryByKey.get(normalizeBookKey(item.title, item.author));

                    return (
                      <div key={item.key} className="search-catalog-row">
                        <button
                          type="button"
                          className="search-catalog-row__main"
                          onClick={() => onOpenCatalogInfo(item)}
                        >
                          <BookCoverThumb
                            title={item.title}
                            coverTone="slate"
                            coverSrc={item.thumbUrl}
                            size="sm"
                          />
                          <span className="tbr-item__info">
                            <span className="tbr-item__title" style={{ display: 'block' }}>
                              {item.title}
                            </span>
                            <span className="tbr-item__meta tabular-nums" style={{ display: 'block', margin: 0 }}>
                              {item.author}
                              {item.firstPublishYear ? ` · ${item.firstPublishYear}` : ''}
                              {item.pageCount ? ` · ${item.pageCount} pp` : ''}
                            </span>
                          </span>
                        </button>

                        {existing ? (
                          <button
                            type="button"
                            className="search-catalog-row__inlib"
                            onClick={() => onOpenBook(existing)}
                            aria-label={`Open ${item.title} in your library`}
                            title="In your library"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M20 6L9 17l-5-5" />
                            </svg>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="search-catalog-row__quickadd"
                            onClick={() => onQuickAddCatalogBook(item)}
                            aria-label={`Quick-add ${item.title} to Up Next`}
                            title="Quick-add to Up Next"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                              <path d="M12 5v14M5 12h14" />
                            </svg>
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {hasMoreCatalog && (
                    <button
                      type="button"
                      className="load-more-btn"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                    >
                      {loadingMore ? 'Loading more…' : 'Show more results'}
                    </button>
                  )}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
