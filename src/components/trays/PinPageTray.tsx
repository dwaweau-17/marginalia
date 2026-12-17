import { useEffect, useState, type FormEvent } from 'react';
import type { Book } from '../../types/marginalia';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';
import { NoteComposer } from './NoteComposer';

interface PinPageTrayProps {
  isOpen: boolean;
  book: Book | undefined;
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
  onClose,
  onSave,
}: PinPageTrayProps) {
  const [pageStr, setPageStr] = useState('');
  const [kind, setKind] = useState<'note' | 'quote'>('note');
  const [text, setText] = useState('');

  useEffect(() => {
    if (isOpen && book) {
      setPageStr(String(Math.max(1, book.currentPage)));
      setKind('note');
      setText('');
    }
  }, [isOpen, book]);

  if (!book) return null;

  const parsedPage = pageStr === '' ? NaN : Number(pageStr);
  const isValid =
    !Number.isNaN(parsedPage) &&
    parsedPage >= 1 &&
    parsedPage <= book.totalPages &&
    text.trim().length > 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSave({
      bookId: book.id,
      page: parsedPage,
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
        <ClearableInput
          id="pin-page-number"
          label="Page"
          hint={`Up to ${book.totalPages}`}
          value={pageStr}
          onChange={setPageStr}
          placeholder={`1–${book.totalPages}`}
          numeric
        />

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
