import { useEffect, useState, type FormEvent } from 'react';
import type { Book, BookFormat } from '../../types/marginalia';
import { formatDuration, getBookFormat, splitMinutes } from '../../utils/pacing';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';
import { NoteComposer } from './NoteComposer';

interface LogSessionTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  onClose: () => void;
  onSave: (payload: {
    bookId: string;
    toPage: number;
    noteText?: string;
    noteKind?: 'note' | 'quote';
    overrideFormat?: BookFormat;
    overrideTotalPages?: number;
  }) => boolean | void;
}

export function LogSessionTray({
  isOpen,
  book,
  onClose,
  onSave,
}: LogSessionTrayProps) {
  const [toStr, setToStr] = useState('');
  const [hrsStr, setHrsStr] = useState('');
  const [minsStr, setMinsStr] = useState('');
  const [noteKind, setNoteKind] = useState<'note' | 'quote'>('note');
  const [noteText, setNoteText] = useState('');

  // Inline switch from % -> pages without leaving Log session
  const [switchingToPages, setSwitchingToPages] = useState(false);
  const [inlineTotalPagesStr, setInlineTotalPagesStr] = useState('');

  useEffect(() => {
    if (isOpen && book) {
      setToStr('');
      setHrsStr('');
      setMinsStr('');
      setNoteKind('note');
      setNoteText('');
      setSwitchingToPages(false);
      setInlineTotalPagesStr('');
    }
  }, [isOpen, book]);

  if (!book) return null;

  const baseFormat = getBookFormat(book);
  const effectiveFormat: BookFormat =
    baseFormat === 'percent' && switchingToPages ? 'pages' : baseFormat;

  const inlineTotalParsed =
    inlineTotalPagesStr.trim() === '' ? NaN : Number(inlineTotalPagesStr);

  const maxUnit =
    effectiveFormat === 'percent'
      ? 100
      : switchingToPages
        ? inlineTotalParsed
        : book.totalPages;

  const parsedTarget =
    effectiveFormat === 'audio'
      ? hrsStr === '' && minsStr === ''
        ? NaN
        : (hrsStr === '' ? 0 : Number(hrsStr)) * 60 +
          (minsStr === '' ? 0 : Number(minsStr))
      : toStr === ''
        ? NaN
        : Number(toStr);

  const exceedsExistingPages =
    baseFormat === 'pages' &&
    !switchingToPages &&
    !Number.isNaN(parsedTarget) &&
    parsedTarget > book.totalPages;

  const isValid =
    !Number.isNaN(maxUnit) &&
    maxUnit >= 1 &&
    !Number.isNaN(parsedTarget) &&
    parsedTarget >= 0 &&
    parsedTarget <= maxUnit;

  const applyQuickDelta = (delta: number) => {
    const base = switchingToPages ? 0 : book.currentPage;
    const cap = Number.isNaN(maxUnit) ? base + delta : maxUnit;
    setToStr(String(Math.min(cap, base + delta)));
  };

  const applyQuickAudioTarget = (nextMinutes: number) => {
    const clamped = Math.min(book.totalPages, Math.max(0, nextMinutes));
    const { hours, minutes } = splitMinutes(clamped);
    setHrsStr(String(hours));
    setMinsStr(String(minutes));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    const keepTrayOpen = onSave({
      bookId: book.id,
      toPage: parsedTarget,
      noteText: noteText.trim() || undefined,
      noteKind,
      overrideFormat: switchingToPages ? 'pages' : undefined,
      overrideTotalPages: switchingToPages ? inlineTotalParsed : undefined,
    });
    if (!keepTrayOpen) {
      onClose();
    }
  };

  const handleExpandTotalAndSave = () => {
    if (!exceedsExistingPages) return;
    const nextTotal = Math.round(parsedTarget);
    const keepTrayOpen = onSave({
      bookId: book.id,
      toPage: nextTotal,
      noteText: noteText.trim() || undefined,
      noteKind,
      overrideTotalPages: nextTotal,
    });
    if (!keepTrayOpen) {
      onClose();
    }
  };

  const handleUpdateTotalToCustom = () => {
    if (
      !exceedsExistingPages ||
      Number.isNaN(inlineTotalParsed) ||
      inlineTotalParsed < parsedTarget
    ) {
      return;
    }
    const keepTrayOpen = onSave({
      bookId: book.id,
      toPage: Math.round(parsedTarget),
      noteText: noteText.trim() || undefined,
      noteKind,
      overrideTotalPages: Math.round(inlineTotalParsed),
    });
    if (!keepTrayOpen) {
      onClose();
    }
  };

  return (
    <BaseTray
      isOpen={isOpen}
      title="Log session"
      subtitle={book.title}
      onClose={onClose}
    >
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        {effectiveFormat === 'audio' ? (
          <>
            <div className="field-group">
              <div className="field-label-row">
                <span className="field-label">Stopped at</span>
                <span className="field-hint tabular-nums">
                  Now at {formatDuration(book.currentPage)} of {formatDuration(book.totalPages)}
                </span>
              </div>
              <div className="tray-grid-2">
                <ClearableInput
                  id="log-audio-hrs"
                  label="Hours"
                  value={hrsStr}
                  onChange={setHrsStr}
                  numeric
                  focusTrigger={isOpen}
                />
                <ClearableInput
                  id="log-audio-mins"
                  label="Minutes"
                  value={minsStr}
                  onChange={setMinsStr}
                  numeric
                />
              </div>
            </div>

            <div className="tray-chips" aria-label="Quick time jumps">
              <button
                type="button"
                className="tray-chip tabular-nums"
                onClick={() => applyQuickAudioTarget(book.currentPage + 15)}
              >
                +15m
              </button>
              <button
                type="button"
                className="tray-chip tabular-nums"
                onClick={() => applyQuickAudioTarget(book.currentPage + 30)}
              >
                +30m
              </button>
              <button
                type="button"
                className="tray-chip tabular-nums"
                onClick={() => applyQuickAudioTarget(book.currentPage + 60)}
              >
                +1h
              </button>
              <button
                type="button"
                className="tray-chip tabular-nums"
                onClick={() => applyQuickAudioTarget(book.totalPages)}
              >
                Finish
              </button>
            </div>

            {!isValid && (hrsStr !== '' || minsStr !== '') && (
              <p className="tray-error">
                Enter a time up to {formatDuration(book.totalPages)}.
              </p>
            )}
          </>
        ) : effectiveFormat === 'percent' ? (
          <>
            <div className="inline-switch-banner">
              <span className="field-hint">Tracking by %</span>
              <button
                type="button"
                className="due-slip__edit-btn"
                onClick={() => {
                  setSwitchingToPages(true);
                  setToStr('');
                }}
              >
                Have a page count? Set pages
              </button>
            </div>

            <ClearableInput
              id="log-to-percent"
              label="To percent (%)"
              hint={`Now at ${book.currentPage}%`}
              value={toStr}
              onChange={setToStr}
              numeric
              focusTrigger={isOpen}
            />

            <div className="tray-chips" aria-label="Quick percent jumps">
              <button
                type="button"
                className="tray-chip tabular-nums"
                onClick={() => applyQuickDelta(5)}
              >
                +5%
              </button>
              <button
                type="button"
                className="tray-chip tabular-nums"
                onClick={() => applyQuickDelta(10)}
              >
                +10%
              </button>
              <button
                type="button"
                className="tray-chip tabular-nums"
                onClick={() => applyQuickDelta(25)}
              >
                +25%
              </button>
              <button
                type="button"
                className="tray-chip tabular-nums"
                onClick={() => setToStr('100')}
              >
                Finish (100%)
              </button>
            </div>

            {!isValid && toStr !== '' && (
              <p className="tray-error">Enter a percentage between 0 and 100.</p>
            )}
          </>
        ) : (
          <>
            {switchingToPages && (
              <div className="inline-switch-banner">
                <span className="field-hint">Switch this book to pages</span>
                <button
                  type="button"
                  className="pin-card-action"
                  onClick={() => {
                    setSwitchingToPages(false);
                    setInlineTotalPagesStr('');
                  }}
                >
                  Keep %
                </button>
              </div>
            )}

            {switchingToPages ? (
              <div className="tray-grid-2">
                <ClearableInput
                  id="log-inline-total"
                  label="Total pages"
                  value={inlineTotalPagesStr}
                  onChange={setInlineTotalPagesStr}
                  numeric
                  focusTrigger={switchingToPages}
                />
                <ClearableInput
                  id="log-to-page"
                  label="To page"
                  value={toStr}
                  onChange={setToStr}
                  numeric
                />
              </div>
            ) : (
              <>
                <ClearableInput
                  id="log-to-page"
                  label="To page"
                  hint={`Now on p. ${book.currentPage} of ${book.totalPages}`}
                  value={toStr}
                  onChange={setToStr}
                  numeric
                  focusTrigger={isOpen}
                />

                <div className="tray-chips" aria-label="Quick page jumps">
                  <button
                    type="button"
                    className="tray-chip tabular-nums"
                    onClick={() => applyQuickDelta(10)}
                  >
                    +10
                  </button>
                  <button
                    type="button"
                    className="tray-chip tabular-nums"
                    onClick={() => applyQuickDelta(25)}
                  >
                    +25
                  </button>
                  <button
                    type="button"
                    className="tray-chip tabular-nums"
                    onClick={() => applyQuickDelta(50)}
                  >
                    +50
                  </button>
                  <button
                    type="button"
                    className="tray-chip tabular-nums"
                    onClick={() => setToStr(String(book.totalPages))}
                  >
                    Finish ({book.totalPages})
                  </button>
                </div>
              </>
            )}

            {exceedsExistingPages && (
              <div className="inline-fix-box">
                <span className="inline-fix-box__title tabular-nums">
                  Your copy is past {book.totalPages} pages — update total length?
                </span>
                <div className="inline-fix-box__row">
                  <input
                    type="text"
                    inputMode="numeric"
                    className="folio-mini-search tabular-nums"
                    style={{ height: '36px' }}
                    value={inlineTotalPagesStr}
                    onChange={(e) =>
                      setInlineTotalPagesStr(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    placeholder={`Total pages (≥ ${Math.round(parsedTarget)})`}
                    aria-label="Updated total pages"
                  />
                  {!Number.isNaN(inlineTotalParsed) &&
                  inlineTotalParsed >= parsedTarget ? (
                    <button
                      type="button"
                      className="profile-card__save-btn"
                      style={{ height: '36px', padding: '0 12px', whiteSpace: 'nowrap' }}
                      onClick={handleUpdateTotalToCustom}
                    >
                      Update & save
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="due-slip__edit-btn"
                      style={{ height: '36px', padding: '0 10px' }}
                      onClick={handleExpandTotalAndSave}
                    >
                      Finish at p. {Math.round(parsedTarget)}
                    </button>
                  )}
                </div>
              </div>
            )}

            {!isValid && !exceedsExistingPages && toStr !== '' && (
              <p className="tray-error">
                Enter a valid page number
                {!Number.isNaN(maxUnit) ? ` between 0 and ${maxUnit}.` : '.'}
              </p>
            )}
          </>
        )}

        <NoteComposer
          id="log-session-note"
          kind={noteKind}
          onKindChange={setNoteKind}
          text={noteText}
          onTextChange={setNoteText}
          optional
          compact
        />

        <button type="submit" className="tray-submit-btn" disabled={!isValid}>
          Save
        </button>
      </form>
    </BaseTray>
  );
}
