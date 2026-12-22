import { useEffect, useState, type FormEvent } from 'react';
import type { Book, BookFormat } from '../../types/marginalia';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';

interface VerifyLengthTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  contextLabel?: string;
  onClose: () => void;
  onConfirmLength: (bookId: string, format: BookFormat, totalPages: number) => void;
}

export function VerifyLengthTray({
  isOpen,
  book,
  contextLabel,
  onClose,
  onConfirmLength,
}: VerifyLengthTrayProps) {
  const [pagesStr, setPagesStr] = useState('');

  useEffect(() => {
    if (isOpen && book) {
      setPagesStr(String(book.totalPages));
    }
  }, [isOpen, book]);

  if (!book) return null;

  const parsed = pagesStr.trim() === '' ? NaN : Number(pagesStr);
  const isValid = !Number.isNaN(parsed) && parsed >= 10;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onConfirmLength(book.id, 'pages', Math.round(parsed));
    onClose();
  };

  return (
    <BaseTray
      isOpen={isOpen}
      title="Check your edition’s pages"
      subtitle={book.title}
      onClose={onClose}
    >
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        <p className="catalog-info-desc">
          {contextLabel ??
            'Shared notes unlock by percentage. Matching your copy’s last numbered story page keeps future notes from unlocking too early.'}
        </p>

        <ClearableInput
          id="verify-last-page"
          label="Last numbered page in your copy"
          value={pagesStr}
          onChange={setPagesStr}
          numeric
          focusTrigger={isOpen}
        />

        <button type="submit" className="tray-submit-btn" disabled={!isValid}>
          Looks right
        </button>

        <button
          type="button"
          className="tray-outline-btn"
          style={{ width: '100%', flex: 'none' }}
          onClick={() => {
            onConfirmLength(book.id, 'percent', 100);
            onClose();
          }}
        >
          Track by % instead
        </button>
      </form>
    </BaseTray>
  );
}
