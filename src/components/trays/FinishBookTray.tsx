import { useEffect, useState, type FormEvent } from 'react';
import type { Book } from '../../types/marginalia';
import { BookCoverThumb, resolveBookCoverSrc } from '../common/BookCoverThumb';
import { BaseTray } from './BaseTray';

interface FinishBookTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  noteCount: number;
  onClose: () => void;
  onSaveImpression: (bookId: string, impression: string) => void;
  onOpenFolio: (bookId: string) => void;
}

export function FinishBookTray({
  isOpen,
  book,
  noteCount,
  onClose,
  onSaveImpression,
  onOpenFolio,
}: FinishBookTrayProps) {
  const [impression, setImpression] = useState('');

  useEffect(() => {
    if (isOpen && book) {
      setImpression(book.finalImpression ?? '');
    }
  }, [isOpen, book]);

  if (!book) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveImpression(book.id, impression);
    onClose();
  };

  return (
    <BaseTray
      isOpen={isOpen}
      title="Finished"
      subtitle={book.title}
      onClose={onClose}
    >
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        <div className="folio-hero">
          <BookCoverThumb
            title={book.title}
            coverTone={book.coverTone}
            coverSrc={resolveBookCoverSrc(book)}
            size="md"
          />
          <div className="folio-hero__info">
            <h3 className="tbr-item__title" style={{ margin: 0 }}>
              {book.title}
            </h3>
            <p className="tbr-item__meta" style={{ margin: '2px 0 0' }}>
              {book.author}
            </p>
            <span className="copy-badge tabular-nums" style={{ width: 'fit-content', marginTop: '6px' }}>
              {noteCount} {noteCount === 1 ? 'note saved' : 'notes saved'}
            </span>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="finish-book-impression">
            Closing thought (optional)
          </label>
          <textarea
            id="finish-book-impression"
            className="field-textarea field-textarea--script field-textarea--compact"
            value={impression}
            onChange={(e) => setImpression(e.target.value)}
            placeholder="A line or feeling to remember from this book…"
          />
        </div>

        <button type="submit" className="tray-submit-btn">
          Done
        </button>

        {noteCount > 0 && (
          <button
            type="button"
            className="tray-outline-btn"
            style={{ width: '100%' }}
            onClick={() => {
              if (impression.trim()) {
                onSaveImpression(book.id, impression);
              }
              onOpenFolio(book.id);
            }}
          >
            Look back at your {noteCount} {noteCount === 1 ? 'note' : 'notes'}
          </button>
        )}
      </form>
    </BaseTray>
  );
}
