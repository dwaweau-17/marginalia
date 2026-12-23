import type { Book } from '../../types/marginalia';
import { formatDuration, getBookFormat } from '../../utils/pacing';

export interface ProgressTrackMarker {
  id: string;
  percent: number;
  locked?: boolean;
  source?: 'own' | 'borrowed';
}

interface ProgressTrackProps {
  book: Book;
  percent: number;
  markers?: ProgressTrackMarker[];
}

const QUARTILES = [25, 50, 75];

export function ProgressTrack({ book, percent, markers = [] }: ProgressTrackProps) {
  const format = getBookFormat(book);
  const clampedPercent = Math.max(0, Math.min(100, percent));
  const total = format === 'percent' ? 100 : Math.max(1, book.totalPages);
  const remaining = Math.max(0, total - book.currentPage);

  const primaryReadout =
    format === 'audio' ? (
      <>
        {formatDuration(book.currentPage)}{' '}
        <span>of {formatDuration(book.totalPages)}</span>
      </>
    ) : format === 'percent' ? (
      <>
        Progress <span>by percentage</span>
      </>
    ) : (
      <>
        Page {book.currentPage} <span>of {book.totalPages}</span>
      </>
    );

  const remainingLabel =
    remaining === 0
      ? 'Finished'
      : format === 'audio'
        ? `${formatDuration(remaining)} left`
        : format === 'percent'
          ? `${remaining}% left`
          : `${remaining} ${remaining === 1 ? 'page' : 'pages'} left`;

  const ariaLabel =
    format === 'audio'
      ? `${formatDuration(book.currentPage)} of ${formatDuration(book.totalPages)}`
      : format === 'percent'
        ? `${clampedPercent}%`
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
        aria-valuenow={format === 'percent' ? clampedPercent : book.currentPage}
        aria-valuemin={0}
        aria-valuemax={total}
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
        {markers.length > 0 && (
          <div className="progress-track__markers" aria-hidden="true">
            {markers.map((m) => {
              const left = Math.max(2, Math.min(98, m.percent));
              return (
                <span
                  key={m.id}
                  className={`progress-track__marker ${
                    m.locked
                      ? 'progress-track__marker--locked'
                      : m.source === 'borrowed'
                        ? 'progress-track__marker--borrowed'
                        : 'progress-track__marker--own'
                  }`}
                  style={{ left: `${left}%` }}
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="progress-block__caption tabular-nums">
        <span>{remainingLabel}</span>
      </div>
    </section>
  );
}
