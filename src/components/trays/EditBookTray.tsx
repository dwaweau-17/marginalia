import { useEffect, useState, type FormEvent } from 'react';
import type { Book, BookFormat, Provenance } from '../../types/marginalia';
import { addDaysFromToday, isAudioBook, splitMinutes } from '../../utils/pacing';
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
      format: BookFormat;
      totalPages: number;
      currentPage: number;
      provenance: Provenance;
      dueDate?: string;
      targetDate?: string;
    }
  ) => void;
  onPause: (bookId: string) => void;
  onDelete: (bookId: string) => void;
}

const PAGE_PROVENANCES: Provenance[] = [
  'Library Loan',
  'Hardcover',
  'Paperback',
  'E-Reader',
];

const AUDIO_PROVENANCES: Provenance[] = ['Library Loan', 'Audiobook'];

export function EditBookTray({
  isOpen,
  book,
  onClose,
  onSave,
  onPause,
  onDelete,
}: EditBookTrayProps) {
  const [format, setFormat] = useState<BookFormat>('pages');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPagesStr, setTotalPagesStr] = useState('');
  const [currentPageStr, setCurrentPageStr] = useState('');
  const [totalHrsStr, setTotalHrsStr] = useState('');
  const [totalMinsStr, setTotalMinsStr] = useState('');
  const [curHrsStr, setCurHrsStr] = useState('');
  const [curMinsStr, setCurMinsStr] = useState('');
  const [provenance, setProvenance] = useState<Provenance>('Hardcover');
  const [dueDate, setDueDate] = useState('');
  const [targetDate, setTargetDate] = useState('');

  useEffect(() => {
    if (isOpen && book) {
      const audio = isAudioBook(book);
      setFormat(audio ? 'audio' : 'pages');
      setTitle(book.title);
      setAuthor(book.author);
      if (audio) {
        const tot = splitMinutes(book.totalPages);
        const cur = splitMinutes(book.currentPage);
        setTotalHrsStr(tot.hours > 0 ? String(tot.hours) : '');
        setTotalMinsStr(tot.minutes > 0 ? String(tot.minutes) : '');
        setCurHrsStr(cur.hours > 0 ? String(cur.hours) : '');
        setCurMinsStr(cur.minutes > 0 ? String(cur.minutes) : '');
        setTotalPagesStr('');
        setCurrentPageStr('');
      } else {
        setTotalPagesStr(String(book.totalPages));
        setCurrentPageStr(String(book.currentPage));
        setTotalHrsStr('');
        setTotalMinsStr('');
        setCurHrsStr('');
        setCurMinsStr('');
      }
      setProvenance(book.provenance);
      setDueDate(book.dueDate ?? addDaysFromToday(14));
      setTargetDate(book.targetDate ?? '');
    }
  }, [isOpen, book]);

  if (!book) return null;

  const handleFormatChange = (nextFormat: BookFormat) => {
    setFormat(nextFormat);
    if (nextFormat === 'audio') {
      if (provenance !== 'Library Loan') setProvenance('Audiobook');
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
    onSave(book.id, {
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
    <BaseTray isOpen={isOpen} title="Edit book" onClose={onClose}>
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

        {format === 'pages' ? (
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
        ) : (
          <>
            <div className="field-group">
              <span className="field-label">Total length</span>
              <div className="tray-grid-2">
                <ClearableInput
                  id="edit-audio-total-hrs"
                  label="Hours"
                  value={totalHrsStr}
                  onChange={setTotalHrsStr}
                  numeric
                />
                <ClearableInput
                  id="edit-audio-total-mins"
                  label="Minutes"
                  value={totalMinsStr}
                  onChange={setTotalMinsStr}
                  numeric
                />
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Current position</span>
              <div className="tray-grid-2">
                <ClearableInput
                  id="edit-audio-cur-hrs"
                  label="Hours"
                  value={curHrsStr}
                  onChange={setCurHrsStr}
                  numeric
                />
                <ClearableInput
                  id="edit-audio-cur-mins"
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
        ) : (
          <div className="field-group">
            <div className="field-label-row">
              <label className="field-label" htmlFor="edit-book-target">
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
              id="edit-book-target"
              type="date"
              className="due-slip__date-input tabular-nums"
              value={targetDate}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Ignore
                }
              }}
              onChange={(e) => setTargetDate(e.target.value)}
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
