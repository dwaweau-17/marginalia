import { useEffect, useState, type FormEvent } from 'react';
import type { Book } from '../../types/marginalia';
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

  useEffect(() => {
    if (isOpen && book) {
      setToStr('');
      setHrsStr('');
      setMinsStr('');
      setNoteKind('note');
      setNoteText('');
    }
  }, [isOpen, book]);

  if (!book) return null;

  const format = getBookFormat(book);
  const maxUnit = format === 'percent' ? 100 : book.totalPages;

  const parsedTarget =
    format === 'audio'
      ? hrsStr === '' && minsStr === ''
        ? NaN
        : (hrsStr === '' ? 0 : Number(hrsStr)) * 60 +
          (minsStr === '' ? 0 : Number(minsStr))
      : toStr === ''
        ? NaN
        : Number(toStr);

  const isValid =
    !Number.isNaN(parsedTarget) &&
    parsedTarget >= 0 &&
    parsedTarget <= maxUnit;

  const applyQuickDelta = (delta: number) => {
    setToStr(String(Math.min(maxUnit, book.currentPage + delta)));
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
        {format === 'audio' ? (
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
        ) : format === 'percent' ? (
          <>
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

            {!isValid && toStr !== '' && (
              <p className="tray-error">
                Enter a page between 0 and {book.totalPages}.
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
