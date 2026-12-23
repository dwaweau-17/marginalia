import { isNoteUnlocked } from '../../utils/pacing';

export interface NoteTrackMarker {
  id: string;
  percent: number;
  kind?: 'note' | 'quote';
  label?: string;
}

interface NoteProgressTrackProps {
  /** Current reading progress (0–100), or null for a pre-borrow spoiler-free density preview */
  percent: number | null;
  markers: NoteTrackMarker[];
  /** Compact strip for Stacks offer cards */
  compact?: boolean;
  /** Optional left-side caption override */
  caption?: string;
  /** Optional click handler for unlocked / owned note markers */
  onSelectMarker?: (markerId: string) => void;
}

export function NoteProgressTrack({
  percent,
  markers,
  compact = false,
  caption,
  onSelectMarker,
}: NoteProgressTrackProps) {
  if (markers.length === 0) return null;

  const sorted = [...markers].sort((a, b) => a.percent - b.percent);
  const clampedPct =
    percent === null ? null : Math.max(0, Math.min(100, percent));

  const unlockedCount =
    clampedPct === null
      ? 0
      : sorted.filter((m) => isNoteUnlocked(m.percent, clampedPct)).length;
  const aheadCount = sorted.length - unlockedCount;

  const minPct = sorted[0].percent;
  const maxPct = sorted[sorted.length - 1].percent;

  const defaultCaption =
    clampedPct === null
      ? sorted.length === 1
        ? `1 note at ${minPct}%`
        : `${sorted.length} notes · ${minPct}%–${maxPct}%`
      : aheadCount > 0
        ? `${unlockedCount} unlocked · ${aheadCount} ahead`
        : `${sorted.length} ${sorted.length === 1 ? 'note' : 'notes'} along the book`;

  return (
    <div
      className={`note-track ${compact ? 'note-track--compact' : ''}`}
      aria-label={caption ?? defaultCaption}
    >
      <div className="note-track__bar">
        {clampedPct !== null && (
          <div
            className="note-track__fill"
            style={{ width: `${clampedPct}%` }}
          />
        )}
        {sorted.map((marker) => {
          const left = Math.max(2, Math.min(98, marker.percent));
          const unlocked =
            clampedPct !== null && isNoteUnlocked(marker.percent, clampedPct);
          const isPreview = clampedPct === null;
          const canTap = Boolean(onSelectMarker) && (unlocked || isPreview);
          const dotClass = [
            'note-track__dot',
            isPreview
              ? 'note-track__dot--preview'
              : unlocked
                ? 'note-track__dot--unlocked'
                : 'note-track__dot--locked',
            marker.kind === 'quote' ? 'note-track__dot--quote' : '',
            canTap ? 'note-track__dot--interactive' : '',
          ]
            .filter(Boolean)
            .join(' ');

          const titleText = isPreview
            ? `Note at ${marker.percent}%`
            : unlocked
              ? `${marker.label ?? `${marker.percent}%`} (unlocked)`
              : `Locked until ${marker.percent}%`;

          if (canTap && onSelectMarker) {
            return (
              <button
                key={marker.id}
                type="button"
                className={dotClass}
                style={{ left: `${left}%` }}
                onClick={() => onSelectMarker(marker.id)}
                title={titleText}
                aria-label={`Jump to note at ${marker.percent}%`}
              />
            );
          }

          return (
            <span
              key={marker.id}
              className={dotClass}
              style={{ left: `${left}%` }}
              title={titleText}
              aria-hidden="true"
            />
          );
        })}
      </div>

      <div className="note-track__meta tabular-nums">
        <span>{caption ?? defaultCaption}</span>
        {clampedPct !== null && !compact && <span>{clampedPct}%</span>}
      </div>
    </div>
  );
}
