import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { BookStatus, UserShelf } from '../../types/marginalia';
import { BaseTray } from './BaseTray';

interface ShelfPickerTrayProps {
  isOpen: boolean;
  bookTitle: string;
  mode: 'add' | 'edit';
  initialStatus: BookStatus;
  initialShelfIds: string[];
  shelves: UserShelf[];
  submitLabel?: string;
  onClose: () => void;
  onCreateShelf: (name: string) => UserShelf | null;
  onConfirm: (status: BookStatus, shelfIds: string[]) => void;
}

const CORE_STATUSES: { status: BookStatus; label: string; sub: string }[] = [
  { status: 'tbr', label: 'Up Next', sub: 'Save to read later' },
  { status: 'reading', label: 'Reading', sub: 'Currently active' },
  { status: 'finished', label: 'Finished', sub: 'Completed books' },
  { status: 'dnf', label: 'Did Not Finish', sub: 'Set aside without losing notes' },
];

export function ShelfPickerTray({
  isOpen,
  bookTitle,
  mode,
  initialStatus,
  initialShelfIds,
  shelves,
  submitLabel = 'Save',
  onClose,
  onCreateShelf,
  onConfirm,
}: ShelfPickerTrayProps) {
  const [status, setStatus] = useState<BookStatus>(initialStatus);
  const [selectedShelfIds, setSelectedShelfIds] = useState<string[]>(initialShelfIds);
  const [filter, setFilter] = useState('');
  const [newShelfName, setNewShelfName] = useState('');
  const wasOpenRef = useRef(false);

  // Initialize selection only when the tray opens (not on parent re-renders when adding a tag)
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setStatus(initialStatus);
      setSelectedShelfIds(initialShelfIds);
      setFilter('');
      setNewShelfName('');
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialStatus, initialShelfIds]);

  const statusChoices = useMemo(() => {
    if (
      mode === 'edit' &&
      (initialStatus === 'reading' || initialStatus === 'paused')
    ) {
      return [
        { status: 'reading' as BookStatus, label: 'Reading', sub: 'Currently active' },
        {
          status: 'paused' as BookStatus,
          label: 'Paused',
          sub: 'Shown in Up Next with your progress saved',
        },
        { status: 'tbr' as BookStatus, label: 'Up Next', sub: 'Save to read later' },
        { status: 'finished' as BookStatus, label: 'Finished', sub: 'Completed books' },
        {
          status: 'dnf' as BookStatus,
          label: 'Did Not Finish',
          sub: 'Set aside without losing notes',
        },
      ];
    }
    return CORE_STATUSES;
  }, [mode, initialStatus]);

  const filteredCustomShelves = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return shelves;
    return shelves.filter((s) => s.name.toLowerCase().includes(q));
  }, [shelves, filter]);

  const toggleCustomShelf = (id: string) => {
    setSelectedShelfIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddNewShelf = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newShelfName.trim();
    if (!trimmed) return;
    const created = onCreateShelf(trimmed);
    if (created) {
      setSelectedShelfIds((prev) =>
        prev.includes(created.id) ? prev : [...prev, created.id]
      );
    }
    setNewShelfName('');
  };

  return (
    <BaseTray
      isOpen={isOpen}
      title={mode === 'add' ? 'Add to library' : 'Status & tags'}
      subtitle={bookTitle}
      onClose={onClose}
    >
      <div className="shelf-picker">
        <div className="field-group">
          <span className="field-label">Reading status</span>
          <div className="shelf-picker__list" role="radiogroup" aria-label="Reading status">
            {statusChoices.map((item) => {
              const selected = status === item.status;
              return (
                <button
                  key={item.status}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`shelf-picker__row ${selected ? 'shelf-picker__row--active' : ''}`}
                  onClick={() => setStatus(item.status)}
                >
                  <span className="shelf-picker__row-text">
                    <span className="shelf-picker__row-title">{item.label}</span>
                    <span className="shelf-picker__row-sub">{item.sub}</span>
                  </span>
                  <span className="shelf-picker__check" aria-hidden="true">
                    {selected && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="field-group">
          <div className="field-label-row">
            <span className="field-label">Tags (optional)</span>
            {shelves.length > 0 && (
              <span className="field-hint tabular-nums">{shelves.length}</span>
            )}
          </div>

          {shelves.length >= 6 && (
            <input
              type="text"
              className="folio-mini-search"
              style={{ height: '38px', width: '100%' }}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter tags…"
              aria-label="Filter tags"
            />
          )}

          {filteredCustomShelves.length > 0 && (
            <div className="shelf-picker__list shelf-picker__list--scroll">
              {filteredCustomShelves.map((shelf) => {
                const checked = selectedShelfIds.includes(shelf.id);
                return (
                  <button
                    key={shelf.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    className={`shelf-picker__row ${checked ? 'shelf-picker__row--active' : ''}`}
                    onClick={() => toggleCustomShelf(shelf.id)}
                  >
                    <span className="shelf-picker__row-title">{shelf.name}</span>
                    <span className="shelf-picker__check" aria-hidden="true">
                      {checked && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <form className="shelf-add-form" onSubmit={handleAddNewShelf}>
            <input
              type="text"
              className="field-input"
              style={{ height: '38px', fontSize: '0.85rem' }}
              value={newShelfName}
              onChange={(e) => setNewShelfName(e.target.value)}
              placeholder="+ Create a new tag (e.g. Fantasy, Favorites)…"
              aria-label="Create a new tag"
            />
            <button
              type="submit"
              className="profile-card__save-btn"
              style={{ height: '38px', padding: '0 14px' }}
              disabled={!newShelfName.trim()}
            >
              Add
            </button>
          </form>
        </div>

        <button
          type="button"
          className="tray-submit-btn"
          onClick={() => {
            onConfirm(status, selectedShelfIds);
          }}
        >
          {submitLabel}
        </button>
      </div>
    </BaseTray>
  );
}
