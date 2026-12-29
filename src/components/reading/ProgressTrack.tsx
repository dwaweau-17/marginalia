import type { Book } from '../../types/marginalia';
import { formatDuration, getBookFormat } from '../../utils/pacing';

export interface ProgressTrackMarker {
  id: string;
  percent: number;
  locked?: boolean;
  isNew?: boolean;
  source: 'own' | 'borrowed' | 'club';
}

interface ProgressTrackProps {
  book: Book;
  percent: number;
  markers?: ProgressTrackMarker[];
  unreadCount?: number;
  firstUnreadPercent?: number | null;
  nextLockedPercent?: number | null;
  nextUnlockDistance?: string | null;
  onOpenTimeline?: () => void;
}

const QUARTILES = [25, 50, 75];

export function ProgressTrack({
  book,
  percent,
  markers = [],
  unreadCount = 0,
  firstUnreadPercent = null,
  nextLockedPercent = null,
  nextUnlockDistance = null,
  onOpenTimeline,
}: ProgressTrackProps) {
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

  const leftCaption =
    unreadCount > 0 ? (
      <span className="progress-block__unlock-callout">
        {unreadCount} {unreadCount === 1 ? 'new note' : 'new notes'} unlocked
      </span>
    ) : nextUnlockDistance ? (
      <span className="progress-block__next-unlock">
        Next note in {nextUnlockDistance}
      </span>
    ) : (
      <span>{remainingLabel}</span>
    );

  const unlockedTotal = markers.filter((m) => !m.locked).length;

  // Show at most ONE focal symbol on the bar so heavy libraries (50+ notes) never pile up
  const focalSymbol =
    unreadCount > 0 && firstUnreadPercent !== null
      ? { kind: 'new' as const, percent: firstUnreadPercent }
      : nextLockedPercent !== null
        ? { kind: 'next-lock' as const, percent: nextLockedPercent }
        : null;

  const ariaLabel =
    format === 'audio'
      ? `${formatDuration(book.currentPage)} of ${formatDuration(book.totalPages)}`
      : format === 'percent'
        ? `${clampedPercent}%`
        : `Page ${book.currentPage} of ${book.totalPages}`;

  const content = (
    <>
      <div className="progress-block__header">
        <div className="progress-block__pages tabular-nums" data-testid="progress-pages">
          {primaryReadout}
        </div>
        <div className="progress-block__right-meta tabular-nums">
          {unreadCount > 0 && (
            <span
              className="progress-new-pill"
              data-testid="unread-unlock-badge"
            >
              {unreadCount} new
            </span>
          )}
          <span className="progress-block__percent" data-testid="progress-percent">
            {clampedPercent}%
          </span>
        </div>
      </div>

      <div
        className="progress-track-stage"
        role="progressbar"
        aria-valuenow={format === 'percent' ? clampedPercent : book.currentPage}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={ariaLabel}
      >
        <div className="progress-track">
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
                />
              );
            })}
          </div>
          {/* Ultra-thin hairline note ticks — stays clean at 5 notes or 150 notes */}
          {markers.length > 0 && (
            <div className="progress-track__ticks" aria-hidden="true">
              {markers.map((m) => {
                const left = Math.max(1.5, Math.min(98.5, m.percent));
                const tickClass = m.locked
                  ? 'progress-tick--locked'
                  : m.source === 'own'
                    ? 'progress-tick--own'
                    : 'progress-tick--shared';
                return (
                  <span
                    key={m.id}
                    className={`progress-tick ${tickClass}`}
                    style={{ left: `${left}%` }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Single focal marker: either first unread unlock OR nearest upcoming lock */}
        {focalSymbol && (
          <span
            className={`progress-focal ${
              focalSymbol.kind === 'new'
                ? 'progress-focal--new'
                : 'progress-focal--lock'
            }`}
            style={{
              left: `${Math.max(3, Math.min(97, focalSymbol.percent))}%`,
            }}
            aria-hidden="true"
          >
            {focalSymbol.kind === 'new' ? (
              <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V5Z" />
              </svg>
            ) : (
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            )}
          </span>
        )}
      </div>

      <div className="progress-block__caption tabular-nums">
        {leftCaption}
        {onOpenTimeline && (
          <span className="progress-block__cta">
            {unreadCount > 0
              ? 'Read ›'
              : markers.length > 0
                ? `Margins (${unlockedTotal}/${markers.length}) ›`
                : 'Margins ›'}
          </span>
        )}
      </div>
    </>
  );

  if (onOpenTimeline) {
    return (
      <button
        type="button"
        className={`progress-block progress-block--interactive ${
          unreadCount > 0 ? 'progress-block--has-unread' : ''
        }`}
        onClick={onOpenTimeline}
        aria-label={`Open margins timeline for ${book.title}`}
        data-testid="progress-timeline-trigger"
      >
        {content}
      </button>
    );
  }

  return (
    <section className="progress-block" aria-label="Reading progress">
      {content}
    </section>
  );
}
