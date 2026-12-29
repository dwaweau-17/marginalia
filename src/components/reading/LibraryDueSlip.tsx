import { useState } from 'react';
import type { Book, StackCopy, StackLoan } from '../../types/marginalia';
import {
  addDaysFromToday,
  formatDueStamp,
  formatDuration,
  getRemainingDays,
  type PacingInfo,
} from '../../utils/pacing';

interface LibraryDueSlipProps {
  book: Book;
  pacing: PacingInfo;
  activeLoan?: StackLoan;
  loanedCopy?: StackCopy;
  onUpdateDate: (bookId: string, newDate: string) => void;
  onPauseLoan: (bookId: string) => void;
  onRenewStackLoan?: (copyId: string) => void;
  onRequestReturnStackCopy?: (copy: StackCopy) => void;
}

type DateRowKind = 'book-date' | 'borrowed-copy';

interface DateEntry {
  kind: DateRowKind;
  sortDays: number;
}

export function LibraryDueSlip({
  book,
  pacing,
  activeLoan,
  loanedCopy,
  onUpdateDate,
  onPauseLoan,
  onRenewStackLoan,
  onRequestReturnStackCopy,
}: LibraryDueSlipProps) {
  const [isEditingDate, setIsEditingDate] = useState(false);

  const hasBookDate = Boolean(
    pacing.activeDateIso && pacing.dueTier && pacing.remainingDays !== null
  );
  const hasBorrowedCopy = Boolean(activeLoan && loanedCopy);

  if (!hasBookDate && !hasBorrowedCopy) {
    return null;
  }

  const loanDaysLeft = activeLoan ? getRemainingDays(activeLoan.dueAt) : null;
  const loanDueStamp = activeLoan ? formatDueStamp(activeLoan.dueAt) : null;
  const loanDaysText =
    loanDaysLeft === null
      ? ''
      : loanDaysLeft < 0
        ? `${Math.abs(loanDaysLeft)} ${Math.abs(loanDaysLeft) === 1 ? 'day' : 'days'} overdue`
        : loanDaysLeft === 0
          ? 'Due today'
          : loanDaysLeft === 1
            ? '1 day left'
            : `${loanDaysLeft} days left`;

  // Equal-weight rows sorted naturally by soonest date (ready for future Club milestones too)
  const entries: DateEntry[] = [];
  if (hasBookDate) {
    entries.push({
      kind: 'book-date',
      sortDays: pacing.remainingDays ?? 999,
    });
  }
  if (hasBorrowedCopy) {
    entries.push({
      kind: 'borrowed-copy',
      sortDays: loanDaysLeft ?? 999,
    });
  }
  entries.sort((a, b) => a.sortDays - b.sortDays);

  const cardTier = hasBookDate && pacing.dueTier ? pacing.dueTier : 'blue';
  const isLibrary = pacing.isLibraryDue;

  const bookDaysLabel =
    !hasBookDate || pacing.remainingDays === null
      ? ''
      : isLibrary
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
      id="reading-dates-slip"
      className={`due-slip due-slip--${cardTier}`}
      data-testid="library-due-slip"
      data-tier={cardTier}
      aria-label="Reading dates and deadlines"
    >
      {entries.map((entry, idx) => {
        const isFirst = idx === 0;

        if (entry.kind === 'borrowed-copy' && activeLoan && loanedCopy) {
          return (
            <div
              key="borrowed-copy"
              className={`due-slip__section ${!isFirst ? 'due-slip__section--divided' : ''}`}
              data-testid="borrowed-copy-slip"
            >
              <div className="due-slip__top">
                <div className="due-slip__stamp-group">
                  <span className="due-slip__eyebrow">Borrowed copy</span>
                  <span className="due-slip__date-stamp tabular-nums">
                    {loanDueStamp}
                  </span>
                </div>

                <div className="due-slip__pacing">
                  <div className="due-slip__target" style={{ fontSize: '0.96rem' }}>
                    {loanedCopy.readerLabel}
                  </div>
                  <span className="due-slip__sub tabular-nums">{loanDaysText}</span>
                </div>
              </div>

              <div className="due-slip__bottom">
                <span className="due-slip__sub">The Stacks</span>
                <div className="loan-header-actions">
                  {onRenewStackLoan && (
                    <button
                      type="button"
                      className="due-slip__edit-btn"
                      onClick={() => onRenewStackLoan(loanedCopy.id)}
                    >
                      Renew +14d
                    </button>
                  )}
                  {onRequestReturnStackCopy && (
                    <button
                      type="button"
                      className="due-slip__edit-btn"
                      onClick={() => onRequestReturnStackCopy(loanedCopy)}
                    >
                      Return
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        }

        return (
          <div
            key="book-date"
            className={`due-slip__section ${!isFirst ? 'due-slip__section--divided' : ''}`}
          >
            <div className="due-slip__top">
              <div className="due-slip__stamp-group">
                <span className="due-slip__eyebrow">
                  {isLibrary ? 'Library due' : 'Read by'}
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
                <span className="due-slip__sub tabular-nums">{bookDaysLabel}</span>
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
                    value={pacing.activeDateIso!}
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
          </div>
        );
      })}
    </section>
  );
}
