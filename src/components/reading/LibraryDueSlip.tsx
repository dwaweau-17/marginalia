import { useState } from 'react';
import type { Book } from '../../types/marginalia';
import {
  addDaysFromToday,
  formatDuration,
  type PacingInfo,
} from '../../utils/pacing';

interface LibraryDueSlipProps {
  book: Book;
  pacing: PacingInfo;
  onUpdateDate: (bookId: string, newDate: string) => void;
  onPauseLoan: (bookId: string) => void;
}

export function LibraryDueSlip({
  book,
  pacing,
  onUpdateDate,
  onPauseLoan,
}: LibraryDueSlipProps) {
  const [isEditingDate, setIsEditingDate] = useState(false);

  if (!pacing.activeDateIso || !pacing.dueTier || pacing.remainingDays === null) {
    return null;
  }

  const isLibrary = pacing.isLibraryDue;
  const daysLabel = isLibrary
    ? pacing.remainingDays < 0
      ? `${Math.abs(pacing.remainingDays)} ${Math.abs(pacing.remainingDays) === 1 ? 'day' : 'days'} overdue`
      : pacing.remainingDays === 0
        ? 'Due today'
        : pacing.remainingDays === 1
          ? 'Due tomorrow'
          : `Due in ${pacing.remainingDays} days`
    : pacing.remainingDays < 0
      ? `${Math.abs(pacing.remainingDays)} ${Math.abs(pacing.remainingDays) === 1 ? 'day' : 'days'} past goal`
      : pacing.remainingDays === 0
        ? 'Target is today'
        : pacing.remainingDays === 1
          ? '1 day left'
          : `${pacing.remainingDays} days left`;

  const renderDailyTarget = () => {
    if (pacing.isFinished) return 'Done';
    if (pacing.dailyTarget === null) return '';
    if (pacing.isAudio) {
      return (
        <>
          {formatDuration(pacing.dailyTarget)}
          <span className="due-slip__target-unit">/day</span>
        </>
      );
    }
    if (pacing.isPercent) {
      return (
        <>
          {pacing.dailyTarget}%
          <span className="due-slip__target-unit">/day</span>
        </>
      );
    }
    return (
      <>
        {pacing.dailyTarget}{' '}
        <span className="due-slip__target-unit">
          {pacing.dailyTarget === 1 ? 'page' : 'pages'}/day
        </span>
      </>
    );
  };

  return (
    <section
      className={`due-slip due-slip--${pacing.dueTier}`}
      data-testid="library-due-slip"
      data-tier={pacing.dueTier}
      aria-label={isLibrary ? 'Library due date and daily pace' : 'Read-by date and daily pace'}
    >
      <div className="due-slip__top">
        <div className="due-slip__stamp-group">
          <span className="due-slip__eyebrow">
            {isLibrary ? 'Due date' : 'Read by'}
          </span>
          <span className="due-slip__date-stamp tabular-nums" data-testid="due-date-stamp">
            {isLibrary && pacing.dueTier === 'urgent' && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9.5" />
                <path d="M12 7v5l3 2" />
              </svg>
            )}
            <span>{pacing.dueStampText}</span>
          </span>
        </div>

        <div className="due-slip__pacing">
          <div className="due-slip__target tabular-nums" data-testid="daily-target">
            {renderDailyTarget()}
          </div>
          <span className="due-slip__sub tabular-nums">{daysLabel}</span>
        </div>
      </div>

      <div className="due-slip__bottom">
        <span className="due-slip__sub">
          {isLibrary ? 'Library loan' : 'Personal goal'}
        </span>
        <button
          type="button"
          className="due-slip__edit-btn"
          onClick={() => setIsEditingDate((v) => !v)}
          aria-expanded={isEditingDate}
        >
          {isEditingDate ? 'Done' : 'Change date'}
        </button>
      </div>

      {isEditingDate && (
        <div className="due-slip__editor">
          <div className="due-slip__editor-row">
            <input
              type="date"
              className="due-slip__date-input tabular-nums"
              aria-label={isLibrary ? 'Library due date' : 'Read-by date'}
              value={pacing.activeDateIso}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Ignore if unsupported
                }
              }}
              onChange={(e) => {
                if (e.target.value) {
                  onUpdateDate(book.id, e.target.value);
                }
              }}
            />
          </div>
          <div className="due-slip__presets" aria-label="Quick dates">
            <button
              type="button"
              className="due-slip__preset-chip"
              onClick={() => onUpdateDate(book.id, addDaysFromToday(9))}
            >
              +9 days
            </button>
            <button
              type="button"
              className="due-slip__preset-chip"
              onClick={() => onUpdateDate(book.id, addDaysFromToday(4))}
            >
              +4 days
            </button>
            <button
              type="button"
              className="due-slip__preset-chip"
              onClick={() => onUpdateDate(book.id, addDaysFromToday(2))}
            >
              +2 days
            </button>
            {isLibrary ? (
              <button
                type="button"
                className="due-slip__pause-btn"
                onClick={() => {
                  setIsEditingDate(false);
                  onPauseLoan(book.id);
                }}
              >
                Pause loan
              </button>
            ) : (
              <button
                type="button"
                className="due-slip__pause-btn"
                onClick={() => {
                  setIsEditingDate(false);
                  onUpdateDate(book.id, '');
                }}
              >
                Remove date
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
