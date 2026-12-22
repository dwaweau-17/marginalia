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
import {
  computePacing,
  formatPinAnchor,
  formatPosition,
  formatShortDate,
  formatTotalLength,
  getBookFormat,
  getRemainingDays,
  isNoteUnlocked,
  splitMinutes,
} from '../../utils/pacing';
import { BookCoverThumb, resolveBookCoverSrc } from '../common/BookCoverThumb';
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
  onOpenInReading: (bookId: string) => void;
  onEditPin: (pinId: string, updates: EditPinInput) => void;
  onDeletePin: (pinId: string) => void;
  onUpdateFinalImpression: (bookId: string, text: string) => void;
  onCheckoutStackCopy: (copy: StackCopy) => void;
  onRequestReturnStackCopy: (copy: StackCopy) => void;
  onToggleStackNoteMark: (noteId: string, mark: MarginMarkKind) => void;
}

type FolioSection = 'notes' | 'copy';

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
  onOpenInReading,
  onEditPin,
  onDeletePin,
  onUpdateFinalImpression,
  onCheckoutStackCopy,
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

  useEffect(() => {
    if (isOpen) {
      setSection('notes');
      setKindFilter('all');
      setSearchQuery('');
      setCopyIndex(0);
      setEditingPinId(null);
      setEditingClosing(false);
      setClosingDraft(book?.finalImpression ?? '');
    }
  }, [isOpen, book?.id, book?.finalImpression]);

  const bookPins = useMemo(() => {
    if (!book) return [];
    const q = searchQuery.trim().toLowerCase();
    return [...pins]
      .filter((p) => p.bookId === book.id)
      .filter((p) => (kindFilter === 'all' ? true : p.kind === kindFilter))
      .filter((p) => (!q ? true : p.text.toLowerCase().includes(q)))
      .sort((a, b) => a.percent - b.percent || a.page - b.page);
  }, [book, pins, kindFilter, searchQuery]);

  const totalBookPins = useMemo(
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

  return (
    <BaseTray
      isOpen={isOpen}
      title={book.title}
      subtitle={`${book.author} · ${formatTotalLength(book)}`}
      onClose={onClose}
    >
      <div className="folio-stack">
        <div className="folio-hero">
          <BookCoverThumb
            title={book.title}
            coverTone={book.coverTone}
            coverSrc={resolveBookCoverSrc(book)}
            size="lg"
          />
          <div className="folio-hero__info">
            <div className="folio-hero__top-row">
              <div className="tbr-item__badges">
                <span className="copy-badge copy-badge--accent tabular-nums">
                  {statusText}
                </span>
                {book.provenance && (
                  <span className="copy-badge">{book.provenance}</span>
                )}
              </div>
              {/* Pencil edit icon positioned safely away from the tray close '×' */}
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
          </div>
        </div>

        {/* Spacious thumb-friendly action row */}
        <div className="folio-action-bar">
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

        {/* Scalable Shelf Assignment Row (opens scrollable ShelfPickerTray) */}
        <button
          type="button"
          className="disclosure-bar"
          onClick={() => onManageShelves(book.id)}
        >
          <span>
            Shelves:{' '}
            <strong>
              {assignedShelves.length > 0
                ? assignedShelves.map((s) => s.name).join(', ')
                : statusText.split(' · ')[0]}
            </strong>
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

        {/* Switcher between Your Notes and Borrowed Copy when a Stack copy is on loan */}
        {loanedCopy ? (
          <div
            className="books-segmented"
            role="tablist"
            aria-label="Folio sections"
            style={{ gridTemplateColumns: '1fr 1fr' }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === 'notes'}
              className="books-segmented__tab tabular-nums"
              onClick={() => setSection('notes')}
            >
              Your notes ({totalBookPins})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'copy'}
              className="books-segmented__tab tabular-nums"
              onClick={() => setSection('copy')}
            >
              Borrowed copy ({unlockedCopyCount}/{sortedCopyNotes.length})
            </button>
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
                    onClick={() => {
                      onCheckoutStackCopy(surfacedCopy);
                      setSection('copy');
                    }}
                  >
                    Check out
                  </button>
                </div>
              </div>
              <p className="stack-copy__note" style={{ margin: 0 }}>
                {surfacedCopy.copyNote}
              </p>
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

        {section === 'notes' && (
          <div className="field-group" style={{ gap: '12px' }}>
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

        {section === 'copy' && loanedCopy && activeLoan && (
          <div className="field-group" style={{ gap: '12px' }}>
            <div className="club-status-bar tabular-nums">
              <span className="club-status-bar__text">
                Marked by {loanedCopy.readerLabel}
                {loanDaysLeft !== null &&
                  ` · ${loanDaysLeft <= 0 ? 'Due today' : `${loanDaysLeft}d left`}`}
              </span>
              <button
                type="button"
                className="club-open-book-btn"
                onClick={() => onRequestReturnStackCopy(loanedCopy)}
              >
                Return copy
              </button>
            </div>
            <p className="field-hint" style={{ margin: 0 }}>
              {loanedCopy.copyNote}
            </p>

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
