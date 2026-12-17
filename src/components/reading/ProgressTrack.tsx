import type { Book } from '../../types/marginalia';

interface ProgressTrackProps {
  book: Book;
  percent: number;
}

const QUARTILES = [25, 50, 75];

export function ProgressTrack({ book, percent }: ProgressTrackProps) {
  const clampedPercent = Math.max(0, Math.min(100, percent));
  const remainingPages = Math.max(0, book.totalPages - book.currentPage);

  return (
    <section className="progress-block" aria-label="Reading progress">
      <div className="progress-block__header">
        <div className="progress-block__pages tabular-nums" data-testid="progress-pages">
          Page {book.currentPage} <span>of {book.totalPages}</span>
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
        aria-label={`Page ${book.currentPage} of ${book.totalPages}`}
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
        <span>
          {remainingPages === 0
            ? 'Finished'
            : `${remainingPages} ${remainingPages === 1 ? 'page' : 'pages'} left`}
        </span>
      </div>
    </section>
  );
}
