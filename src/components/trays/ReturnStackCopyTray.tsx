import { useEffect, useState, type FormEvent } from 'react';
import type { StackCopy, StackMoodTag } from '../../types/marginalia';
import { STACK_MOOD_OPTIONS } from '../../data/stacksCatalog';
import { BaseTray } from './BaseTray';

interface ReturnStackCopyTrayProps {
  isOpen: boolean;
  copy: StackCopy | undefined;
  alreadyAppreciated: boolean;
  onClose: () => void;
  onConfirmReturn: (
    copy: StackCopy,
    moods: StackMoodTag[],
    appreciateReader: boolean
  ) => void;
}

export function ReturnStackCopyTray({
  isOpen,
  copy,
  alreadyAppreciated,
  onClose,
  onConfirmReturn,
}: ReturnStackCopyTrayProps) {
  const [selectedMoods, setSelectedMoods] = useState<StackMoodTag[]>([]);
  const [appreciateReader, setAppreciateReader] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedMoods([]);
      setAppreciateReader(alreadyAppreciated);
    }
  }, [isOpen, copy?.id, alreadyAppreciated]);

  if (!copy) return null;

  const toggleMood = (tag: StackMoodTag) => {
    setSelectedMoods((prev) => {
      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
      if (prev.length >= 2) return [prev[1], tag];
      return [...prev, tag];
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onConfirmReturn(copy, selectedMoods, appreciateReader);
    onClose();
  };

  return (
    <BaseTray
      isOpen={isOpen}
      title="Return copy"
      subtitle={`${copy.bookTitle} · marked by ${copy.readerLabel}`}
      onClose={onClose}
    >
      <form className="folio-stack" onSubmit={handleSubmit}>
        <div className="field-group" style={{ gap: '8px' }}>
          <div className="field-label-row">
            <span className="field-label">How did these margins feel? (optional)</span>
            <span className="field-hint">Up to 2</span>
          </div>
          <div className="tray-chips" role="group" aria-label="Marginalia mood">
            {STACK_MOOD_OPTIONS.map((tag) => {
              const active = selectedMoods.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  className={`tray-chip ${active ? 'tray-chip--active' : ''}`}
                  onClick={() => toggleMood(tag)}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          role="checkbox"
          aria-checked={appreciateReader}
          className={`affinity-toggle ${appreciateReader ? 'affinity-toggle--active' : ''}`}
          onClick={() => setAppreciateReader((v) => !v)}
        >
          <span className="affinity-toggle__text">
            <span className="affinity-toggle__title">
              I’d read another copy by this reader
            </span>
            <span className="affinity-toggle__sub">
              Private & anonymous — lets them know their margins resonated, and surfaces their other books if you cross paths again.
            </span>
          </span>
          <span className="shelf-picker__check" aria-hidden="true">
            {appreciateReader && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            )}
          </span>
        </button>

        <button type="submit" className="tray-submit-btn">
          Return to The Stacks
        </button>
      </form>
    </BaseTray>
  );
}
