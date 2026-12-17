import { useEffect, useState, type FormEvent } from 'react';
import type { Book } from '../../types/marginalia';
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
  }) => void;
}

export function LogSessionTray({
  isOpen,
  book,
  onClose,
  onSave,
}: LogSessionTrayProps) {
  const [toStr, setToStr] = useState('');
  const [noteKind, setNoteKind] = useState<'note' | 'quote'>('note');
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    if (isOpen && book) {
      setToStr('');
      setNoteKind('note');
      setNoteText('');
    }
  }, [isOpen, book]);

  if (!book) return null;

  const parsedTo = toStr === '' ? NaN : Number(toStr);
  const isValid =
    !Number.isNaN(parsedTo) && parsedTo >= 0 && parsedTo <= book.totalPages;

  const applyQuickDelta = (delta: number) => {
    setToStr(String(Math.min(book.totalPages, book.currentPage + delta)));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSave({
      bookId: book.id,
      toPage: parsedTo,
      noteText: noteText.trim() || undefined,
      noteKind,
    });
    onClose();
  };

  return (
    <BaseTray
      isOpen={isOpen}
      title="Log session"
      subtitle={book.title}
      onClose={onClose}
    >
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        <ClearableInput
          id="log-to-page"
          label="To page"
          hint={`Now on p. ${book.currentPage} of ${book.totalPages}`}
          value={toStr}
          onChange={setToStr}
          placeholder={`Page number (up to ${book.totalPages})`}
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
