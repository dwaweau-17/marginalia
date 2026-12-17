import { ClearableTextarea } from './ClearableField';

interface NoteComposerProps {
  id: string;
  kind: 'note' | 'quote';
  onKindChange: (kind: 'note' | 'quote') => void;
  text: string;
  onTextChange: (text: string) => void;
  optional?: boolean;
  compact?: boolean;
  focusTrigger?: boolean;
}

/**
 * Unified Note / Quote composer shared by both Log Session and Pin Note trays
 * so logging a thought always looks and behaves identically.
 */
export function NoteComposer({
  id,
  kind,
  onKindChange,
  text,
  onTextChange,
  optional = false,
  compact = false,
  focusTrigger,
}: NoteComposerProps) {
  const label =
    kind === 'quote'
      ? optional
        ? 'Quote (optional)'
        : 'Quote'
      : optional
        ? 'Note (optional)'
        : 'Note';

  return (
    <div className="note-composer">
      <div className="note-composer__bar">
        <span className="field-label">{label}</span>
        <div className="note-composer__toggle" role="group" aria-label="Note type">
          <button
            type="button"
            className={`note-composer__pill ${kind === 'note' ? 'note-composer__pill--active' : ''}`}
            onClick={() => onKindChange('note')}
          >
            Note
          </button>
          <button
            type="button"
            className={`note-composer__pill ${kind === 'quote' ? 'note-composer__pill--active' : ''}`}
            onClick={() => onKindChange('quote')}
          >
            Quote
          </button>
        </div>
      </div>

      <ClearableTextarea
        id={id}
        label={label}
        value={text}
        onChange={onTextChange}
        placeholder={kind === 'quote' ? 'Write a quote…' : 'Write a note…'}
        scriptFont
        compact={compact}
        focusTrigger={focusTrigger}
      />
    </div>
  );
}
