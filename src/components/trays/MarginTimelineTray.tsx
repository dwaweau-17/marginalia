import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type {
  Book,
  Club,
  ClubNote,
  MarginPin,
  StackCopy,
  StackLoan,
} from '../../types/marginalia';
import type { EditPinInput } from '../../hooks/useMarginaliaStore';
import {
  computePacing,
  formatDistanceToPercent,
  formatPinAnchor,
  formatPosition,
  formatShortDate,
  formatTotalLength,
  getBookFormat,
  getRemainingDays,
  isNoteUnlocked,
  splitMinutes,
} from '../../utils/pacing';
import { NoteProgressTrack } from '../common/NoteProgressTrack';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';
import { NoteComposer } from './NoteComposer';

export const NOTE_REACTIONS = ['❤️', '🤯', '😂', '😢', '🔥', '👀'] as const;

type TimelineFilter = 'all' | 'mine' | 'borrowed' | 'club';

interface TimelineItem {
  id: string;
  source: 'mine' | 'borrowed' | 'club';
  percent: number;
  anchorLabel: string;
  readerName: string;
  readerInitials: string;
  memberTone: 'mine' | 'borrowed' | 'club-a' | 'club-b' | 'club-c' | 'club-d';
  kind: 'note' | 'quote';
  text: string;
  locked: boolean;
  dateLabel?: string;
  rawPin?: MarginPin;
}

const CLUB_TONES = ['club-a', 'club-b', 'club-c', 'club-d'] as const;

function pickClubTone(initials: string): (typeof CLUB_TONES)[number] {
  let hash = 0;
  for (let i = 0; i < initials.length; i += 1) {
    hash = (hash * 31 + initials.charCodeAt(i)) % CLUB_TONES.length;
  }
  return CLUB_TONES[Math.abs(hash) % CLUB_TONES.length];
}

interface MarginTimelineTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  pins: MarginPin[];
  club?: Club;
  clubNotes: ClubNote[];
  activeLoan?: StackLoan;
  loanedCopy?: StackCopy;
  noteReactions: Record<string, string[]>;
  seenUnlockedNoteIds: string[];
  initialFocusNoteId?: string | null;
  onClose: () => void;
  onMarkNotesSeen: (noteIds: string[]) => void;
  onToggleReaction: (noteId: string, emoji: string) => void;
  onPinNote: (bookId: string, presetPercent?: number) => void;
  onEditPin: (pinId: string, updates: EditPinInput) => void;
  onDeletePin: (pinId: string) => void;
  onRenewStackLoan?: (copyId: string) => void;
  onRequestReturnStackCopy?: (copy: StackCopy) => void;
}

export function MarginTimelineTray({
  isOpen,
  book,
  pins,
  club,
  clubNotes,
  activeLoan,
  loanedCopy,
  noteReactions,
  seenUnlockedNoteIds,
  initialFocusNoteId,
  onClose,
  onMarkNotesSeen,
  onToggleReaction,
  onPinNote,
  onEditPin,
  onDeletePin,
  onRenewStackLoan,
  onRequestReturnStackCopy,
}: MarginTimelineTrayProps) {
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [sessionNewIds, setSessionNewIds] = useState<Set<string>>(() => new Set());
  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [editPageStr, setEditPageStr] = useState('');
  const [editHrsStr, setEditHrsStr] = useState('');
  const [editMinsStr, setEditMinsStr] = useState('');
  const [editKind, setEditKind] = useState<'note' | 'quote'>('note');
  const [editText, setEditText] = useState('');

  const wasOpenRef = useRef(false);
  const hereMarkerRef = useRef<HTMLDivElement>(null);

  const pacing = book ? computePacing(book) : null;
  const userPercent = pacing?.percent ?? 0;
  const format = book ? getBookFormat(book) : 'pages';

  const allItems = useMemo<TimelineItem[]>(() => {
    if (!book) return [];

    const ownItems: TimelineItem[] = pins
      .filter((p) => p.bookId === book.id)
      .map((p) => ({
        id: p.id,
        source: 'mine',
        percent: p.percent,
        anchorLabel: formatPinAnchor(book, p),
        readerName: 'You',
        readerInitials: 'ME',
        memberTone: 'mine',
        kind: p.kind,
        text: p.text,
        locked: false,
        dateLabel: formatShortDate(p.pinnedAt),
        rawPin: p,
      }));

    const borrowedItems: TimelineItem[] = loanedCopy
      ? loanedCopy.notes.map((n) => ({
          id: n.id,
          source: 'borrowed',
          percent: n.percent,
          anchorLabel: n.chapter ? `${n.percent}% · ${n.chapter}` : `${n.percent}%`,
          readerName: loanedCopy.readerLabel,
          readerInitials: loanedCopy.readerInitials,
          memberTone: 'borrowed',
          kind: n.kind,
          text: n.text,
          locked: !isNoteUnlocked(n.percent, userPercent),
        }))
      : [];

    const matchingClubItems: TimelineItem[] = club
      ? clubNotes
          .filter(
            (n) =>
              (n.clubId ? n.clubId === club.id : n.bookId === club.bookId) &&
              n.bookId === book.id
          )
          .map((n) => ({
            id: n.id,
            source: 'club',
            percent: n.percent,
            anchorLabel: n.chapter ? `${n.percent}% · ${n.chapter}` : `${n.percent}%`,
            readerName: n.memberName,
            readerInitials: n.memberInitials,
            memberTone: pickClubTone(n.memberInitials),
            kind: 'note',
            text: n.text,
            locked: !isNoteUnlocked(n.percent, userPercent),
            dateLabel: formatShortDate(n.postedAt),
          }))
      : [];

    const sourceOrder = { mine: 0, borrowed: 1, club: 2 };
    return [...ownItems, ...borrowedItems, ...matchingClubItems].sort(
      (a, b) => a.percent - b.percent || sourceOrder[a.source] - sourceOrder[b.source]
    );
  }, [book, pins, loanedCopy, club, clubNotes, userPercent]);

  // On open: snapshot newly unlocked shared notes, mark them seen, and focus/scroll cleanly
  useEffect(() => {
    if (isOpen && !wasOpenRef.current && book) {
      setFilter('all');
      setEditingPinId(null);

      const seenSet = new Set(seenUnlockedNoteIds);
      const unlockedShared = allItems.filter(
        (item) => item.source !== 'mine' && !item.locked
      );
      const freshIds = unlockedShared
        .filter((item) => !seenSet.has(item.id))
        .map((item) => item.id);

      setSessionNewIds(new Set(freshIds));
      if (freshIds.length > 0) {
        onMarkNotesSeen(freshIds);
      }

      const targetFocus =
        (initialFocusNoteId &&
        allItems.some((item) => item.id === initialFocusNoteId && !item.locked)
          ? initialFocusNoteId
          : null) ?? freshIds[0] ?? null;

      setFocusedId(targetFocus);

      window.setTimeout(() => {
        if (targetFocus) {
          document
            .getElementById(`timeline-node-${targetFocus}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          hereMarkerRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }
      }, 120);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, book?.id, allItems, seenUnlockedNoteIds, initialFocusNoteId, onMarkNotesSeen]);

  if (!book) return null;

  const ownCount = allItems.filter((i) => i.source === 'mine').length;
  const borrowedItems = allItems.filter((i) => i.source === 'borrowed');
  const borrowedUnlocked = borrowedItems.filter((i) => !i.locked).length;
  const clubItems = allItems.filter((i) => i.source === 'club');
  const clubUnlocked = clubItems.filter((i) => !i.locked).length;

  const hasMultipleLayers =
    [ownCount > 0 || true, Boolean(loanedCopy), Boolean(club && clubItems.length > 0)].filter(
      Boolean
    ).length > 1;

  const visibleItems = allItems.filter((item) => {
    if (filter === 'all') return true;
    return item.source === filter;
  });

  const pastItems = visibleItems.filter((item) => !item.locked);
  const futureItems = visibleItems.filter((item) => item.locked);
  const nextLocked = futureItems[0];
  const loanDaysLeft = activeLoan ? getRemainingDays(activeLoan.dueAt) : null;

  const progressSubtitle =
    format === 'percent'
      ? `${userPercent}%`
      : `${formatPosition(book, book.currentPage)} of ${formatTotalLength(book)} · ${userPercent}%`;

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

  const hasFocus = Boolean(focusedId);

  return (
    <BaseTray
      isOpen={isOpen}
      title="Margins"
      subtitle={`${book.title} · ${progressSubtitle}`}
      onClose={onClose}
    >
      <div className="timeline-wrap">
        {/* Top bar: layer overlay filters + quick Pin action */}
        <div className="timeline-toolbar">
          {hasMultipleLayers ? (
            <div className="timeline-filters" role="tablist" aria-label="Note layers">
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'all'}
                className={`tray-chip tabular-nums ${filter === 'all' ? 'tray-chip--active' : ''}`}
                onClick={() => {
                  setFilter('all');
                  setFocusedId(null);
                }}
              >
                All ({allItems.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'mine'}
                className={`tray-chip tabular-nums ${filter === 'mine' ? 'tray-chip--active' : ''}`}
                onClick={() => {
                  setFilter('mine');
                  setFocusedId(null);
                }}
              >
                Mine ({ownCount})
              </button>
              {loanedCopy && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'borrowed'}
                  className={`tray-chip tabular-nums ${filter === 'borrowed' ? 'tray-chip--active' : ''}`}
                  onClick={() => {
                    setFilter('borrowed');
                    setFocusedId(null);
                  }}
                >
                  {loanedCopy.readerLabel} ({borrowedUnlocked}/{borrowedItems.length})
                </button>
              )}
              {club && clubItems.length > 0 && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'club'}
                  className={`tray-chip tabular-nums ${filter === 'club' ? 'tray-chip--active' : ''}`}
                  onClick={() => {
                    setFilter('club');
                    setFocusedId(null);
                  }}
                >
                  Club ({clubUnlocked}/{clubItems.length})
                </button>
              )}
            </div>
          ) : (
            <span className="field-hint tabular-nums">
              {ownCount} {ownCount === 1 ? 'note' : 'notes'} along 0%–100%
            </span>
          )}

          <button
            type="button"
            className="section-action-btn"
            onClick={() => onPinNote(book.id)}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Pin</span>
          </button>
        </div>

        {/* Shared horizontal minimap bridging Reading progress bar -> vertical spine */}
        {visibleItems.length > 0 && (
          <NoteProgressTrack
            percent={userPercent}
            markers={visibleItems.map((item) => ({
              id: item.id,
              percent: item.percent,
              kind: item.kind,
              label: `${item.readerName} · ${item.anchorLabel}`,
            }))}
            onSelectMarker={(markerId) => {
              setFocusedId(markerId);
              document
                .getElementById(`timeline-node-${markerId}`)
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
          />
        )}

        {/* Quiet borrowed-copy strip when viewing borrowed notes */}
        {loanedCopy && activeLoan && (filter === 'all' || filter === 'borrowed') && (
          <div className="timeline-copy-strip">
            <div className="timeline-copy-strip__text">
              <span className="timeline-copy-strip__title">
                Borrowed copy · {loanedCopy.readerLabel}
                {loanDaysLeft !== null &&
                  ` · ${loanDaysLeft <= 0 ? 'due today' : `${loanDaysLeft}d left`}`}
              </span>
              <span className="timeline-copy-strip__note">{loanedCopy.copyNote}</span>
            </div>
            <div className="loan-header-actions">
              {onRenewStackLoan && (
                <button
                  type="button"
                  className="pin-card-action"
                  onClick={() => onRenewStackLoan(loanedCopy.id)}
                >
                  +14d
                </button>
              )}
              {onRequestReturnStackCopy && (
                <button
                  type="button"
                  className="club-open-book-btn"
                  onClick={() => onRequestReturnStackCopy(loanedCopy)}
                >
                  Return
                </button>
              )}
            </div>
          </div>
        )}

        {hasFocus && (
          <div className="timeline-focus-bar">
            <span className="field-hint">Tap another bubble to switch · tap focused card to step back</span>
            <button
              type="button"
              className="pin-card-action"
              onClick={() => {
                setFocusedId(null);
                setEditingPinId(null);
              }}
            >
              Show all
            </button>
          </div>
        )}

        {/* Vertical 0% -> 100% Reading Spine */}
        {visibleItems.length === 0 ? (
          <div className="folio-empty" style={{ marginTop: '4px' }}>
            <p className="field-hint" style={{ margin: '0 0 10px' }}>
              No margin notes here yet. Pin a thought or quote as you read, or borrow an annotated copy from The Stacks.
            </p>
            <button
              type="button"
              className="folio-action-btn"
              onClick={() => onPinNote(book.id)}
            >
              Pin your first note
            </button>
          </div>
        ) : (
          <div
            className={`margin-spine ${hasFocus ? 'margin-spine--has-focus' : ''}`}
            data-testid="margin-timeline-spine"
          >
            <div className="margin-spine__cap tabular-nums">
              <span className="margin-spine__cap-dot" aria-hidden="true" />
              <span>Start · 0%</span>
            </div>

            {/* Unlocked / past notes above current position */}
            {pastItems.map((item) => {
              const isFocused = focusedId === item.id;
              const isDimmed = hasFocus && !isFocused;
              const isNew = sessionNewIds.has(item.id);
              const reactions = noteReactions[item.id] ?? [];
              const isEditing = item.source === 'mine' && editingPinId === item.id;

              return (
                <div
                  key={item.id}
                  id={`timeline-node-${item.id}`}
                  className={`spine-node spine-node--${item.memberTone} ${
                    isFocused ? 'spine-node--focused' : ''
                  } ${isDimmed ? 'spine-node--dimmed' : ''}`}
                >
                  <div className="spine-node__rail" aria-hidden="true">
                    <span className={`spine-node__marker spine-node__marker--${item.memberTone}`}>
                      {item.source === 'mine' ? (
                        <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M6 3h12v18l-6-4-6 4V3Z" />
                        </svg>
                      ) : (
                        <span>{item.readerInitials}</span>
                      )}
                    </span>
                    <span className="spine-node__pct tabular-nums">{item.percent}%</span>
                  </div>

                  {isEditing && item.rawPin ? (
                    <form
                      className="spine-card spine-card--editing"
                      onSubmit={(e) => handleSavePinEdit(e, item.rawPin!.id)}
                    >
                      {format === 'audio' ? (
                        <div className="tray-grid-2">
                          <ClearableInput
                            id={`tl-edit-hrs-${item.id}`}
                            label="Hours"
                            value={editHrsStr}
                            onChange={setEditHrsStr}
                            numeric
                          />
                          <ClearableInput
                            id={`tl-edit-mins-${item.id}`}
                            label="Minutes"
                            value={editMinsStr}
                            onChange={setEditMinsStr}
                            numeric
                          />
                        </div>
                      ) : (
                        <ClearableInput
                          id={`tl-edit-pos-${item.id}`}
                          label={format === 'percent' ? 'Percent (%)' : 'Page'}
                          value={editPageStr}
                          onChange={setEditPageStr}
                          numeric
                        />
                      )}
                      <NoteComposer
                        id={`tl-edit-text-${item.id}`}
                        kind={editKind}
                        onKindChange={setEditKind}
                        text={editText}
                        onTextChange={setEditText}
                        compact
                      />
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="submit"
                          className="tray-submit-btn"
                          style={{ height: '36px' }}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="tray-outline-btn"
                          style={{ height: '36px' }}
                          onClick={() => setEditingPinId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <article
                      className={`spine-card spine-card--${item.memberTone} ${
                        isFocused ? 'spine-card--focused' : ''
                      }`}
                      onClick={() => {
                        setEditingPinId(null);
                        setFocusedId((cur) => (cur === item.id ? null : item.id));
                      }}
                    >
                      <div className="spine-card__top">
                        <div className="spine-card__who">
                          <span className="spine-card__name">{item.readerName}</span>
                          {item.kind === 'quote' && (
                            <span className="spine-card__kind">Quote</span>
                          )}
                          {isNew && (
                            <span className="spine-card__new-badge">New</span>
                          )}
                        </div>
                        <span className="anchor-badge tabular-nums">
                          {item.anchorLabel}
                        </span>
                      </div>

                      <p
                        className={`spine-card__text ${
                          item.kind === 'quote' ? 'spine-card__text--quote' : ''
                        }`}
                      >
                        {item.text}
                      </p>

                      {/* Compact reaction summary when not focused */}
                      {!isFocused && reactions.length > 0 && (
                        <div className="spine-card__reaction-summary">
                          {reactions.map((emoji) => (
                            <span key={emoji} className="reaction-pill reaction-pill--mini">
                              {emoji}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Expanded focused actions */}
                      {isFocused && (
                        <div
                          className="spine-card__actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {item.source === 'mine' && item.rawPin ? (
                            <div className="pin-card-actions" style={{ justifyContent: 'space-between' }}>
                              <span className="field-hint tabular-nums">
                                {item.dateLabel}
                              </span>
                              <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                  type="button"
                                  className="pin-card-action"
                                  onClick={() => startEditPin(item.rawPin!)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="pin-card-action pin-card-action--danger"
                                  onClick={() => {
                                    onDeletePin(item.rawPin!.id);
                                    setFocusedId(null);
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="reaction-picker" role="group" aria-label="React with emoji">
                                {NOTE_REACTIONS.map((emoji) => {
                                  const active = reactions.includes(emoji);
                                  return (
                                    <button
                                      key={emoji}
                                      type="button"
                                      aria-pressed={active}
                                      className={`reaction-btn ${
                                        active ? 'reaction-btn--active' : ''
                                      }`}
                                      onClick={() => onToggleReaction(item.id, emoji)}
                                    >
                                      {emoji}
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="spine-card__action-foot">
                                <span className="field-hint">
                                  {item.source === 'borrowed'
                                    ? `Private to ${item.readerName}`
                                    : 'Visible to club'}
                                </span>
                                <button
                                  type="button"
                                  className="pin-card-action"
                                  onClick={() => onPinNote(book.id, item.percent)}
                                >
                                  + Add my note here
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </article>
                  )}
                </div>
              );
            })}

            {/* Current Reading Position Marker along the vertical spine */}
            <div
              ref={hereMarkerRef}
              className={`spine-here ${hasFocus ? 'spine-node--dimmed' : ''}`}
              data-testid="timeline-you-are-here"
            >
              <span className="spine-here__dot" aria-hidden="true" />
              <div className="spine-here__pill tabular-nums">
                <strong>You are here · {userPercent}%</strong>
                {nextLocked && (
                  <span className="spine-here__next">
                    Next unlock in {formatDistanceToPercent(book, nextLocked.percent)}
                  </span>
                )}
              </div>
            </div>

            {/* Sealed upcoming notes below current position */}
            {futureItems.map((item) => {
              const dist = formatDistanceToPercent(book, item.percent);
              return (
                <div
                  key={item.id}
                  className={`spine-node spine-node--locked ${
                    hasFocus ? 'spine-node--dimmed' : ''
                  }`}
                  data-locked="true"
                >
                  <div className="spine-node__rail" aria-hidden="true">
                    <span className="spine-node__marker spine-node__marker--locked">
                      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="4" y="11" width="16" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                    </span>
                    <span className="spine-node__pct tabular-nums">{item.percent}%</span>
                  </div>

                  <div className="spine-locked-pill">
                    <span className="spine-locked-pill__who">
                      {item.readerName}
                    </span>
                    <span className="spine-locked-pill__dist tabular-nums">
                      Unlocks in {dist}
                    </span>
                  </div>
                </div>
              );
            })}

            <div className="margin-spine__cap tabular-nums">
              <span className="margin-spine__cap-dot" aria-hidden="true" />
              <span>Finish · 100%</span>
            </div>
          </div>
        )}
      </div>
    </BaseTray>
  );
}
