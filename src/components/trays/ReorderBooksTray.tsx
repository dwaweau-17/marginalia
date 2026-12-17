import type { Book } from '../../types/marginalia';
import { computePacing } from '../../utils/pacing';
import { BaseTray } from './BaseTray';

interface ReorderBooksTrayProps {
  isOpen: boolean;
  books: Book[];
  activeBookId: string;
  onClose: () => void;
  onSelect: (bookId: string) => void;
  onReorder: (bookId: string, direction: 'up' | 'down') => void;
}

export function ReorderBooksTray({
  isOpen,
  books,
  activeBookId,
  onClose,
  onSelect,
  onReorder,
}: ReorderBooksTrayProps) {
  return (
    <BaseTray
      isOpen={isOpen}
      title="Reading order"
      subtitle={`${books.length} ${books.length === 1 ? 'book' : 'books'}`}
      onClose={onClose}
    >
      <div className="reorder-list">
        {books.map((book, idx) => {
          const { percent } = computePacing(book);
          const isCurrent = book.id === activeBookId;
          return (
            <div
              key={book.id}
              className={`reorder-row ${isCurrent ? 'reorder-row--active' : ''}`}
            >
              <button
                type="button"
                className="reorder-row__main"
                onClick={() => {
                  onSelect(book.id);
                  onClose();
                }}
              >
                <span className="reorder-row__index tabular-nums">{idx + 1}</span>
                <span className="reorder-row__info">
                  <span className="reorder-row__title">{book.title}</span>
                  <span className="reorder-row__meta tabular-nums">
                    {book.author} · {percent}%
                  </span>
                </span>
              </button>

              <div className="reorder-row__controls">
                <button
                  type="button"
                  className="reorder-step-btn"
                  disabled={idx === 0}
                  onClick={() => onReorder(book.id, 'up')}
                  aria-label={`Move ${book.title} earlier`}
                  title="Move earlier"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="reorder-step-btn"
                  disabled={idx === books.length - 1}
                  onClick={() => onReorder(book.id, 'down')}
                  aria-label={`Move ${book.title} later`}
                  title="Move later"
                >
                  ↓
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </BaseTray>
  );
}
