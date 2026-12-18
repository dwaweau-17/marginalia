import { useEffect, useState, type FormEvent } from 'react';
import type { BookFormat, Provenance } from '../../types/marginalia';
import { addDaysFromToday } from '../../utils/pacing';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';

interface AddBookTrayProps {
  isOpen: boolean;
  initialTitle?: string;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    author: string;
    format: BookFormat;
    totalPages: number;
    currentPage: number;
    provenance: Provenance;
    dueDate?: string;
    targetDate?: string;
  }) => void;
}

const PAGE_PROVENANCES: Provenance[] = [
  'Library Loan',
  'Hardcover',
  'Paperback',
  'E-Reader',
];

const AUDIO_PROVENANCES: Provenance[] = ['Library Loan', 'Audiobook'];

export function AddBookTray({
  isOpen,
  initialTitle = '',
  onClose,
  onSave,
}: AddBookTrayProps) {
  const [format, setFormat] = useState<BookFormat>('pages');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');

  // Print / E-Book page inputs (intentionally blank, no sample numbers)
  const [totalPagesStr, setTotalPagesStr] = useState('');
  const [currentPageStr, setCurrentPageStr] = useState('');

  // Audiobook time inputs (hours + minutes)
  const [totalHrsStr, setTotalHrsStr] = useState('');
  const [totalMinsStr, setTotalMinsStr] = useState('');
  const [curHrsStr, setCurHrsStr] = useState('');
  const [curMinsStr, setCurMinsStr] = useState('');

  const [provenance, setProvenance] = useState<Provenance>('Hardcover');
  const [dueDate, setDueDate] = useState(() => addDaysFromToday(14));
  const [targetDate, setTargetDate] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormat('pages');
      setTitle(initialTitle);
      setAuthor('');
      setTotalPagesStr('');
      setCurrentPageStr('');
      setTotalHrsStr('');
      setTotalMinsStr('');
      setCurHrsStr('');
      setCurMinsStr('');
      setProvenance('Hardcover');
      setDueDate(addDaysFromToday(14));
      setTargetDate('');
    }
  }, [isOpen, initialTitle]);

  const handleFormatChange = (nextFormat: BookFormat) => {
    setFormat(nextFormat);
    if (nextFormat === 'audio') {
      if (provenance !== 'Library Loan') {
        setProvenance('Audiobook');
      }
    } else if (provenance === 'Audiobook') {
      setProvenance('Hardcover');
    }
  };

  const totalUnits =
    format === 'audio'
      ? (totalHrsStr === '' ? 0 : Number(totalHrsStr)) * 60 +
        (totalMinsStr === '' ? 0 : Number(totalMinsStr))
      : totalPagesStr === ''
        ? NaN
        : Number(totalPagesStr);

  const currentUnits =
    format === 'audio'
      ? (curHrsStr === '' ? 0 : Number(curHrsStr)) * 60 +
        (curMinsStr === '' ? 0 : Number(curMinsStr))
      : currentPageStr === ''
        ? 0
        : Number(currentPageStr);

  const isValid =
    title.trim().length > 0 &&
    author.trim().length > 0 &&
    !Number.isNaN(totalUnits) &&
    totalUnits >= 1 &&
    !Number.isNaN(currentUnits) &&
    currentUnits >= 0 &&
    currentUnits <= totalUnits;

  const provenanceChoices =
    format === 'audio' ? AUDIO_PROVENANCES : PAGE_PROVENANCES;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSave({
      title: title.trim(),
      author: author.trim(),
      format,
      totalPages: totalUnits,
      currentPage: currentUnits,
      provenance,
      dueDate: provenance === 'Library Loan' ? dueDate : undefined,
      targetDate:
        provenance !== 'Library Loan' && targetDate ? targetDate : undefined,
    });
    onClose();
  };

  return (
    <BaseTray isOpen={isOpen} title="Add a book" onClose={onClose}>
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        <div className="books-segmented" role="tablist" aria-label="Book format" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <button
            type="button"
            role="tab"
            aria-selected={format === 'pages'}
            className="books-segmented__tab"
            onClick={() => handleFormatChange('pages')}
          >
            Book (pages)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={format === 'audio'}
            className="books-segmented__tab"
            onClick={() => handleFormatChange('audio')}
          >
            Audiobook
          </button>
        </div>

        <ClearableInput
          id="add-book-title"
          label="Title"
          value={title}
          onChange={setTitle}
          focusTrigger={isOpen}
        />

        <ClearableInput
          id="add-book-author"
          label="Author"
          value={author}
          onChange={setAuthor}
        />

        {format === 'pages' ? (
          <div className="tray-grid-2">
            <ClearableInput
              id="add-book-total"
              label="Total pages"
              value={totalPagesStr}
              onChange={setTotalPagesStr}
              numeric
            />
            <ClearableInput
              id="add-book-current"
              label="Current page"
              value={currentPageStr}
              onChange={setCurrentPageStr}
              numeric
            />
          </div>
        ) : (
          <>
            <div className="field-group">
              <span className="field-label">Total length</span>
              <div className="tray-grid-2">
                <ClearableInput
                  id="add-audio-total-hrs"
                  label="Hours"
                  value={totalHrsStr}
                  onChange={setTotalHrsStr}
                  numeric
                />
                <ClearableInput
                  id="add-audio-total-mins"
                  label="Minutes"
                  value={totalMinsStr}
                  onChange={setTotalMinsStr}
                  numeric
                />
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Current position (optional)</span>
              <div className="tray-grid-2">
                <ClearableInput
                  id="add-audio-cur-hrs"
                  label="Hours"
                  value={curHrsStr}
                  onChange={setCurHrsStr}
                  numeric
                />
                <ClearableInput
                  id="add-audio-cur-mins"
                  label="Minutes"
                  value={curMinsStr}
                  onChange={setCurMinsStr}
                  numeric
                />
              </div>
            </div>
          </>
        )}

        <div className="field-group">
          <span className="field-label">Copy</span>
          <div className="tray-chips">
            {provenanceChoices.map((item) => (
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

        {provenance === 'Library Loan' ? (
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
        ) : (
          <div className="field-group">
            <div className="field-label-row">
              <label className="field-label" htmlFor="add-book-target">
                Read by (optional)
              </label>
              {targetDate && (
                <button
                  type="button"
                  className="field-hint"
                  style={{ textDecoration: 'underline' }}
                  onClick={() => setTargetDate('')}
                >
                  Clear
                </button>
              )}
            </div>
            <input
              id="add-book-target"
              type="date"
              className="due-slip__date-input tabular-nums"
              value={targetDate}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Ignore if unsupported
                }
              }}
              onChange={(e) => setTargetDate(e.target.value)}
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
