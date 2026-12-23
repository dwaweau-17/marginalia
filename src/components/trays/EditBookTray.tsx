import { useEffect, useState, type FormEvent } from 'react';
import type { Book, BookFormat, CoverMode, CoverTone, Provenance } from '../../types/marginalia';
import type { EditBookInput } from '../../hooks/useMarginaliaStore';
import {
  addDaysFromToday,
  dateInputToIso,
  getBookFormat,
  isoToDateInput,
  splitMinutes,
} from '../../utils/pacing';
import { BookCoverThumb } from '../common/BookCoverThumb';
import { CoverPicker } from '../common/CoverPicker';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';

interface EditBookTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  noteCount?: number;
  onClose: () => void;
  onSave: (bookId: string, payload: EditBookInput) => void;
  onMarkFinished: (bookId: string) => void;
  onPause: (bookId: string) => void;
  onMarkDnf: (bookId: string) => void;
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
  noteCount = 0,
  onClose,
  onSave,
  onMarkFinished,
  onPause,
  onMarkDnf,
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
  const [currentPctStr, setCurrentPctStr] = useState('');
  const [provenance, setProvenance] = useState<Provenance | undefined>(undefined);
  const [dueDate, setDueDate] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [startedDate, setStartedDate] = useState('');
  const [finishedDate, setFinishedDate] = useState('');
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const [coverMode, setCoverMode] = useState<CoverMode>('cloth');
  const [coverUrl, setCoverUrl] = useState<string | undefined>(undefined);
  const [customCoverDataUrl, setCustomCoverDataUrl] = useState<string | undefined>(undefined);
  const [coverTone, setCoverTone] = useState<CoverTone>('slate');
  const [showCoverOptions, setShowCoverOptions] = useState(false);
  const [editionPageChips, setEditionPageChips] = useState<number[]>([]);
  const [editionPageNote, setEditionPageNote] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && book) {
      const fmt = getBookFormat(book);
      setFormat(fmt);
      setTitle(book.title);
      setAuthor(book.author);
      if (fmt === 'audio') {
        const tot = splitMinutes(book.totalPages);
        const cur = splitMinutes(book.currentPage);
        setTotalHrsStr(tot.hours > 0 ? String(tot.hours) : '');
        setTotalMinsStr(tot.minutes > 0 ? String(tot.minutes) : '');
        setCurHrsStr(cur.hours > 0 ? String(cur.hours) : '');
        setCurMinsStr(cur.minutes > 0 ? String(cur.minutes) : '');
        setTotalPagesStr('');
        setCurrentPageStr('');
        setCurrentPctStr('');
      } else if (fmt === 'percent') {
        setCurrentPctStr(String(book.currentPage));
        setTotalPagesStr('');
        setCurrentPageStr('');
        setTotalHrsStr('');
        setTotalMinsStr('');
        setCurHrsStr('');
        setCurMinsStr('');
      } else {
        setTotalPagesStr(String(book.totalPages));
        setCurrentPageStr(String(book.currentPage));
        setTotalHrsStr('');
        setTotalMinsStr('');
        setCurHrsStr('');
        setCurMinsStr('');
        setCurrentPctStr('');
      }
      setProvenance(book.provenance);
      setDueDate(book.dueDate ?? addDaysFromToday(14));
      setTargetDate(book.targetDate ?? '');
      setStartedDate(isoToDateInput(book.startedAt));
      setFinishedDate(isoToDateInput(book.finishedAt));
      setConfirmingRemove(false);
      setCoverUrl(book.coverUrl);
      setCustomCoverDataUrl(book.customCoverDataUrl);
      setCoverTone(book.coverTone);
      setCoverMode(
        book.coverMode ??
          (book.customCoverDataUrl ? 'upload' : book.coverUrl ? 'catalog' : 'cloth')
      );
      setShowCoverOptions(false);
      setEditionPageChips([]);
      setEditionPageNote(null);
    }
  }, [isOpen, book]);

  if (!book) return null;

  const handleFormatChange = (nextFormat: BookFormat) => {
    if (nextFormat === format) return;
    const prevTotal = format === 'percent' ? 100 : Math.max(1, book.totalPages);
    const prevPct = Math.round((book.currentPage / prevTotal) * 100);

    setFormat(nextFormat);
    if (nextFormat === 'audio') {
      if (provenance && provenance !== 'Library Loan') setProvenance('Audiobook');
    } else if (nextFormat === 'percent') {
      setCurrentPctStr(String(prevPct));
      if (provenance === 'Audiobook') setProvenance(undefined);
    } else {
      if (provenance === 'Audiobook') setProvenance(undefined);
      if (!totalPagesStr && book.format !== 'percent') {
        setTotalPagesStr(String(book.totalPages));
      }
    }
  };

  const totalUnits =
    format === 'percent'
      ? 100
      : format === 'audio'
        ? (totalHrsStr === '' ? 0 : Number(totalHrsStr)) * 60 +
          (totalMinsStr === '' ? 0 : Number(totalMinsStr))
        : totalPagesStr === ''
          ? NaN
          : Number(totalPagesStr);

  const currentUnits =
    format === 'percent'
      ? currentPctStr === ''
        ? 0
        : Number(currentPctStr)
      : format === 'audio'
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

  const previewCoverSrc =
    coverMode === 'upload'
      ? customCoverDataUrl
      : coverMode === 'catalog'
        ? coverUrl
        : null;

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
      lengthVerified: true,
      dueDate: provenance === 'Library Loan' ? dueDate : undefined,
      targetDate:
        provenance !== 'Library Loan' && targetDate ? targetDate : undefined,
      coverMode,
      coverUrl,
      customCoverDataUrl,
      coverTone,
      startedAt: startedDate ? dateInputToIso(startedDate) : undefined,
      finishedAt:
        book.status === 'finished' && finishedDate
          ? dateInputToIso(finishedDate)
          : undefined,
    });
    onClose();
  };

  return (
    <BaseTray isOpen={isOpen} title="Edit book" onClose={onClose}>
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        {/* Full-row clickable cover disclosure */}
        <button
          type="button"
          className="cover-summary-row cover-summary-row--btn"
          aria-expanded={showCoverOptions}
          onClick={() => setShowCoverOptions((v) => !v)}
        >
          <BookCoverThumb
            title={title || book.title}
            coverTone={coverTone}
            coverSrc={previewCoverSrc}
            size="md"
          />
          <span className="cover-summary-row__text">
            <span className="field-label">Cover</span>
            <span className="field-hint">
              {coverMode === 'upload' && customCoverDataUrl
                ? 'Your photo (device only)'
                : coverMode === 'catalog' && coverUrl
                  ? 'Edition cover art'
                  : 'Plain cloth color'}
            </span>
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`disclosure-chevron ${showCoverOptions ? 'disclosure-chevron--open' : ''}`}
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>

        {showCoverOptions && (
          <CoverPicker
            title={title}
            author={author}
            workKey={book.workKey}
            coverMode={coverMode}
            coverUrl={coverUrl}
            customCoverDataUrl={customCoverDataUrl}
            coverTone={coverTone}
            onChangeMode={setCoverMode}
            onSelectCoverUrl={(url, edPages) => {
              setCoverUrl(url);
              setCoverMode('catalog');
              if (edPages && format === 'pages') {
                setTotalPagesStr(String(edPages));
                setEditionPageNote(`Updated to ${edPages} pp from edition`);
              }
            }}
            onEditionsLoaded={(editions) => {
              const uniquePages = Array.from(
                new Set(
                  editions
                    .map((e) => e.pages)
                    .filter((p): p is number => typeof p === 'number' && p >= 10)
                )
              )
                .sort((a, b) => a - b)
                .slice(0, 6);
              setEditionPageChips(uniquePages);
            }}
            onUploadCover={(dataUrl) => setCustomCoverDataUrl(dataUrl)}
            onClearUpload={() => {
              setCustomCoverDataUrl(undefined);
              setCoverMode(coverUrl ? 'catalog' : 'cloth');
            }}
            onSelectTone={(tone) => {
              setCoverTone(tone);
              setCoverMode('cloth');
            }}
          />
        )}

        <div className="field-group">
          <span className="field-label">Track by</span>
          <div
            className="books-segmented"
            role="tablist"
            aria-label="Tracking format"
            style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={format === 'pages'}
              className="books-segmented__tab"
              onClick={() => handleFormatChange('pages')}
            >
              Pages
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
            <button
              type="button"
              role="tab"
              aria-selected={format === 'percent'}
              className="books-segmented__tab"
              onClick={() => handleFormatChange('percent')}
            >
              Percent %
            </button>
          </div>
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
          <div className="field-group" style={{ gap: '8px' }}>
            <div className="tray-grid-2">
              <ClearableInput
                id="edit-book-total"
                label="Total pages"
                value={totalPagesStr}
                onChange={(v) => {
                  setTotalPagesStr(v);
                  setEditionPageNote(null);
                }}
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
            {editionPageNote && <span className="field-hint">{editionPageNote}</span>}
            {editionPageChips.length > 0 && (
              <div className="tray-chips" aria-label="Edition page counts">
                {editionPageChips.map((pp) => (
                  <button
                    key={pp}
                    type="button"
                    className={`tray-chip tabular-nums ${
                      totalPagesStr === String(pp) ? 'tray-chip--active' : ''
                    }`}
                    onClick={() => {
                      setTotalPagesStr(String(pp));
                      setEditionPageNote(null);
                    }}
                  >
                    {pp} pp
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : format === 'audio' ? (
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
        ) : (
          <ClearableInput
            id="edit-book-pct"
            label="Current percent (0–100)"
            value={currentPctStr}
            onChange={setCurrentPctStr}
            numeric
          />
        )}

        <div className="field-group">
          <div className="field-label-row">
            <span className="field-label">Copy type (optional)</span>
            {provenance && (
              <button
                type="button"
                className="field-hint"
                style={{ textDecoration: 'underline' }}
                onClick={() => setProvenance(undefined)}
              >
                Clear
              </button>
            )}
          </div>
          <div className="tray-chips">
            {provenanceChoices.map((item) => (
              <button
                key={item}
                type="button"
                className={`tray-chip ${provenance === item ? 'tray-chip--active' : ''}`}
                onClick={() =>
                  setProvenance((cur) => (cur === item ? undefined : item))
                }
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

        {book.status !== 'tbr' && (
          <div className={book.status === 'finished' ? 'tray-grid-2' : 'field-group'}>
            <div className="field-group">
              <label className="field-label" htmlFor="edit-book-started">
                Date started
              </label>
              <input
                id="edit-book-started"
                type="date"
                className="due-slip__date-input tabular-nums"
                value={startedDate}
                onClick={(e) => {
                  try {
                    e.currentTarget.showPicker?.();
                  } catch {
                    // Ignore
                  }
                }}
                onChange={(e) => setStartedDate(e.target.value)}
              />
            </div>

            {book.status === 'finished' && (
              <div className="field-group">
                <label className="field-label" htmlFor="edit-book-finished">
                  Date finished
                </label>
                <input
                  id="edit-book-finished"
                  type="date"
                  className="due-slip__date-input tabular-nums"
                  value={finishedDate}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {
                      // Ignore
                    }
                  }}
                  onChange={(e) => setFinishedDate(e.target.value)}
                />
              </div>
            )}
          </div>
        )}

        <button type="submit" className="tray-submit-btn" disabled={!isValid}>
          Save changes
        </button>

        {/* Clean status actions separated from destructive remove */}
        {book.status !== 'finished' && (
          <div className="edit-status-actions">
            <button
              type="button"
              className="tray-outline-btn"
              onClick={() => onMarkFinished(book.id)}
            >
              Mark finished
            </button>
            {book.status === 'reading' && (
              <button
                type="button"
                className="tray-outline-btn"
                onClick={() => {
                  onPause(book.id);
                  onClose();
                }}
              >
                {book.provenance === 'Library Loan' ? 'Pause loan' : 'Pause'}
              </button>
            )}
            {book.status !== 'dnf' && (
              <button
                type="button"
                className="tray-outline-btn"
                onClick={() => {
                  onMarkDnf(book.id);
                  onClose();
                }}
              >
                Did not finish
              </button>
            )}
          </div>
        )}

        <div className="edit-danger-footer">
          {confirmingRemove ? (
            <div className="edit-danger-confirm" role="alert">
              <span className="edit-danger-confirm__text">
                Remove “{book.title}”
                {noteCount > 0
                  ? ` and ${noteCount} ${noteCount === 1 ? 'note' : 'notes'}`
                  : ''}
                ?
              </span>
              <div className="edit-danger-confirm__btns">
                <button
                  type="button"
                  className="tray-outline-btn"
                  style={{ height: '34px', flex: 'none', padding: '0 12px' }}
                  onClick={() => setConfirmingRemove(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="tray-danger-btn"
                  style={{ height: '34px', padding: '0 14px' }}
                  onClick={() => {
                    onDelete(book.id);
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="tray-danger-icon-btn"
              onClick={() => setConfirmingRemove(true)}
              aria-label={`Remove ${book.title}`}
              title="Remove book"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
              </svg>
            </button>
          )}
        </div>
      </form>
    </BaseTray>
  );
}
