import { useEffect, useState, type FormEvent } from 'react';
import type { Book } from '../../types/marginalia';
import { formatDuration, getBookFormat, splitMinutes } from '../../utils/pacing';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';
import { NoteComposer } from './NoteComposer';

interface PinPageTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  presetPercent?: number;
  onClose: () => void;
  onSave: (payload: {
    bookId: string;
    page: number;
    text: string;
    kind: 'quote' | 'note';
  }) => void;
}

export function PinPageTray({
  isOpen,
  book,
  presetPercent,
  onClose,
  onSave,
}: PinPageTrayProps) {
  const [pageStr, setPageStr] = useState('');
  const [hrsStr, setHrsStr] = useState('');
  const [minsStr, setMinsStr] = useState('');
  const [kind, setKind] = useState<'note' | 'quote'>('note');
  const [text, setText] = useState('');

  useEffect(() => {
    if (isOpen && book) {
      const fmt = getBookFormat(book);
      const anchorPos =
        presetPercent !== undefined
          ? fmt === 'percent'
            ? Math.max(0, Math.min(100, Math.round(presetPercent)))
            : Math.round((Math.max(0, Math.min(100, presetPercent)) / 100) * book.totalPages)
          : book.currentPage;

      if (fmt === 'audio') {
        const { hours, minutes } = splitMinutes(anchorPos);
        setHrsStr(String(hours));
        setMinsStr(String(minutes));
        setPageStr('');
      } else if (fmt === 'percent') {
        setPageStr(String(Math.max(0, Math.min(100, anchorPos))));
        setHrsStr('');
        setMinsStr('');
      } else {
        setPageStr(String(Math.max(1, anchorPos)));
        setHrsStr('');
        setMinsStr('');
      }
      setKind('note');
      setText('');
    }
  }, [isOpen, book, presetPercent]);

  if (!book) return null;

  const format = getBookFormat(book);
  const maxPos = format === 'percent' ? 100 : book.totalPages;
  const parsedPos =
    format === 'audio'
      ? hrsStr === '' && minsStr === ''
        ? NaN
        : (hrsStr === '' ? 0 : Number(hrsStr)) * 60 +
          (minsStr === '' ? 0 : Number(minsStr))
      : pageStr === ''
        ? NaN
        : Number(pageStr);

  const minPos = format === 'pages' ? 1 : 0;
  const isValid =
    !Number.isNaN(parsedPos) &&
    parsedPos >= minPos &&
    parsedPos <= maxPos &&
    text.trim().length > 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSave({
      bookId: book.id,
      page: parsedPos,
      text: text.trim(),
      kind,
    });
    onClose();
  };

  return (
    <BaseTray
      isOpen={isOpen}
      title="Pin note"
      subtitle={book.title}
      onClose={onClose}
    >
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        {format === 'audio' ? (
          <div className="field-group">
            <div className="field-label-row">
              <span className="field-label">Timestamp</span>
              <span className="field-hint tabular-nums">
                Up to {formatDuration(book.totalPages)}
              </span>
            </div>
            <div className="tray-grid-2">
              <ClearableInput
                id="pin-audio-hrs"
                label="Hours"
                value={hrsStr}
                onChange={setHrsStr}
                numeric
              />
              <ClearableInput
                id="pin-audio-mins"
                label="Minutes"
                value={minsStr}
                onChange={setMinsStr}
                numeric
              />
            </div>
          </div>
        ) : format === 'percent' ? (
          <ClearableInput
            id="pin-percent-number"
            label="Percent (%)"
            hint="0 to 100"
            value={pageStr}
            onChange={setPageStr}
            numeric
          />
        ) : (
          <ClearableInput
            id="pin-page-number"
            label="Page"
            hint={`Up to ${book.totalPages}`}
            value={pageStr}
            onChange={setPageStr}
            numeric
          />
        )}

        <NoteComposer
          id="pin-margin-text"
          kind={kind}
          onKindChange={setKind}
          text={text}
          onTextChange={setText}
          focusTrigger={isOpen}
        />

        <button type="submit" className="tray-submit-btn" disabled={!isValid}>
          Save note
        </button>
      </form>
    </BaseTray>
  );
}
