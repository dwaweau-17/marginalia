import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type {
  Book,
  MarginMarkKind,
  MarginPin,
  ReadingSession,
  StackCopy,
  StackLoan,
  UserShelf,
} from '../../types/marginalia';
import type { EditPinInput } from '../../hooks/useMarginaliaStore';
import { fetchBookMetadata, type BookMetadata } from '../../utils/catalog';
import {
  computePacing,
  formatPinAnchor,
  formatPosition,
  formatReadingDate,
  formatShortDate,
  formatTotalLength,
  getBookFormat,
  getRemainingDays,
  isNoteUnlocked,
  splitMinutes,
} from '../../utils/pacing';
import { BookCoverThumb, resolveBookCoverSrc } from '../common/BookCoverThumb';
import { NoteProgressTrack } from '../common/NoteProgressTrack';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';
import { NoteComposer } from './NoteComposer';

const MARK_LABELS: { kind: MarginMarkKind; label: string }[] = [
  { kind: 'felt', label: 'Felt this' },
  { kind: 'thought', label: 'Made me think' },
  { kind: 'different', label: 'Saw it differently' },
];

interface BookFolioTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  pins: MarginPin[];
  sessions: ReadingSession[];
  shelves: UserShelf[];
  activeLoan?: StackLoan;
  loanedCopy?: StackCopy;
  availableCopies: StackCopy[];
  stackNoteMarks: Record<string, MarginMarkKind>;
  appreciatedReaders: Record<string, { lastBookTitle: string; savedAt: string }>;
  onClose: () => void;
  onPinNote: (bookId: string, presetPercent?: number) => void;
  onEditBook: (bookId: string) => void;
  onManageShelves: (bookId: string) => void;
  onStartOrResume: (bookId: string) => void;
  onStartReread: (bookId: string) => void;
  onOpenInReading: (bookId: string) => void;
  onEditPin: (pinId: string, updates: EditPinInput) => void;
  onDeletePin: (pinId: string) => void;
  onUpdateFinalImpression: (bookId: string, text: string) => void;
  onCheckoutStackCopy: (copy: StackCopy) => void;
  onRenewStackLoan: (copyId: string) => void;
  onRequestReturnStackCopy: (copy: StackCopy) => void;
  onToggleStackNoteMark: (noteId: string, mark: MarginMarkKind) => void;
}

type FolioSection = 'notes' | 'copy' | 'about';

export function BookFolioTray({
  isOpen,
  book,
  pins,
  sessions,
  shelves,
  activeLoan,
  loanedCopy,
  availableCopies,
  stackNoteMarks,
  appreciatedReaders,
  onClose,
  onPinNote,
  onEditBook,
  onManageShelves,
  onStartOrResume,
  onStartReread,
  onOpenInReading,
  onEditPin,
  onDeletePin,
  onUpdateFinalImpression,
  onCheckoutStackCopy,
  onRenewStackLoan,
  onRequestReturnStackCopy,
  onToggleStackNoteMark,
}: BookFolioTrayProps) {
  const [section, setSection] = useState<FolioSection>('notes');
  const [kindFilter, setKindFilter] = useState<'all' | 'note' | 'quote'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copyIndex, setCopyIndex] = useState(0);
  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [editPageStr, setEditPageStr] = useState('');
  const [editHrsStr, setEditHrsStr] = useState('');
  const [editMinsStr, setEditMinsStr] = useState('');
  const [editKind, setEditKind] = useState<'note' | 'quote'>('note');
  const [editText, setEditText] = useState('');
  const [editingClosing, setEditingClosing] = useState(false);
  const [closingDraft, setClosingDraft] = useState('');
  const [metadata, setMetadata] = useState<BookMetadata | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [metaOffline, setMetaOffline] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSection('notes');
      setKindFilter('all');
      setSearchQuery('');
      setCopyIndex(0);
      setEditingPinId(null);
      setEditingClosing(false);
      setClosingDraft(book?.finalImpression ?? '');
      setMetadata(null);
      setMetaOffline(false);
      setLoadingMeta(false);
    }
  }, [isOpen, book?.id, book?.finalImpression]);

  // Lazily fetch cached Open Library synopsis & metadata when viewing the About tab
  useEffect(() => {
    if (!isOpen || !book || section !== 'about') return;
    const controller = new AbortController();
    setLoadingMeta(true);
    setMetaOffline(false);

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
  }, [isOpen, section, book?.id, book?.workKey, book?.title, book?.author]);

  const bookPins = useMemo(() => {
    if (!book) return [];
    const q = searchQuery.trim().toLowerCase();
    return [...pins]
      .filter((p) => p.bookId === book.id)
      .filter((p) => (kindFilter === 'all' ? true : p.kind === kindFilter))
      .filter((p) => (!q ? true : p.text.toLowerCase().includes(q)))
      .sort((a, b) => a.percent - b.percent || a.page - b.page);
  }, [book, pins, kindFilter, searchQuery]);

  const allBookPinsSorted = useMemo(() => {
    if (!book) return [];
    return [...pins]
      .filter((p) => p.bookId === book.id)
      .sort((a, b) => a.percent - b.percent || a.page - b.page);
  }, [book, pins]);

  const totalBookPins = allBookPinsSorted.length;

  const bookSessions = useMemo(() => {
    if (!book) return [];
    return sessions.filter((s) => s.bookId === book.id).slice(0, 5);
  }, [book, sessions]);

  if (!book) return null;

  const format = getBookFormat(book);
  const { percent } = computePacing(book);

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

  const startEditPin = (pin: MarginPin) => {
    setEditingPinId(pin.id);
    setEditKind(pin.kind);
    setEditText(pin.text);
    if (format === 'audio') {
      const { hours, minutes } = splitMinutes(pin.page);
      setEditHrsStr(String(hours));
      setEditMinsStr(String(minutes));
      setEditPageStr('');
    } else {
      setEditPageStr(String(pin.page));
      setEditHrsStr('');
      setEditMinsStr('');
    }
  };

  const handleSavePinEdit = (e: FormEvent, pinId: string) => {
    e.preventDefault();
    const maxPos = format === 'percent' ? 100 : book.totalPages;
    const minPos = format === 'pages' ? 1 : 0;
    const parsed =
      format === 'audio'
        ? (editHrsStr === '' ? 0 : Number(editHrsStr)) * 60 +
          (editMinsStr === '' ? 0 : Number(editMinsStr))
        : Number(editPageStr);

    if (
      Number.isNaN(parsed) ||
      parsed < minPos ||
      parsed > maxPos ||
      !editText.trim()
    ) {
      return;
    }

    onEditPin(pinId, {
      page: parsed,
      kind: editKind,
      text: editText.trim(),
    });
    setEditingPinId(null);
  };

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

  const loanDaysLeft = activeLoan ? getRemainingDays(activeLoan.dueAt) : null;
  const sortedCopyNotes = loanedCopy
    ? [...loanedCopy.notes].sort((a, b) => a.percent - b.percent)
    : [];
  const unlockedCopyCount = sortedCopyNotes.filter((n) =>
    isNoteUnlocked(n.percent, percent)
  ).length;

  const primaryActionLabel =
    book.status === 'reading'
      ? 'Open on Reading'
      : book.status === 'paused' || book.status === 'dnf'
        ? 'Resume reading'
        : book.status === 'finished'
          ? 'Read again'
          : 'Start reading';

  const scrollToElement = (elementId: string) => {
    const el = document.getElementById(elementId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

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
        <div className="folio-hero">
          <button
            type="button"
            className="folio-cover-btn"
            onClick={() => setSection((cur) => (cur === 'about' ? 'notes' : 'about'))}
            aria-label={`View book details for ${book.title}`}
            title="Book details"
          >
            <BookCoverThumb
              title={book.title}
              coverTone={book.coverTone}
              coverSrc={resolveBookCoverSrc(book)}
              size="lg"
            />
          </button>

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
            <p className="folio-hero__sub tabular-nums">
              {totalBookPins} {totalBookPins === 1 ? 'note saved' : 'notes saved'}
            </p>
            {dateLine && (
              <p className="folio-hero__dates tabular-nums">{dateLine}</p>
            )}
          </div>

          {/* Pencil edit icon at top-right, decoupled from status badge spacing */}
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

        {/* Spacious thumb-friendly action row */}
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
            className="folio-action-btn"
            onClick={() => onPinNote(book.id)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3h12v18l-6-4-6 4V3Z" />
            </svg>
            <span>Pin note</span>
          </button>
        </div>

        {/* Clean single-home Status & Tags bar */}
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

        {/* Folio section tabs: Notes | Borrowed Copy (if active) | About */}
        <div
          className="books-segmented"
          role="tablist"
          aria-label="Folio sections"
          style={{
            gridTemplateColumns: loanedCopy ? 'repeat(3, 1fr)' : '1fr 1fr',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'notes'}
            className="books-segmented__tab tabular-nums"
            onClick={() => setSection('notes')}
          >
            Notes ({totalBookPins})
          </button>
          {loanedCopy && (
            <button
              type="button"
              role="tab"
              aria-selected={section === 'copy'}
              className="books-segmented__tab tabular-nums"
              onClick={() => setSection('copy')}
            >
              Copy ({unlockedCopyCount}/{sortedCopyNotes.length})
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={section === 'about'}
            className="books-segmented__tab"
            onClick={() => setSection('about')}
          >
            About
          </button>
        </div>

        {!loanedCopy && surfacedCopy && section !== 'about' && (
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
                    onClick={() => {
                      onCheckoutStackCopy(surfacedCopy);
                      setSection('copy');
                    }}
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
          )}

        {section === 'notes' && (
          <div className="field-group" style={{ gap: '12px' }}>
            {totalBookPins > 0 && (
              <NoteProgressTrack
                percent={percent}
                markers={allBookPinsSorted.map((p) => ({
                  id: p.id,
                  percent: p.percent,
                  kind: p.kind,
                  label: formatPinAnchor(book, p),
                }))}
                onSelectMarker={(pinId) => scrollToElement(`folio-pin-${pinId}`)}
              />
            )}

            {totalBookPins > 0 && (
              <div className="folio-filter-row">
                <div className="note-composer__toggle" role="tablist" aria-label="Filter notes">
                  {(['all', 'note', 'quote'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      role="tab"
                      aria-selected={kindFilter === f}
                      className={`note-composer__pill ${
                        kindFilter === f ? 'note-composer__pill--active' : ''
                      }`}
                      onClick={() => setKindFilter(f)}
                    >
                      {f === 'all' ? 'All' : f === 'note' ? 'Notes' : 'Quotes'}
                    </button>
                  ))}
                </div>
                {totalBookPins >= 4 && (
                  <input
                    type="text"
                    className="folio-mini-search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter notes…"
                    aria-label="Filter notes in this book"
                  />
                )}
              </div>
            )}

            {bookPins.length === 0 ? (
              <div className="folio-empty">
                <p className="field-hint">
                  {totalBookPins === 0
                    ? 'No notes saved for this book yet.'
                    : 'No notes match that filter.'}
                </p>
              </div>
            ) : (
              <div className="ledger-list">
                {bookPins.map((pin) => {
                  const isEditing = editingPinId === pin.id;
                  if (isEditing) {
                    return (
                      <form
                        key={pin.id}
                        className="ledger-entry"
                        onSubmit={(e) => handleSavePinEdit(e, pin.id)}
                      >
                        {format === 'audio' ? (
                          <div className="tray-grid-2">
                            <ClearableInput
                              id={`edit-pin-hrs-${pin.id}`}
                              label="Hours"
                              value={editHrsStr}
                              onChange={setEditHrsStr}
                              numeric
                            />
                            <ClearableInput
                              id={`edit-pin-mins-${pin.id}`}
                              label="Minutes"
                              value={editMinsStr}
                              onChange={setEditMinsStr}
                              numeric
                            />
                          </div>
                        ) : (
                          <ClearableInput
                            id={`edit-pin-pos-${pin.id}`}
                            label={format === 'percent' ? 'Percent (%)' : 'Page'}
                            value={editPageStr}
                            onChange={setEditPageStr}
                            numeric
                          />
                        )}
                        <NoteComposer
                          id={`edit-pin-text-${pin.id}`}
                          kind={editKind}
                          onKindChange={setEditKind}
                          text={editText}
                          onTextChange={setEditText}
                          compact
                        />
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button type="submit" className="tray-submit-btn" style={{ height: '38px' }}>
                            Save
                          </button>
                          <button
                            type="button"
                            className="tray-outline-btn"
                            onClick={() => setEditingPinId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    );
                  }

                  return (
                    <article
                      key={pin.id}
                      id={`folio-pin-${pin.id}`}
                      className="ledger-entry"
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
                      <p className="ledger-entry__quote">{pin.text}</p>
                      <div className="pin-card-actions">
                        <button
                          type="button"
                          className="pin-card-action"
                          onClick={() => startEditPin(pin)}
                        >
                          Edit
                        </button>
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
        )}

        {section === 'about' && (
          <div className="field-group" style={{ gap: '14px' }}>
            {(metadata?.firstPublishYear ||
              book.isbn ||
              metadata?.isbn ||
              (metadata && metadata.subjects.length > 0)) && (
              <div className="tbr-item__badges">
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

            <div className="field-group">
              <span className="field-label">Synopsis</span>
              {loadingMeta ? (
                <p className="field-hint">Loading book details…</p>
              ) : metaOffline ? (
                <p className="field-hint">
                  Book synopsis isn’t available offline yet.
                </p>
              ) : metadata?.description ? (
                <p className="catalog-info-desc">{metadata.description}</p>
              ) : (
                <p className="field-hint">
                  No synopsis found in the catalog for this edition.
                </p>
              )}
            </div>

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
                {book.status === 'tbr' && (book.readHistory?.length ?? 0) === 0 && (
                  <p className="field-hint" style={{ margin: 0 }}>
                    Not started yet.
                  </p>
                )}
              </div>
            </div>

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
          </div>
        )}

        {section === 'copy' && loanedCopy && activeLoan && (
          <div className="field-group" style={{ gap: '12px' }}>
            <div className="club-status-bar tabular-nums">
              <span className="club-status-bar__text">
                Marked by {loanedCopy.readerLabel}
                {loanDaysLeft !== null &&
                  ` · ${loanDaysLeft <= 0 ? 'Due today' : `${loanDaysLeft}d left`}`}
              </span>
              <div className="loan-header-actions">
                <button
                  type="button"
                  className="pin-card-action"
                  onClick={() => onRenewStackLoan(loanedCopy.id)}
                >
                  Renew +14d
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
            <p className="field-hint" style={{ margin: 0 }}>
              {loanedCopy.copyNote}
            </p>
            <NoteProgressTrack
              percent={percent}
              markers={sortedCopyNotes.map((n) => ({
                id: n.id,
                percent: n.percent,
                kind: n.kind,
                label: n.chapter ? `${n.percent}% · ${n.chapter}` : `${n.percent}%`,
              }))}
              onSelectMarker={(noteId) => scrollToElement(`folio-copy-note-${noteId}`)}
            />

            <div className="club-notes-list">
              {sortedCopyNotes.map((note) => {
                const isLocked = !isNoteUnlocked(note.percent, percent);
                const anchorLabel = note.chapter
                  ? `${note.percent}% · ${note.chapter}`
                  : `${note.percent}%`;
                const activeMark = stackNoteMarks[note.id];

                return (
                  <article
                    key={note.id}
                    id={`folio-copy-note-${note.id}`}
                    className={`club-note ${isLocked ? 'club-note--locked' : ''}`}
                    data-locked={isLocked ? 'true' : 'false'}
                  >
                    <div className="club-note__top">
                      <div className="club-note__reader">
                        <span className="club-note__initials">{loanedCopy.readerInitials}</span>
                        <span className="club-note__name">
                          {note.kind === 'quote' ? 'Quote' : loanedCopy.readerLabel}
                        </span>
                      </div>
                      <span
                        className={`anchor-badge tabular-nums ${
                          isLocked ? 'anchor-badge--locked' : ''
                        }`}
                      >
                        {anchorLabel}
                      </span>
                    </div>

                    <div className="club-note__body-wrap">
                      <p
                        className={`club-note__text ${
                          isLocked ? 'club-note__text--blurred' : ''
                        }`}
                        aria-hidden={isLocked || undefined}
                      >
                        {note.text}
                      </p>
                      {isLocked && (
                        <div className="club-note__veil">
                          <span className="club-note__seal tabular-nums">
                            <span className="club-note__seal-dot" aria-hidden="true" />
                            Unlocks at {anchorLabel}
                          </span>
                        </div>
                      )}
                    </div>

                    {!isLocked && (
                      <div className="margin-marks-row">
                        <div className="margin-marks-row__chips">
                          {MARK_LABELS.map((m) => {
                            const selected = activeMark === m.kind;
                            return (
                              <button
                                key={m.kind}
                                type="button"
                                aria-pressed={selected}
                                className={`margin-mark-chip ${
                                  selected ? 'margin-mark-chip--active' : ''
                                }`}
                                onClick={() => onToggleStackNoteMark(note.id, m.kind)}
                              >
                                {m.label}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          className="pin-card-action"
                          onClick={() => onPinNote(book.id, note.percent)}
                        >
                          Add my note
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </BaseTray>
  );
}
