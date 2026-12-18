import type { Book } from '../../types/marginalia';
import { formatDuration, isAudioBook } from '../../utils/pacing';

interface ProgressTrackProps {
  book: Book;
  percent: number;
}

const QUARTILES = [25, 50, 75];

export function ProgressTrack({ book, percent }: ProgressTrackProps) {
  const audio = isAudioBook(book);
  const clampedPercent = Math.max(0, Math.min(100, percent));
  const remaining = Math.max(0, book.totalPages - book.currentPage);

  const primaryReadout = audio ? (
    <>
      {formatDuration(book.currentPage)}{' '}
      <span>of {formatDuration(book.totalPages)}</span>
    </>
  ) : (
    <>
      Page {book.currentPage} <span>of {book.totalPages}</span>
    </>
  );

  const remainingLabel =
    remaining === 0
      ? 'Finished'
      : audio
        ? `${formatDuration(remaining)} left`
        : `${remaining} ${remaining === 1 ? 'page' : 'pages'} left`;

  const ariaLabel = audio
    ? `${formatDuration(book.currentPage)} of ${formatDuration(book.totalPages)}`
    : `Page ${book.currentPage} of ${book.totalPages}`;

  return (
    <section className="progress-block" aria-label="Reading progress">
      <div className="progress-block__header">
        <div className="progress-block__pages tabular-nums" data-testid="progress-pages">
          {primaryReadout}
        </div>
        <div className="progress-block__percent tabular-nums" data-testid="progress-percent">
          {clampedPercent}%
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={book.currentPage}
        aria-valuemin={0}
        aria-valuemax={book.totalPages}
        aria-label={ariaLabel}
      >
        <div
          className="progress-track__fill"
          style={{ width: `${clampedPercent}%` }}
        />
        <div className="progress-track__notches" aria-hidden="true">
          {QUARTILES.map((mark) => {
            const isPassed = clampedPercent >= mark;
            return (
              <span
                key={mark}
                className={`progress-track__notch ${
                  isPassed ? '' : 'progress-track__notch--ahead'
                }`}
                style={{ left: `${mark}%` }}
                title={`${mark}%`}
              />
            );
          })}
        </div>
      </div>

      <div className="progress-block__caption tabular-nums">
        <span>{remainingLabel}</span>
      </div>
    </section>
  );
}
