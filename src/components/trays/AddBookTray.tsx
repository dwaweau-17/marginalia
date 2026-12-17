import { useEffect, useState, type FormEvent } from 'react';
import type { Provenance } from '../../types/marginalia';
import { addDaysFromToday } from '../../utils/pacing';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';

interface AddBookTrayProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    author: string;
    totalPages: number;
    currentPage: number;
    provenance: Provenance;
    dueDate?: string;
  }) => void;
}

const PROVENANCES: Provenance[] = [
  'Library Loan',
  'Hardcover',
  'Paperback',
  'E-Reader',
];

export function AddBookTray({ isOpen, onClose, onSave }: AddBookTrayProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPagesStr, setTotalPagesStr] = useState('');
  const [currentPageStr, setCurrentPageStr] = useState('0');
  const [provenance, setProvenance] = useState<Provenance>('Hardcover');
  const [dueDate, setDueDate] = useState(() => addDaysFromToday(14));

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setAuthor('');
      setTotalPagesStr('');
      setCurrentPageStr('0');
      setProvenance('Hardcover');
      setDueDate(addDaysFromToday(14));
    }
  }, [isOpen]);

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
    onSave({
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
    <BaseTray isOpen={isOpen} title="Add a book" onClose={onClose}>
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        <ClearableInput
          id="add-book-title"
          label="Title"
          value={title}
          onChange={setTitle}
          placeholder="The Dispossessed"
          focusTrigger={isOpen}
        />

        <ClearableInput
          id="add-book-author"
          label="Author"
          value={author}
          onChange={setAuthor}
          placeholder="Ursula K. Le Guin"
        />

        <div className="tray-grid-2">
          <ClearableInput
            id="add-book-total"
            label="Total pages"
            value={totalPagesStr}
            onChange={setTotalPagesStr}
            placeholder="387"
            numeric
          />
          <ClearableInput
            id="add-book-current"
            label="Current page"
            value={currentPageStr}
            onChange={setCurrentPageStr}
            placeholder="0"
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
            <label className="field-label" htmlFor="add-book-due">
              Due date
            </label>
            <input
              id="add-book-due"
              type="date"
              className="due-slip__date-input tabular-nums"
              value={dueDate}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Ignore if unsupported
                }
              }}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        )}

        <button type="submit" className="tray-submit-btn" disabled={!isValid}>
          Add book
        </button>
      </form>
    </BaseTray>
  );
}
