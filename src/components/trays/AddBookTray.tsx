import { useEffect, useState, type FormEvent } from 'react';
import type {
  BookFormat,
  CoverMode,
  CoverTone,
  Provenance,
  UserShelf,
} from '../../types/marginalia';
import type { AddBookInput } from '../../hooks/useMarginaliaStore';
import type { CatalogBook } from '../../utils/catalog';
import { addDaysFromToday } from '../../utils/pacing';
import { BookCoverThumb } from '../common/BookCoverThumb';
import { CoverPicker } from '../common/CoverPicker';
import { BaseTray } from './BaseTray';
import { ClearableInput } from './ClearableField';

interface AddBookTrayProps {
  isOpen: boolean;
  initialTitle?: string;
  initialCatalogBook?: CatalogBook | null;
  shelves: UserShelf[];
  onClose: () => void;
  onSave: (payload: AddBookInput) => void;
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
  initialCatalogBook = null,
  shelves,
  onClose,
  onSave,
}: AddBookTrayProps) {
  const [initialStatus, setInitialStatus] = useState<'reading' | 'tbr' | 'finished'>('reading');
  const [selectedShelfIds, setSelectedShelfIds] = useState<string[]>([]);
  const [format, setFormat] = useState<BookFormat>('pages');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');

  // Optional length inputs (if left blank in pages mode, defaults cleanly to % tracking!)
  const [totalPagesStr, setTotalPagesStr] = useState('');
  const [currentPageStr, setCurrentPageStr] = useState('');
  const [editionPageChips, setEditionPageChips] = useState<number[]>([]);

  // Audiobook time inputs
  const [totalHrsStr, setTotalHrsStr] = useState('');
  const [totalMinsStr, setTotalMinsStr] = useState('');
  const [curHrsStr, setCurHrsStr] = useState('');
  const [curMinsStr, setCurMinsStr] = useState('');

  // Percentage input
  const [currentPctStr, setCurrentPctStr] = useState('');

  // Optional copy details (collapsed by default so adding stays effortless!)
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [provenance, setProvenance] = useState<Provenance | undefined>(undefined);
  const [dueDate, setDueDate] = useState(() => addDaysFromToday(14));
  const [targetDate, setTargetDate] = useState('');

  // Cover & catalog metadata
  const [workKey, setWorkKey] = useState<string | undefined>(undefined);
  const [isbn, setIsbn] = useState<string | undefined>(undefined);
  const [coverMode, setCoverMode] = useState<CoverMode>('cloth');
  const [coverUrl, setCoverUrl] = useState<string | undefined>(undefined);
  const [customCoverDataUrl, setCustomCoverDataUrl] = useState<string | undefined>(undefined);
  const [coverTone, setCoverTone] = useState<CoverTone>('slate');
  const [showCoverOptions, setShowCoverOptions] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setInitialStatus('reading');
      setSelectedShelfIds([]);
      setFormat('pages');
      setTitle(initialCatalogBook?.title ?? initialTitle);
      setAuthor(initialCatalogBook?.author ?? '');
      setTotalPagesStr(
        initialCatalogBook?.pageCount ? String(initialCatalogBook.pageCount) : ''
      );
      setCurrentPageStr('');
      setEditionPageChips([]);
      setTotalHrsStr('');
      setTotalMinsStr('');
      setCurHrsStr('');
      setCurMinsStr('');
      setCurrentPctStr('');
      setShowMoreOptions(false);
      setProvenance(undefined);
      setDueDate(addDaysFromToday(14));
      setTargetDate('');
      setWorkKey(initialCatalogBook?.key);
      setIsbn(initialCatalogBook?.isbn);
      setCoverUrl(initialCatalogBook?.coverUrl);
      setCustomCoverDataUrl(undefined);
      setCoverMode(initialCatalogBook?.coverUrl ? 'catalog' : 'cloth');
      setCoverTone('slate');
      setShowCoverOptions(false);
    }
  }, [isOpen, initialTitle, initialCatalogBook]);

  const handleFormatChange = (nextFormat: BookFormat) => {
    setFormat(nextFormat);
    if (nextFormat === 'audio' && provenance && provenance !== 'Library Loan') {
      setProvenance('Audiobook');
    } else if (nextFormat !== 'audio' && provenance === 'Audiobook') {
      setProvenance(undefined);
    }
  };

  const toggleShelfSelection = (shelfId: string) => {
    setSelectedShelfIds((prev) =>
      prev.includes(shelfId) ? prev.filter((id) => id !== shelfId) : [...prev, shelfId]
    );
  };

  const hasEnteredPages = totalPagesStr.trim() !== '';
  const resolvedFormat: BookFormat =
    format === 'pages' && !hasEnteredPages ? 'percent' : format;

  const totalUnits =
    resolvedFormat === 'percent'
      ? 100
      : resolvedFormat === 'audio'
        ? (totalHrsStr === '' ? 0 : Number(totalHrsStr)) * 60 +
          (totalMinsStr === '' ? 0 : Number(totalMinsStr))
        : Number(totalPagesStr);

  const currentUnits =
    initialStatus === 'tbr'
      ? 0
      : initialStatus === 'finished'
        ? totalUnits
        : resolvedFormat === 'percent'
          ? currentPctStr === ''
            ? 0
            : Number(currentPctStr)
          : resolvedFormat === 'audio'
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

  const submitLabel =
    initialStatus === 'tbr'
      ? 'Add to Up Next'
      : initialStatus === 'finished'
        ? 'Add to Finished'
        : 'Start reading';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSave({
      title: title.trim(),
      author: author.trim(),
      format: resolvedFormat,
      totalPages: totalUnits,
      currentPage: currentUnits,
      provenance,
      lengthVerified:
        resolvedFormat === 'percent' ||
        resolvedFormat === 'audio' ||
        hasEnteredPages,
      initialStatus,
      shelfIds: selectedShelfIds,
      dueDate:
        initialStatus === 'reading' && provenance === 'Library Loan'
          ? dueDate
          : undefined,
      targetDate:
        initialStatus === 'reading' && provenance !== 'Library Loan' && targetDate
          ? targetDate
          : undefined,
      coverMode,
      coverUrl,
      customCoverDataUrl,
      coverTone,
      workKey,
      isbn,
    });
    onClose();
  };

  return (
    <BaseTray isOpen={isOpen} title="Add a book" onClose={onClose}>
      <form className="field-group" style={{ gap: '14px' }} onSubmit={handleSubmit}>
        <div className="field-group">
          <span className="field-label">Shelf</span>
          <div
            className="books-segmented"
            role="tablist"
            aria-label="Where to add"
            style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={initialStatus === 'reading'}
              className="books-segmented__tab"
              onClick={() => setInitialStatus('reading')}
            >
              Reading
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={initialStatus === 'tbr'}
              className="books-segmented__tab"
              onClick={() => setInitialStatus('tbr')}
            >
              Up Next
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={initialStatus === 'finished'}
              className="books-segmented__tab"
              onClick={() => setInitialStatus('finished')}
            >
              Finished
            </button>
          </div>
        </div>

        <ClearableInput
          id="add-book-title"
          label="Title"
          value={title}
          onChange={setTitle}
          focusTrigger={isOpen && !initialCatalogBook}
        />

        <ClearableInput
          id="add-book-author"
          label="Author"
          value={author}
          onChange={setAuthor}
        />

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

        {format === 'pages' ? (
          <div className="field-group" style={{ gap: '8px' }}>
            <div className={initialStatus === 'reading' ? 'tray-grid-2' : 'field-group'}>
              <ClearableInput
                id="add-book-total"
                label="Total pages (optional)"
                value={totalPagesStr}
                onChange={setTotalPagesStr}
                numeric
              />
              {initialStatus === 'reading' && hasEnteredPages && (
                <ClearableInput
                  id="add-book-current"
                  label="Current page"
                  value={currentPageStr}
                  onChange={setCurrentPageStr}
                  numeric
                />
              )}
            </div>
            {!hasEnteredPages && (
              <span className="field-hint">
                Leave blank to track by % until you add your copy’s pages.
              </span>
            )}
            {editionPageChips.length > 0 && (
              <div className="tray-chips" aria-label="Edition page counts">
                {editionPageChips.map((pp) => (
                  <button
                    key={pp}
                    type="button"
                    className={`tray-chip tabular-nums ${
                      totalPagesStr === String(pp) ? 'tray-chip--active' : ''
                    }`}
                    onClick={() => setTotalPagesStr(String(pp))}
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

            {initialStatus === 'reading' && (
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
            )}
          </>
        ) : (
          initialStatus === 'reading' && (
            <ClearableInput
              id="add-book-pct"
              label="Current percent (0–100, optional)"
              value={currentPctStr}
              onChange={setCurrentPctStr}
              numeric
            />
          )
        )}

        {/* Full-row clickable cover disclosure (no standalone Change button) */}
        <button
          type="button"
          className="cover-summary-row cover-summary-row--btn"
          aria-expanded={showCoverOptions}
          onClick={() => setShowCoverOptions((v) => !v)}
        >
          <BookCoverThumb
            title={title || 'Book'}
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
            workKey={workKey}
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

        {/* Optional copy type, due date & extra shelves tucked cleanly behind 1 tap */}
        <button
          type="button"
          className="disclosure-bar"
          aria-expanded={showMoreOptions}
          onClick={() => setShowMoreOptions((v) => !v)}
        >
          <span>
            {provenance
              ? `Copy: ${provenance}`
              : 'Library loan, copy type & extra shelves (optional)'}
          </span>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`disclosure-chevron ${showMoreOptions ? 'disclosure-chevron--open' : ''}`}
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>

        {showMoreOptions && (
          <div className="cover-picker">
            <div className="field-group">
              <span className="field-label">Copy type (optional)</span>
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

            {initialStatus === 'reading' &&
              (provenance === 'Library Loan' ? (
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
                        // Ignore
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
                        // Ignore
                      }
                    }}
                    onChange={(e) => setTargetDate(e.target.value)}
                  />
                </div>
              ))}

            {shelves.length > 0 && (
              <div className="field-group">
                <span className="field-label">Extra shelves</span>
                <div className="tray-chips">
                  {shelves.map((shelf) => {
                    const active = selectedShelfIds.includes(shelf.id);
                    return (
                      <button
                        key={shelf.id}
                        type="button"
                        className={`tray-chip ${active ? 'tray-chip--active' : ''}`}
                        onClick={() => toggleShelfSelection(shelf.id)}
                      >
                        {active ? `✓ ${shelf.name}` : shelf.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <button type="submit" className="tray-submit-btn" disabled={!isValid}>
          {submitLabel}
        </button>
      </form>
    </BaseTray>
  );
}
