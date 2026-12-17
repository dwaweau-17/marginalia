import { useEffect, useRef } from 'react';

interface ClearableInputProps {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  numeric?: boolean;
  maxLength?: number;
  autoFocus?: boolean;
  /** Increment or pass tray-open boolean to reliably re-focus when tray opens */
  focusTrigger?: boolean;
}

export function ClearableInput({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder,
  numeric = false,
  maxLength,
  autoFocus = false,
  focusTrigger,
}: ClearableInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusTrigger) {
      const frame = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [focusTrigger]);

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div className="field-group">
      <div className="field-label-row">
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
        {hint && <span className="field-hint tabular-nums">{hint}</span>}
      </div>
      <div className="field-control">
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode={numeric ? 'numeric' : 'text'}
          pattern={numeric ? '[0-9]*' : undefined}
          className={`field-input ${numeric ? 'field-input--numeric' : ''}`}
          value={value}
          onChange={(e) => {
            const raw = e.target.value;
            onChange(numeric ? raw.replace(/[^0-9]/g, '') : raw);
          }}
          placeholder={placeholder}
          maxLength={maxLength}
          autoFocus={autoFocus}
        />
        {value.length > 0 && (
          <button
            type="button"
            className="field-clear-btn"
            onClick={handleClear}
            aria-label={`Clear ${label}`}
            title={`Clear ${label}`}
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}

interface ClearableTextareaProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  scriptFont?: boolean;
  compact?: boolean;
  autoFocus?: boolean;
  focusTrigger?: boolean;
}

export function ClearableTextarea({
  id,
  label,
  value,
  onChange,
  placeholder,
  scriptFont = false,
  compact = false,
  autoFocus = false,
  focusTrigger,
}: ClearableTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (focusTrigger) {
      const frame = requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [focusTrigger]);

  const handleClear = () => {
    onChange('');
    textareaRef.current?.focus();
  };

  return (
    <div className="field-group">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="field-textarea-wrap">
        <textarea
          ref={textareaRef}
          id={id}
          className={`field-textarea ${scriptFont ? 'field-textarea--script' : ''} ${
            compact ? 'field-textarea--compact' : ''
          }`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
        />
        {value.length > 0 && (
          <button
            type="button"
            className="field-clear-btn field-clear-btn--top"
            onClick={handleClear}
            aria-label={`Clear ${label}`}
            title={`Clear ${label}`}
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}
