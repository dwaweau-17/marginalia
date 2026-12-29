import { useEffect, useMemo, useState } from 'react';
import type {
  Book,
  Club,
  ClubNote,
  MarginPin,
  ReadingSession,
  StackCopy,
  StackLoan,
  UserShelf,
} from '../../types/marginalia';
import { fetchBookMetadata, type BookMetadata } from '../../utils/catalog';
import {
  computePacing,
  formatPosition,
  formatReadingDate,
  formatShortDate,
  formatTotalLength,
  getBookFormat,
  getRemainingDays,
  isNoteUnlocked,
} from '../../utils/pacing';
import { BookCoverThumb, resolveBookCoverSrc } from '../common/BookCoverThumb';
import { NoteProgressTrack } from '../common/NoteProgressTrack';
import { BaseTray } from './BaseTray';

interface BookFolioTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  pins: MarginPin[];
  sessions: ReadingSession[];
  shelves: UserShelf[];
  club?: Club;
  clubNotes: ClubNote[];
  activeLoan?: StackLoan;
  loanedCopy?: StackCopy;
  availableCopies: StackCopy[];
  seenUnlockedNoteIds: string[];
  appreciatedReaders: Record<string, { lastBookTitle: string; savedAt: string }>;
  onClose: () => void;
  onOpenMargins: (bookId: string) => void;
  onEditBook: (bookId: string) => void;
  onManageShelves: (bookId: string) => void;
  onStartOrResume: (bookId: string) => void;
  onStartReread: (bookId: string) => void;
  onOpenInReading: (bookId: string) => void;
  onUpdateFinalImpression: (bookId: string, text: string) => void;
  onCheckoutStackCopy: (copy: StackCopy) => void;
  onRenewStackLoan: (copyId: string) => void;
  onRequestReturnStackCopy: (copy: StackCopy) => void;
}

export function BookFolioTray({
  isOpen,
  book,
  pins,
  sessions,
  shelves,
  club,
  clubNotes,
  activeLoan,
  loanedCopy,
  availableCopies,
  seenUnlockedNoteIds,
  appreciatedReaders,
  onClose,
  onOpenMargins,
  onEditBook,
  onManageShelves,
  onStartOrResume,
  onStartReread,
  onOpenInReading,
  onUpdateFinalImpression,
  onCheckoutStackCopy,
  onRenewStackLoan,
  onRequestReturnStackCopy,
}: BookFolioTrayProps) {
  const [copyIndex, setCopyIndex] = useState(0);
  const [editingClosing, setEditingClosing] = useState(false);
  const [closingDraft, setClosingDraft] = useState('');
  const [metadata, setMetadata] = useState<BookMetadata | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [metaOffline, setMetaOffline] = useState(false);
  const [expandAbout, setExpandAbout] = useState(false);

  useEffect(() => {
    if (!isOpen || !book) return;
    setCopyIndex(0);
    setEditingClosing(false);
    setClosingDraft(book.finalImpression ?? '');
    setMetadata(null);
    setMetaOffline(false);
    setExpandAbout(false);

    const controller = new AbortController();
    setLoadingMeta(true);
    fetchBookMetadata(
      {
        workKey: book.workKey,
        title: book.title,
        author: book.author,
      },
      controller.signal
    )
      .then((res) => {
        if (!controller.signal.aborted) {
          setMetadata(res);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setMetaOffline(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingMeta(false);
        }
      });

    return () => controller.abort();
  }, [isOpen, book?.id, book?.workKey, book?.title, book?.author, book?.finalImpression]);

  const ownPinCount = useMemo(
    () => (book ? pins.filter((p) => p.bookId === book.id).length : 0),
    [book, pins]
  );

  const bookSessions = useMemo(() => {
    if (!book) return [];
    return sessions.filter((s) => s.bookId === book.id).slice(0, 5);
  }, [book, sessions]);

  if (!book) return null;

  const format = getBookFormat(book);
  const { percent } = computePacing(book);
  const seenSet = new Set(seenUnlockedNoteIds);

  const statusText =
    book.status === 'reading'
      ? `Reading · ${percent}%`
      : book.status === 'paused'
        ? `Paused · ${percent}%`
        : book.status === 'finished'
          ? 'Finished'
          : book.status === 'dnf'
            ? `DNF · ${percent}%`
            : 'Up Next';

  const assignedShelves = shelves.filter((s) => book.shelfIds?.includes(s.id));

  const orderedAvailableCopies = [...availableCopies].sort((a, b) => {
    const aFav = appreciatedReaders[a.readerId] ? 1 : 0;
    const bFav = appreciatedReaders[b.readerId] ? 1 : 0;
    return bFav - aFav;
  });
  const surfacedCopy =
    orderedAvailableCopies.length > 0
      ? orderedAvailableCopies[copyIndex % orderedAvailableCopies.length]
      : undefined;
  const surfacedAffinity = surfacedCopy
    ? appreciatedReaders[surfacedCopy.readerId]
    : undefined;

  const matchingClubNotes = club
    ? clubNotes.filter(
        (n) =>
          (n.clubId ? n.clubId === club.id : n.bookId === club.bookId) &&
          n.bookId === book.id
      )
    : [];

  const unlockedCopyCount = loanedCopy
    ? loanedCopy.notes.filter((n) => isNoteUnlocked(n.percent, percent)).length
    : 0;
  const unlockedClubCount = matchingClubNotes.filter((n) =>
    isNoteUnlocked(n.percent, percent)
  ).length;
  const totalVisibleNotes = ownPinCount + unlockedCopyCount + unlockedClubCount;

  const unreadSharedCount = [
    ...(loanedCopy?.notes ?? []),
    ...matchingClubNotes,
  ].filter(
    (n) => isNoteUnlocked(n.percent, percent) && !seenSet.has(n.id)
  ).length;

  const loanDaysLeft = activeLoan ? getRemainingDays(activeLoan.dueAt) : null;

  const primaryActionLabel =
    book.status === 'reading'
      ? 'Open in Reading'
      : book.status === 'paused' || book.status === 'dnf'
        ? 'Resume reading'
        : 'Start reading';

  const completedReadCount =
    (book.readHistory?.length ?? 0) + (book.status === 'finished' ? 1 : 0);

  const dateLine = (() => {
    if (book.status === 'finished') {
      const started = formatReadingDate(book.startedAt);
      const finished = book.finishedAt ? formatReadingDate(book.finishedAt) : null;
      const prefix = completedReadCount > 1 ? `Read ${completedReadCount}× · ` : '';
      if (finished && finished !== started) return `${prefix}${started} – ${finished}`;
      return finished ? `${prefix}Finished ${finished}` : `${prefix}Started ${started}`;
    }
    if (book.status === 'reading') {
      const prefix = book.readHistory?.length ? `Re-read #${book.readHistory.length + 1} · ` : '';
      return `${prefix}Started ${formatReadingDate(book.startedAt)}`;
    }
    if (book.status === 'paused') {
      return book.pausedAt
        ? `Started ${formatReadingDate(book.startedAt)} · Paused ${formatReadingDate(book.pausedAt)}`
        : `Started ${formatReadingDate(book.startedAt)}`;
    }
    if (book.status === 'dnf') {
      return book.dnfAt
        ? `Set aside ${formatReadingDate(book.dnfAt)}`
        : `Started ${formatReadingDate(book.startedAt)}`;
    }
    return null;
  })();

  return (
    <BaseTray
      isOpen={isOpen}
      title={book.title}
      subtitle={`${book.author} · ${formatTotalLength(book)}`}
      onClose={onClose}
    >
      <div className="folio-stack">
        {/* Clean Book Header */}
        <div className="folio-hero">
          <BookCoverThumb
            title={book.title}
            coverTone={book.coverTone}
            coverSrc={resolveBookCoverSrc(book)}
            size="lg"
          />

          <div className="folio-hero__info">
            <div className="tbr-item__badges">
              <button
                type="button"
                className="copy-badge copy-badge--accent copy-badge--btn tabular-nums"
                onClick={() => onManageShelves(book.id)}
                title="Change reading status or tags"
              >
                <span>{statusText}</span>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              {book.provenance && (
                <span className="copy-badge">{book.provenance}</span>
              )}
            </div>
            <p className="folio-hero__detail tabular-nums">
              {book.status === 'tbr'
                ? formatTotalLength(book)
                : format === 'percent'
                  ? `${percent}% complete`
                  : `${formatPosition(book, book.currentPage)} of ${formatTotalLength(book)}`}
            </p>
            {dateLine && (
              <p className="folio-hero__dates tabular-nums">{dateLine}</p>
            )}
          </div>

          <button
            type="button"
            className="tray-icon-btn"
            onClick={() => onEditBook(book.id)}
            aria-label={`Edit ${book.title}`}
            title="Edit book"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
        </div>

        {/* Primary Action Row: Open/Start + Margins Timeline */}
        <div className="folio-action-bar">
          {book.status === 'finished' ? (
            <button
              type="button"
              className="folio-action-btn folio-action-btn--primary"
              onClick={() => onStartReread(book.id)}
            >
              Start a re-read
            </button>
          ) : (
            <button
              type="button"
              className="folio-action-btn folio-action-btn--primary"
              onClick={() =>
                book.status === 'reading'
                  ? onOpenInReading(book.id)
                  : onStartOrResume(book.id)
              }
            >
              {primaryActionLabel}
            </button>
          )}
          <button
            type="button"
            className="folio-action-btn tabular-nums"
            onClick={() => onOpenMargins(book.id)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3h12v18l-6-4-6 4V3Z" />
            </svg>
            <span>
              Margins{totalVisibleNotes > 0 ? ` (${totalVisibleNotes})` : ''}
            </span>
            {unreadSharedCount > 0 && (
              <span className="progress-new-pill" style={{ padding: '1px 6px' }}>
                {unreadSharedCount}
              </span>
            )}
          </button>
        </div>

        {/* Single-home Status & Tags bar */}
        <button
          type="button"
          className="disclosure-bar"
          onClick={() => onManageShelves(book.id)}
        >
          <span>
            Status &amp; tags:{' '}
            {assignedShelves.length > 0 ? (
              <strong>{assignedShelves.map((s) => s.name).join(', ')}</strong>
            ) : (
              <span className="field-hint">Change status or add tags</span>
            )}
          </span>
          <span className="club-bridge-btn__right" style={{ fontSize: '0.74rem' }}>
            Edit ›
          </span>
        </button>

        {/* Active Borrowed Copy Summary OR Stacks Offer */}
        {loanedCopy && activeLoan ? (
          <div className="stack-offer-card">
            <div className="stack-offer-card__top">
              <div>
                <span className="stack-offer-bar__title">
                  Borrowed copy · {loanedCopy.readerLabel}
                </span>
                <span className="stack-offer-bar__sub tabular-nums">
                  {unlockedCopyCount} of {loanedCopy.notes.length} unlocked
                  {loanDaysLeft !== null &&
                    ` · ${loanDaysLeft <= 0 ? 'due today' : `${loanDaysLeft}d left`}`}
                </span>
              </div>
              <div className="loan-header-actions">
                <button
                  type="button"
                  className="pin-card-action"
                  onClick={() => onRenewStackLoan(loanedCopy.id)}
                >
                  +14d
                </button>
                <button
                  type="button"
                  className="club-open-book-btn"
                  onClick={() => onRequestReturnStackCopy(loanedCopy)}
                >
                  Return
                </button>
              </div>
            </div>
            <p className="stack-copy__note" style={{ margin: 0 }}>
              {loanedCopy.copyNote}
            </p>
          </div>
        ) : (
          surfacedCopy && (
            <div className="stack-offer-card">
              <div className="stack-offer-card__top">
                <div>
                  <span className="stack-offer-bar__title">
                    {orderedAvailableCopies.length > 1
                      ? `${orderedAvailableCopies.length} annotated copies in The Stacks`
                      : 'Annotated copy in The Stacks'}
                  </span>
                  <span className="stack-offer-bar__sub">
                    Marked by {surfacedCopy.readerLabel} · {surfacedCopy.notes.length} notes
                  </span>
                </div>
                <div className="stack-offer-card__controls">
                  {orderedAvailableCopies.length > 1 && (
                    <button
                      type="button"
                      className="stack-shuffle-btn"
                      onClick={() => setCopyIndex((i) => i + 1)}
                      aria-label="Try another copy"
                      title="Try another copy"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                        <path d="M21 3v6h-6" />
                      </svg>
                    </button>
                  )}
                  <button
                    type="button"
                    className="tbr-item__btn"
                    onClick={() => onCheckoutStackCopy(surfacedCopy)}
                  >
                    Borrow
                  </button>
                </div>
              </div>
              <p className="stack-copy__note" style={{ margin: 0 }}>
                {surfacedCopy.copyNote}
              </p>
              <NoteProgressTrack
                compact
                percent={null}
                markers={surfacedCopy.notes.map((n) => ({
                  id: n.id,
                  percent: n.percent,
                  kind: n.kind,
                }))}
              />
              <div className="tbr-item__badges">
                {surfacedAffinity && (
                  <span className="copy-badge copy-badge--accent">
                    Reader you enjoyed on {surfacedAffinity.lastBookTitle}
                  </span>
                )}
                {surfacedCopy.moodTags.map((tag) => (
                  <span key={tag} className="copy-badge">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )
        )}

        {/* Closing thought on Finished / DNF books */}
        {(book.status === 'finished' || book.status === 'dnf') && (
          <div className="folio-closing">
            <div className="field-label-row">
              <span className="field-label">
                {book.status === 'dnf' ? 'Note on stopping' : 'Closing thought'}
              </span>
              {!editingClosing && (
                <button
                  type="button"
                  className="due-slip__edit-btn"
                  onClick={() => {
                    setClosingDraft(book.finalImpression ?? '');
                    setEditingClosing(true);
                  }}
                >
                  {book.finalImpression ? 'Edit' : 'Add'}
                </button>
              )}
            </div>
            {editingClosing ? (
              <form
                className="field-group"
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateFinalImpression(book.id, closingDraft);
                  setEditingClosing(false);
                }}
              >
                <textarea
                  className="field-textarea field-textarea--script field-textarea--compact"
                  value={closingDraft}
                  onChange={(e) => setClosingDraft(e.target.value)}
                  placeholder="A thought to keep with this book…"
                  autoFocus
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" className="tray-submit-btn" style={{ height: '38px' }}>
                    Save
                  </button>
                  <button
                    type="button"
                    className="tray-outline-btn"
                    onClick={() => setEditingClosing(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : book.finalImpression ? (
              <p className="ledger-entry__impression">“{book.finalImpression}”</p>
            ) : (
              <p className="field-hint">No closing note yet.</p>
            )}
          </div>
        )}

        {/* About the Book (cleanly native to the Folio, zero tabs) */}
        <div className="folio-sessions">
          <span className="field-label">About</span>
          {(metadata?.firstPublishYear ||
            book.isbn ||
            metadata?.isbn ||
            (metadata && metadata.subjects.length > 0)) && (
            <div className="tbr-item__badges" style={{ marginBottom: '4px' }}>
              {metadata?.firstPublishYear && (
                <span className="copy-badge tabular-nums">
                  {metadata.firstPublishYear}
                </span>
              )}
              {(book.isbn ?? metadata?.isbn) && (
                <span className="copy-badge tabular-nums">
                  ISBN {book.isbn ?? metadata?.isbn}
                </span>
              )}
              {metadata?.subjects.map((subj) => (
                <span key={subj} className="copy-badge">
                  {subj}
                </span>
              ))}
            </div>
          )}
          {loadingMeta ? (
            <p className="field-hint" style={{ margin: 0 }}>Loading book details…</p>
          ) : metaOffline ? (
            <p className="field-hint" style={{ margin: 0 }}>
              Book synopsis isn’t available offline yet.
            </p>
          ) : metadata?.description ? (
            <div className="field-group" style={{ gap: '4px' }}>
              <p
                className={`catalog-info-desc ${
                  !expandAbout && metadata.description.length > 260
                    ? 'catalog-info-desc--clamped'
                    : ''
                }`}
              >
                {metadata.description}
              </p>
              {metadata.description.length > 260 && (
                <button
                  type="button"
                  className="pin-card-action"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => setExpandAbout((v) => !v)}
                >
                  {expandAbout ? 'Show less' : 'Read more'}
                </button>
              )}
            </div>
          ) : (
            <p className="field-hint" style={{ margin: 0 }}>
              No catalog synopsis found for this edition.
            </p>
          )}
        </div>

        {/* Reading Record & Past Reads */}
        {(book.status !== 'tbr' || (book.readHistory?.length ?? 0) > 0) && (
          <div className="folio-sessions">
            <span className="field-label">Reading record</span>
            <div className="folio-sessions__list tabular-nums">
              {book.status !== 'tbr' && (
                <div className="folio-sessions__row">
                  <span>Started</span>
                  <span className="field-hint">
                    {formatReadingDate(book.startedAt)}
                  </span>
                </div>
              )}
              {book.status === 'paused' && book.pausedAt && (
                <div className="folio-sessions__row">
                  <span>Paused</span>
                  <span className="field-hint">
                    {formatReadingDate(book.pausedAt)}
                  </span>
                </div>
              )}
              {book.status === 'finished' && book.finishedAt && (
                <div className="folio-sessions__row">
                  <span>Finished</span>
                  <span className="field-hint">
                    {formatReadingDate(book.finishedAt)}
                  </span>
                </div>
              )}
              {book.status === 'dnf' && book.dnfAt && (
                <div className="folio-sessions__row">
                  <span>Set aside</span>
                  <span className="field-hint">
                    {formatReadingDate(book.dnfAt)}
                  </span>
                </div>
              )}
              {completedReadCount > 1 && (
                <div className="folio-sessions__row">
                  <span>Times read</span>
                  <span className="field-hint">{completedReadCount}×</span>
                </div>
              )}
            </div>
          </div>
        )}

        {book.readHistory && book.readHistory.length > 0 && (
          <div className="folio-sessions">
            <span className="field-label">
              Past reads ({book.readHistory.length})
            </span>
            <div className="folio-sessions__list tabular-nums">
              {[...book.readHistory].reverse().map((rec, idx) => (
                <div key={`${rec.startedAt}-${idx}`} className="folio-history-item">
                  <div className="folio-sessions__row">
                    <span>Read #{book.readHistory!.length - idx}</span>
                    <span className="field-hint">
                      {formatReadingDate(rec.startedAt)}
                      {rec.finishedAt ? ` – ${formatReadingDate(rec.finishedAt)}` : ''}
                    </span>
                  </div>
                  {rec.finalImpression && (
                    <p className="ledger-entry__impression" style={{ margin: '2px 0 0' }}>
                      “{rec.finalImpression}”
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {bookSessions.length > 0 && (
          <div className="folio-sessions">
            <span className="field-label">Recent sessions</span>
            <div className="folio-sessions__list tabular-nums">
              {bookSessions.map((s) => (
                <div key={s.id} className="folio-sessions__row">
                  <span>
                    {formatPosition(book, s.fromPage)} → {formatPosition(book, s.toPage)}
                  </span>
                  <span className="field-hint">{formatShortDate(s.loggedAt)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </BaseTray>
  );
}
