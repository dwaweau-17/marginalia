import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Book, MarginPin } from '../../types/marginalia';
import {
  computePacing,
  formatDuration,
  formatShortDate,
  isAudioBook,
} from '../../utils/pacing';

interface BooksRoomProps {
  ownerName: string;
  allBooks: Book[];
  upNextBooks: Book[];
  finishedBooks: Book[];
  pins: MarginPin[];
  onStartOrResume: (bookId: string) => void;
  onUpdateOwnerName: (name: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onResetDemo: () => void;
}

type BooksTab = 'notes' | 'up-next' | 'finished';

export function BooksRoom({
  ownerName,
  allBooks,
  upNextBooks,
  finishedBooks,
  pins,
  onStartOrResume,
  onUpdateOwnerName,
  onExportBackup,
  onImportBackup,
  onResetDemo,
}: BooksRoomProps) {
  const [tab, setTab] = useState<BooksTab>('notes');
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(ownerName);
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

  const bookMap = useMemo(() => {
    const map = new Map<string, Book>();
    for (const b of allBooks) map.set(b.id, b);
    return map;
  }, [allBooks]);

  const sortedPins = useMemo(
    () =>
      [...pins].sort(
        (a, b) => new Date(b.pinnedAt).getTime() - new Date(a.pinnedAt).getTime()
      ),
    [pins]
  );

  const sortedFinished = useMemo(
    () =>
      [...finishedBooks].sort(
        (a, b) =>
          new Date(b.finishedAt ?? b.startedAt).getTime() -
          new Date(a.finishedAt ?? a.startedAt).getTime()
      ),
    [finishedBooks]
  );

  const handleSaveName = (e: FormEvent) => {
    e.preventDefault();
    if (draftName.trim()) {
      onUpdateOwnerName(draftName.trim());
    }
    setIsEditingName(false);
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
            <span className="profile-card__stat-val">{pins.length}</span>
            <span className="profile-card__stat-lbl">Notes</span>
          </div>
          <div>
            <span className="profile-card__stat-val">{upNextBooks.length}</span>
            <span className="profile-card__stat-lbl">Up Next</span>
          </div>
          <div>
            <span className="profile-card__stat-val">{finishedBooks.length}</span>
            <span className="profile-card__stat-lbl">Finished</span>
          </div>
        </div>
      </section>

      <div className="books-segmented" role="tablist" aria-label="Books sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'notes'}
          className="books-segmented__tab tabular-nums"
          onClick={() => setTab('notes')}
        >
          Notes ({pins.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'up-next'}
          className="books-segmented__tab tabular-nums"
          onClick={() => setTab('up-next')}
        >
          Up Next ({upNextBooks.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'finished'}
          className="books-segmented__tab tabular-nums"
          onClick={() => setTab('finished')}
        >
          Finished ({finishedBooks.length})
        </button>
      </div>

      {tab === 'notes' && (
        <section className="ledger-list" aria-label="Saved notes and quotes">
          {sortedPins.length === 0 ? (
            <div className="club-card">
              <p className="club-card__book">
                No notes yet. Use “Pin note” while reading to save a quote or thought.
              </p>
            </div>
          ) : (
            sortedPins.map((pin) => {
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
            })
          )}
        </section>
      )}

      {tab === 'up-next' && (
        <section className="tbr-list" aria-label="Books to read next">
          {upNextBooks.length === 0 ? (
            <div className="club-card">
              <p className="club-card__book">Your Up Next list is empty.</p>
            </div>
          ) : (
            upNextBooks.map((book) => {
              const isPaused = book.status === 'paused';
              const audio = isAudioBook(book);
              const { percent } = computePacing(book);
              const progressMeta = isPaused
                ? audio
                  ? `${formatDuration(book.currentPage)} of ${formatDuration(book.totalPages)}`
                  : `Page ${book.currentPage} of ${book.totalPages}`
                : audio
                  ? formatDuration(book.totalPages)
                  : `${book.totalPages} pp`;

              return (
                <article key={book.id} className="tbr-item">
                  <div className="tbr-item__info">
                    <h3 className="tbr-item__title">{book.title}</h3>
                    <p className="tbr-item__meta tabular-nums">
                      {book.author} · {progressMeta}
                    </p>
                    <div className="tbr-item__badges">
                      {isPaused && (
                        <span className="copy-badge copy-badge--paused tabular-nums">
                          Paused · {percent}%
                        </span>
                      )}
                      <span className="copy-badge">
                        {audio && book.provenance === 'Library Loan'
                          ? 'Library · Audio'
                          : book.provenance}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="tbr-item__btn"
                    onClick={() => onStartOrResume(book.id)}
                  >
                    {isPaused ? 'Resume' : 'Start'}
                  </button>
                </article>
              );
            })
          )}
        </section>
      )}

      {tab === 'finished' && (
        <section className="ledger-list" aria-label="Finished books">
          {sortedFinished.length === 0 ? (
            <div className="club-card">
              <p className="club-card__book">No finished books yet.</p>
            </div>
          ) : (
            sortedFinished.map((book) => {
              const audio = isAudioBook(book);
              return (
                <article key={book.id} className="ledger-entry">
                  <div className="ledger-entry__top">
                    <span className="copy-badge">
                      {audio && book.provenance === 'Library Loan'
                        ? 'Library · Audio'
                        : book.provenance}
                    </span>
                    <span className="ledger-entry__date tabular-nums">
                      {formatShortDate(book.finishedAt ?? book.startedAt)}
                    </span>
                  </div>
                  <h3 className="ledger-entry__title">{book.title}</h3>
                  <p className="ledger-entry__meta tabular-nums">
                    {book.author} ·{' '}
                    {audio ? formatDuration(book.totalPages) : `${book.totalPages} pp`}
                  </p>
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

      <div className="books-footer">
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
        <span className="books-footer__sep" aria-hidden="true">·</span>
        <button
          type="button"
          className="books-reset-btn"
          onClick={onResetDemo}
        >
          Reset sample data
        </button>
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
