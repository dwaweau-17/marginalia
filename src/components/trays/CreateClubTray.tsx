import { useEffect, useState, type FormEvent } from 'react';
import type { Book } from '../../types/marginalia';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';

interface CreateClubTrayProps {
  isOpen: boolean;
  books: Book[];
  onClose: () => void;
  onSave: (payload: { name: string; bookId: string }) => void;
}

export function CreateClubTray({
  isOpen,
  books,
  onClose,
  onSave,
}: CreateClubTrayProps) {
  const [name, setName] = useState('');
  const [bookId, setBookId] = useState('');

  const selectableBooks = books.filter((b) => b.status !== 'finished');

  useEffect(() => {
    if (isOpen) {
      setName('');
      setBookId(selectableBooks[0]?.id ?? books[0]?.id ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const isValid = name.trim().length > 0 && Boolean(bookId);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSave({ name: name.trim(), bookId });
    onClose();
  };

  return (
    <BaseTray isOpen={isOpen} title="New club" onClose={onClose}>
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        <ClearableInput
          id="club-name-input"
          label="Club name"
          value={name}
          onChange={setName}
          placeholder="Sunday Paperback Club"
          focusTrigger={isOpen}
        />

        <div className="field-group">
          <label className="field-label" htmlFor="club-book-select">
            Current book
          </label>
          <select
            id="club-book-select"
            className="field-input"
            value={bookId}
            onChange={(e) => setBookId(e.target.value)}
          >
            {(selectableBooks.length > 0 ? selectableBooks : books).map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} — {b.author}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="tray-submit-btn" disabled={!isValid}>
          Create club
        </button>
      </form>
    </BaseTray>
  );
}
