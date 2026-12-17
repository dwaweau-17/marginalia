import { useState } from 'react';
import type { Book } from '../../types/marginalia';
import { addDaysFromToday, type PacingInfo } from '../../utils/pacing';

interface LibraryDueSlipProps {
  book: Book;
  pacing: PacingInfo;
  onUpdateDueDate: (bookId: string, newDueDate: string) => void;
  onPauseLoan: (bookId: string) => void;
}

export function LibraryDueSlip({
  book,
  pacing,
  onUpdateDueDate,
  onPauseLoan,
}: LibraryDueSlipProps) {
  const [isEditingDate, setIsEditingDate] = useState(false);

  const isLibraryLoan = book.provenance === 'Library Loan' || Boolean(book.dueDate);
  if (!isLibraryLoan || !pacing.dueTier || pacing.remainingDays === null) {
    return null;
  }

  const daysLabel =
    pacing.remainingDays < 0
      ? `${Math.abs(pacing.remainingDays)} ${Math.abs(pacing.remainingDays) === 1 ? 'day' : 'days'} overdue`
      : pacing.remainingDays === 0
        ? 'Due today'
        : pacing.remainingDays === 1
          ? 'Due tomorrow'
          : `Due in ${pacing.remainingDays} days`;

  return (
    <section
      className={`due-slip due-slip--${pacing.dueTier}`}
      data-testid="library-due-slip"
      data-tier={pacing.dueTier}
      aria-label="Library due date and daily pace"
    >
      <div className="due-slip__top">
        <div className="due-slip__stamp-group">
          <span className="due-slip__eyebrow">Due date</span>
          <span className="due-slip__date-stamp tabular-nums" data-testid="due-date-stamp">
            {pacing.dueTier === 'urgent' && <span aria-hidden="true">!</span>}
            <span>{pacing.dueStampText}</span>
          </span>
        </div>

        <div className="due-slip__pacing">
          <div className="due-slip__target tabular-nums" data-testid="daily-target">
            {pacing.isFinished ? (
              'Done'
            ) : (
              <>
                {pacing.dailyTarget}{' '}
                <span className="due-slip__target-unit">
                  {pacing.dailyTarget === 1 ? 'page' : 'pages'}/day
                </span>
              </>
            )}
          </div>
          <span className="due-slip__sub tabular-nums">{daysLabel}</span>
        </div>
      </div>

      <div className="due-slip__bottom">
        <span className="due-slip__sub">Library loan</span>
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
              aria-label="Library due date"
              value={book.dueDate ?? ''}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Ignore if unsupported
                }
              }}
              onChange={(e) => {
                if (e.target.value) {
                  onUpdateDueDate(book.id, e.target.value);
                }
              }}
            />
          </div>
          <div className="due-slip__presets" aria-label="Quick due dates">
            <button
              type="button"
              className="due-slip__preset-chip"
              onClick={() => onUpdateDueDate(book.id, addDaysFromToday(9))}
            >
              +9 days
            </button>
            <button
              type="button"
              className="due-slip__preset-chip"
              onClick={() => onUpdateDueDate(book.id, addDaysFromToday(4))}
            >
              +4 days
            </button>
            <button
              type="button"
              className="due-slip__preset-chip"
              onClick={() => onUpdateDueDate(book.id, addDaysFromToday(2))}
            >
              +2 days
            </button>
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
          </div>
        </div>
      )}
    </section>
  );
}
