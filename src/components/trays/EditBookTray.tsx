import { useEffect, useState, type FormEvent } from 'react';
import type { Book, Provenance } from '../../types/marginalia';
import { addDaysFromToday } from '../../utils/pacing';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';

interface EditBookTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  onClose: () => void;
  onSave: (
    bookId: string,
    payload: {
      title: string;
      author: string;
      totalPages: number;
      currentPage: number;
      provenance: Provenance;
      dueDate?: string;
    }
  ) => void;
  onPause: (bookId: string) => void;
  onDelete: (bookId: string) => void;
}

const PROVENANCES: Provenance[] = [
  'Library Loan',
  'Hardcover',
  'Paperback',
  'E-Reader',
];

export function EditBookTray({
  isOpen,
  book,
  onClose,
  onSave,
  onPause,
  onDelete,
}: EditBookTrayProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPagesStr, setTotalPagesStr] = useState('');
  const [currentPageStr, setCurrentPageStr] = useState('');
  const [provenance, setProvenance] = useState<Provenance>('Hardcover');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (isOpen && book) {
      setTitle(book.title);
      setAuthor(book.author);
      setTotalPagesStr(String(book.totalPages));
      setCurrentPageStr(String(book.currentPage));
      setProvenance(book.provenance);
      setDueDate(book.dueDate ?? addDaysFromToday(14));
    }
  }, [isOpen, book]);

  if (!book) return null;

  const parsedTotal = totalPagesStr === '' ? NaN : Number(totalPagesStr);
  const parsedCurrent = currentPageStr === '' ? 0 : Number(currentPageStr);
  const isValid =
    title.trim().length > 0 &&
    author.trim().length > 0 &&
    !Number.isNaN(parsedTotal) &&
    parsedTotal >= 1 &&
    !Number.isNaN(parsedCurrent) &&
    parsedCurrent >= 0 &&
    parsedCurrent <= parsedTotal;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSave(book.id, {
      title: title.trim(),
      author: author.trim(),
      totalPages: parsedTotal,
      currentPage: parsedCurrent,
      provenance,
      dueDate: provenance === 'Library Loan' ? dueDate : undefined,
    });
    onClose();
  };

  return (
    <BaseTray isOpen={isOpen} title="Edit book" onClose={onClose}>
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        <ClearableInput
          id="edit-book-title"
          label="Title"
          value={title}
          onChange={setTitle}
        />

        <ClearableInput
          id="edit-book-author"
          label="Author"
          value={author}
          onChange={setAuthor}
        />

        <div className="tray-grid-2">
          <ClearableInput
            id="edit-book-total"
            label="Total pages"
            value={totalPagesStr}
            onChange={setTotalPagesStr}
            numeric
          />
          <ClearableInput
            id="edit-book-current"
            label="Current page"
            value={currentPageStr}
            onChange={setCurrentPageStr}
            numeric
          />
        </div>

        <div className="field-group">
          <span className="field-label">Copy</span>
          <div className="tray-chips">
            {PROVENANCES.map((item) => (
              <button
                key={item}
                type="button"
                className={`tray-chip ${provenance === item ? 'tray-chip--active' : ''}`}
                onClick={() => setProvenance(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {provenance === 'Library Loan' && (
          <div className="field-group">
            <label className="field-label" htmlFor="edit-book-due">
              Due date
            </label>
            <input
              id="edit-book-due"
              type="date"
              className="due-slip__date-input tabular-nums"
              value={dueDate}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Ignore
                }
              }}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        )}

        <button type="submit" className="tray-submit-btn" disabled={!isValid}>
          Save changes
        </button>

        <div className="tray-secondary-actions">
          <button
            type="button"
            className="tray-outline-btn"
            onClick={() => {
              onPause(book.id);
              onClose();
            }}
          >
            {book.provenance === 'Library Loan'
              ? 'Pause loan (keep place)'
              : 'Pause reading'}
          </button>
          <button
            type="button"
            className="tray-danger-btn"
            onClick={() => {
              onDelete(book.id);
              onClose();
            }}
          >
            Remove
          </button>
        </div>
      </form>
    </BaseTray>
  );
}
