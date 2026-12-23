import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Book, MarginPin, UserShelf } from '../../types/marginalia';
import {
  computePacing,
  formatDuration,
  formatShortDate,
  formatTotalLength,
  getBookFormat,
} from '../../utils/pacing';
import { BookCoverThumb, resolveBookCoverSrc } from '../common/BookCoverThumb';

interface BooksRoomProps {
  ownerName: string;
  readingCount: number;
  allBooks: Book[];
  upNextBooks: Book[];
  finishedBooks: Book[];
  dnfBooks: Book[];
  pins: MarginPin[];
  shelves: UserShelf[];
  onOpenBookFolio: (bookId: string) => void;
  onOpenAllNotes: () => void;
  onStartOrResume: (bookId: string) => void;
  onAddShelf: (name: string) => void;
  onDeleteShelf: (shelfId: string) => void;
  onUpdateOwnerName: (name: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onLoadRichSample: () => void;
  onResetDemo: () => void;
}

type ShelfTabId = 'up-next' | 'finished' | 'dnf' | string;

export function BooksRoom({
  ownerName,
  readingCount,
  allBooks,
  upNextBooks,
  finishedBooks,
  dnfBooks,
  pins,
  shelves,
  onOpenBookFolio,
  onOpenAllNotes,
  onStartOrResume,
  onAddShelf,
  onDeleteShelf,
  onUpdateOwnerName,
  onExportBackup,
  onImportBackup,
  onLoadRichSample,
  onResetDemo,
}: BooksRoomProps) {
  const [activeShelf, setActiveShelf] = useState<ShelfTabId>('up-next');
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(ownerName);
  const [isAddingShelf, setIsAddingShelf] = useState(false);
  const [newShelfName, setNewShelfName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackup(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const pinCountByBook = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of pins) {
      map.set(p.bookId, (map.get(p.bookId) ?? 0) + 1);
    }
    return map;
  }, [pins]);

  const booksWithNotesCount = pinCountByBook.size;

  const sortedFinished = useMemo(
    () =>
      [...finishedBooks].sort(
        (a, b) =>
          new Date(b.finishedAt ?? b.startedAt).getTime() -
          new Date(a.finishedAt ?? a.startedAt).getTime()
      ),
    [finishedBooks]
  );

  const sortedDnf = useMemo(
    () =>
      [...dnfBooks].sort(
        (a, b) =>
          new Date(b.dnfAt ?? b.startedAt).getTime() -
          new Date(a.dnfAt ?? a.startedAt).getTime()
      ),
    [dnfBooks]
  );

  const activeCustomShelf = shelves.find((s) => s.id === activeShelf);
  const resolvedShelf: ShelfTabId =
    activeShelf === 'up-next' ||
    activeShelf === 'finished' ||
    activeShelf === 'dnf' ||
    activeCustomShelf
      ? activeShelf
      : 'up-next';

  const customShelfBooks = useMemo(() => {
    if (!activeCustomShelf) return [];
    return allBooks.filter((b) => b.shelfIds?.includes(activeCustomShelf.id));
  }, [allBooks, activeCustomShelf]);

  const handleSaveName = (e: FormEvent) => {
    e.preventDefault();
    if (draftName.trim()) {
      onUpdateOwnerName(draftName.trim());
    }
    setIsEditingName(false);
  };

  const handleCreateShelf = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newShelfName.trim();
    if (cleaned) {
      onAddShelf(cleaned);
    }
    setNewShelfName('');
    setIsAddingShelf(false);
  };

  const formatBookMeta = (book: Book, showProgress = false) => {
    const fmt = getBookFormat(book);
    if (!showProgress) {
      return `${book.author} · ${formatTotalLength(book)}`;
    }
    if (fmt === 'audio') {
      return `${book.author} · ${formatDuration(book.currentPage)} of ${formatDuration(book.totalPages)}`;
    }
    if (fmt === 'percent') {
      return `${book.author} · ${book.currentPage}%`;
    }
    return `${book.author} · Page ${book.currentPage} of ${book.totalPages}`;
  };

  return (
    <div className="room-stack">
      <section className="profile-card" aria-label="Reading summary">
        {isEditingName ? (
          <form className="profile-card__edit-form" onSubmit={handleSaveName}>
            <input
              type="text"
              className="profile-card__input"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              aria-label="Your name"
              autoFocus
            />
            <button type="submit" className="profile-card__save-btn">
              Save
            </button>
          </form>
        ) : (
          <div className="profile-card__signature-row">
            <p className="profile-card__signature">{ownerName}</p>
            <button
              type="button"
              className="profile-card__edit-btn"
              onClick={() => {
                setDraftName(ownerName);
                setIsEditingName(true);
              }}
              aria-label="Edit name"
              title="Edit name"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </button>
          </div>
        )}

        <div className="profile-card__stats tabular-nums">
          <div>
            <span className="profile-card__stat-val">{readingCount}</span>
            <span className="profile-card__stat-lbl">Reading</span>
          </div>
          <div>
            <span className="profile-card__stat-val">{finishedBooks.length}</span>
            <span className="profile-card__stat-lbl">Finished</span>
          </div>
          <div>
            <span className="profile-card__stat-val">{pins.length}</span>
            <span className="profile-card__stat-lbl">Notes</span>
          </div>
        </div>
      </section>

      {/* Dedicated Notes & Quotes entry — intentionally distinct from book shelves */}
      <button
        type="button"
        className={`notes-hub-card ${pins.length === 0 ? 'notes-hub-card--quiet' : ''}`}
        onClick={onOpenAllNotes}
        data-testid="books-all-notes-btn"
      >
        <span className="notes-hub-card__left">
          <span className="notes-hub-card__icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3h12v18l-6-4-6 4V3Z" />
            </svg>
          </span>
          <span className="notes-hub-card__text">
            <span className="notes-hub-card__title">Notes & quotes</span>
            <span className="notes-hub-card__meta tabular-nums">
              {pins.length === 0
                ? 'None yet · pin a thought while reading'
                : `${pins.length} saved across ${booksWithNotesCount} ${
                    booksWithNotesCount === 1 ? 'book' : 'books'
                  }`}
            </span>
          </span>
        </span>
        <span className="club-bridge-btn__right">
          <span>Browse</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </span>
      </button>

      {/* Extensible Shelf Strip (strictly book shelves: Up Next, Finished, DNF, custom) */}
      <div className="shelf-strip-wrap">
        <div className="shelf-strip" role="tablist" aria-label="Book shelves">
          <button
            type="button"
            role="tab"
            aria-selected={resolvedShelf === 'up-next'}
            className="shelf-pill tabular-nums"
            onClick={() => setActiveShelf('up-next')}
          >
            Up Next ({upNextBooks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={resolvedShelf === 'finished'}
            className="shelf-pill tabular-nums"
            onClick={() => setActiveShelf('finished')}
          >
            Finished ({finishedBooks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={resolvedShelf === 'dnf'}
            className="shelf-pill tabular-nums"
            onClick={() => setActiveShelf('dnf')}
          >
            DNF ({dnfBooks.length})
          </button>
          {shelves.map((shelf) => {
            const count = allBooks.filter((b) => b.shelfIds?.includes(shelf.id)).length;
            return (
              <button
                key={shelf.id}
                type="button"
                role="tab"
                aria-selected={resolvedShelf === shelf.id}
                className="shelf-pill tabular-nums"
                onClick={() => setActiveShelf(shelf.id)}
              >
                {shelf.name} ({count})
              </button>
            );
          })}
          <button
            type="button"
            className="shelf-pill shelf-pill--add"
            onClick={() => setIsAddingShelf((v) => !v)}
            aria-expanded={isAddingShelf}
          >
            + Tag
          </button>
        </div>

        {isAddingShelf && (
          <form className="shelf-add-form" onSubmit={handleCreateShelf}>
            <input
              type="text"
              className="field-input"
              style={{ height: '38px', fontSize: '0.86rem' }}
              value={newShelfName}
              onChange={(e) => setNewShelfName(e.target.value)}
              placeholder="Tag name (e.g. Fantasy, Favorites)"
              aria-label="New tag name"
              autoFocus
            />
            <button type="submit" className="profile-card__save-btn" style={{ height: '38px', padding: '0 14px' }}>
              Add
            </button>
          </form>
        )}
      </div>

      {resolvedShelf === 'up-next' && (
        <section className="tbr-list" aria-label="Books to read next">
          {upNextBooks.length === 0 ? (
            <div className="club-card">
              <p className="club-card__book">Your Up Next shelf is empty.</p>
            </div>
          ) : (
            upNextBooks.map((book) => {
              const isPaused = book.status === 'paused';
              const audio = getBookFormat(book) === 'audio';
              const { percent } = computePacing(book);
              const noteCount = pinCountByBook.get(book.id) ?? 0;

              return (
                <article
                  key={book.id}
                  className="tbr-item tbr-item--clickable"
                  onClick={() => onOpenBookFolio(book.id)}
                >
                  <BookCoverThumb
                    title={book.title}
                    coverTone={book.coverTone}
                    coverSrc={resolveBookCoverSrc(book)}
                    size="sm"
                  />
                  <div className="tbr-item__info">
                    <h3 className="tbr-item__title">{book.title}</h3>
                    <p className="tbr-item__meta tabular-nums">
                      {formatBookMeta(book, isPaused)}
                    </p>
                    <div className="tbr-item__badges">
                      {isPaused && (
                        <span className="copy-badge copy-badge--paused tabular-nums">
                          Paused · {percent}%
                        </span>
                      )}
                      {book.provenance && (
                        <span className="copy-badge">
                          {audio && book.provenance === 'Library Loan'
                            ? 'Library · Audio'
                            : book.provenance}
                        </span>
                      )}
                      {noteCount > 0 && (
                        <span className="copy-badge tabular-nums">
                          {noteCount} {noteCount === 1 ? 'note' : 'notes'}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="tbr-item__btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartOrResume(book.id);
                    }}
                  >
                    {isPaused ? 'Resume' : 'Start'}
                  </button>
                </article>
              );
            })
          )}
        </section>
      )}

      {resolvedShelf === 'finished' && (
        <section className="ledger-list" aria-label="Finished books">
          {sortedFinished.length === 0 ? (
            <div className="club-card">
              <p className="club-card__book">No finished books yet.</p>
            </div>
          ) : (
            sortedFinished.map((book) => {
              const audio = getBookFormat(book) === 'audio';
              const noteCount = pinCountByBook.get(book.id) ?? 0;
              return (
                <article
                  key={book.id}
                  className="ledger-entry ledger-entry--clickable"
                  onClick={() => onOpenBookFolio(book.id)}
                >
                  <div className="ledger-entry__book-row">
                    <BookCoverThumb
                      title={book.title}
                      coverTone={book.coverTone}
                      coverSrc={resolveBookCoverSrc(book)}
                      size="sm"
                    />
                    <div className="tbr-item__info">
                      <div className="ledger-entry__top">
                        <div className="tbr-item__badges">
                          {book.provenance && (
                            <span className="copy-badge">
                              {audio && book.provenance === 'Library Loan'
                                ? 'Library · Audio'
                                : book.provenance}
                            </span>
                          )}
                          {(book.readHistory?.length ?? 0) > 0 && (
                            <span className="copy-badge copy-badge--accent tabular-nums">
                              Read {(book.readHistory?.length ?? 0) + 1}×
                            </span>
                          )}
                        </div>
                        <span className="ledger-entry__date tabular-nums">
                          {formatShortDate(book.finishedAt ?? book.startedAt)}
                        </span>
                      </div>
                      <h3 className="ledger-entry__title" style={{ marginTop: '4px' }}>
                        {book.title}
                      </h3>
                      <p className="ledger-entry__meta tabular-nums">
                        {book.author} · {formatTotalLength(book)}
                        {noteCount > 0
                          ? ` · ${noteCount} ${noteCount === 1 ? 'note' : 'notes'}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  {book.finalImpression && (
                    <p className="ledger-entry__impression">
                      “{book.finalImpression}”
                    </p>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {resolvedShelf === 'dnf' && (
        <section className="tbr-list" aria-label="Did not finish books">
          {sortedDnf.length === 0 ? (
            <div className="club-card">
              <p className="club-card__book">
                No books here. You can move any book to Did Not Finish from Edit book without losing your notes.
              </p>
            </div>
          ) : (
            sortedDnf.map((book) => {
              const { percent } = computePacing(book);
              const noteCount = pinCountByBook.get(book.id) ?? 0;
              return (
                <article
                  key={book.id}
                  className="tbr-item tbr-item--clickable"
                  onClick={() => onOpenBookFolio(book.id)}
                >
                  <BookCoverThumb
                    title={book.title}
                    coverTone={book.coverTone}
                    coverSrc={resolveBookCoverSrc(book)}
                    size="sm"
                  />
                  <div className="tbr-item__info">
                    <h3 className="tbr-item__title">{book.title}</h3>
                    <p className="tbr-item__meta tabular-nums">
                      Stopped at {percent}% · {book.author}
                    </p>
                    {book.finalImpression && (
                      <p className="ledger-entry__impression" style={{ margin: '2px 0 4px' }}>
                        “{book.finalImpression}”
                      </p>
                    )}
                    {noteCount > 0 && (
                      <div className="tbr-item__badges">
                        <span className="copy-badge tabular-nums">
                          {noteCount} {noteCount === 1 ? 'note' : 'notes'}
                        </span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="tbr-item__btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartOrResume(book.id);
                    }}
                  >
                    Resume
                  </button>
                </article>
              );
            })
          )}
        </section>
      )}

      {activeCustomShelf && (
        <section className="tbr-list" aria-label={`${activeCustomShelf.name} tag`}>
          <div className="section-heading" style={{ marginBottom: 0 }}>
            <span className="field-hint">
              Tag books as “{activeCustomShelf.name}” from any book’s detail sheet.
            </span>
            <button
              type="button"
              className="pin-card-action pin-card-action--danger"
              onClick={() => {
                onDeleteShelf(activeCustomShelf.id);
                setActiveShelf('up-next');
              }}
            >
              Remove tag
            </button>
          </div>
          {customShelfBooks.length === 0 ? (
            <div className="club-card">
              <p className="club-card__book">No books tagged “{activeCustomShelf.name}” yet.</p>
            </div>
          ) : (
            customShelfBooks.map((book) => {
              const noteCount = pinCountByBook.get(book.id) ?? 0;
              return (
                <article
                  key={book.id}
                  className="tbr-item tbr-item--clickable"
                  onClick={() => onOpenBookFolio(book.id)}
                >
                  <BookCoverThumb
                    title={book.title}
                    coverTone={book.coverTone}
                    coverSrc={resolveBookCoverSrc(book)}
                    size="sm"
                  />
                  <div className="tbr-item__info">
                    <h3 className="tbr-item__title">{book.title}</h3>
                    <p className="tbr-item__meta tabular-nums">
                      {book.author} · {formatTotalLength(book)}
                      {noteCount > 0
                        ? ` · ${noteCount} ${noteCount === 1 ? 'note' : 'notes'}`
                        : ''}
                    </p>
                  </div>
                  <span className="search-result-btn__status">Open ›</span>
                </article>
              );
            })
          )}
        </section>
      )}

      <div className="books-footer">
        <div className="books-footer__row">
          <button
            type="button"
            className="books-reset-btn"
            onClick={onExportBackup}
          >
            Export backup
          </button>
          <span className="books-footer__sep" aria-hidden="true">·</span>
          <button
            type="button"
            className="books-reset-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            Import backup
          </button>
        </div>
        <div className="books-footer__row">
          <button
            type="button"
            className="books-reset-btn"
            onClick={onLoadRichSample}
          >
            Load heavy sample
          </button>
          <span className="books-footer__sep" aria-hidden="true">·</span>
          <button
            type="button"
            className="books-reset-btn"
            onClick={onResetDemo}
          >
            Reset sample data
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
          aria-label="Import backup JSON"
        />
      </div>
    </div>
  );
}
