import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { CoverMode, CoverTone } from '../../types/marginalia';
import { PRESET_COVER_TONES } from '../../hooks/useMarginaliaStore';
import { fetchEditionCovers, type EditionCoverOption } from '../../utils/catalog';
import { compressCoverFile } from '../../utils/coverImage';

interface CoverPickerProps {
  title: string;
  author: string;
  workKey?: string;
  coverMode: CoverMode;
  coverUrl?: string;
  customCoverDataUrl?: string;
  coverTone: CoverTone;
  onChangeMode: (mode: CoverMode) => void;
  onSelectCoverUrl: (url: string, editionPages?: number) => void;
  onEditionsLoaded?: (editions: EditionCoverOption[]) => void;
  onUploadCover: (dataUrl: string) => void;
  onClearUpload: () => void;
  onSelectTone: (tone: CoverTone) => void;
}

const TONE_LABELS: Record<CoverTone, string> = {
  charcoal: 'Charcoal',
  slate: 'Slate',
  olive: 'Olive',
  terracotta: 'Rust',
  ochre: 'Ochre',
  plum: 'Plum',
};

export function CoverPicker({
  title,
  author,
  workKey,
  coverMode,
  coverUrl,
  customCoverDataUrl,
  coverTone,
  onChangeMode,
  onSelectCoverUrl,
  onEditionsLoaded,
  onUploadCover,
  onClearUpload,
  onSelectTone,
}: CoverPickerProps) {
  const [editions, setEditions] = useState<EditionCoverOption[]>([]);
  const [loadingEditions, setLoadingEditions] = useState(false);
  const [editionsError, setEditionsError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const loadedKeyRef = useRef<string | null>(null);
  const onEditionsLoadedRef = useRef(onEditionsLoaded);
  onEditionsLoadedRef.current = onEditionsLoaded;

  const lookupKey = `${workKey ?? ''}|${title.trim()}|${author.trim()}|${retryTick}`;

  // Auto-load edition covers immediately when the Edition art tab is open
  useEffect(() => {
    if (coverMode !== 'catalog') return;
    if (!workKey && !title.trim()) {
      setEditions([]);
      setEditionsError(null);
      return;
    }
    if (loadedKeyRef.current === lookupKey) return;

    const controller = new AbortController();
    setLoadingEditions(true);
    setEditionsError(null);

    fetchEditionCovers({ workKey, title, author }, controller.signal)
      .then((found) => {
        if (controller.signal.aborted) return;
        loadedKeyRef.current = lookupKey;
        setEditions(found);
        onEditionsLoadedRef.current?.(found);
        if (found.length === 0) {
          setEditionsError('No edition covers found for this title.');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setEditionsError('Could not load editions right now.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingEditions(false);
        }
      });

    return () => controller.abort();
  }, [coverMode, lookupKey, workKey, title, author]);

  const handleRetryEditions = () => {
    loadedKeyRef.current = null;
    setRetryTick((n) => n + 1);
  };

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const compressed = await compressCoverFile(file);
      onUploadCover(compressed);
      onChangeMode('upload');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not use that image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="cover-picker">
      <div
        className="books-segmented"
        role="tablist"
        aria-label="Cover style"
        style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={coverMode === 'catalog'}
          className="books-segmented__tab"
          onClick={() => onChangeMode('catalog')}
        >
          Edition art
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={coverMode === 'upload'}
          className="books-segmented__tab"
          onClick={() => onChangeMode('upload')}
        >
          My photo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={coverMode === 'cloth'}
          className="books-segmented__tab"
          onClick={() => onChangeMode('cloth')}
        >
          Plain color
        </button>
      </div>

      {coverMode === 'catalog' && (
        <div className="cover-picker__panel">
          {loadingEditions ? (
            <p className="field-hint" style={{ margin: '4px 0' }}>
              Loading edition covers…
            </p>
          ) : editions.length > 0 ? (
            <div className="edition-strip" role="listbox" aria-label="Edition covers">
              {editions.map((ed) => {
                const isSelected = coverUrl === ed.coverUrl;
                return (
                  <button
                    key={ed.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`edition-option ${isSelected ? 'edition-option--active' : ''}`}
                    onClick={() => onSelectCoverUrl(ed.coverUrl, ed.pages)}
                    title={
                      [ed.publisher, ed.year, ed.pages ? `${ed.pages} pp` : null]
                        .filter(Boolean)
                        .join(' · ') || 'Select cover'
                    }
                  >
                    <img
                      src={ed.thumbUrl}
                      alt=""
                      className="edition-option__img"
                      loading="lazy"
                    />
                    {ed.pages && (
                      <span className="edition-option__meta tabular-nums">
                        {ed.pages} pp
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="cover-picker__empty-row">
              <span className="field-hint">
                {editionsError ??
                  (!title.trim() ? 'Enter a title first.' : 'No editions found.')}
              </span>
              {editionsError && (
                <button
                  type="button"
                  className="due-slip__edit-btn"
                  onClick={handleRetryEditions}
                >
                  Retry
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {coverMode === 'upload' && (
        <div className="cover-picker__panel">
          <div className="cover-picker__row">
            {customCoverDataUrl ? (
              <img
                src={customCoverDataUrl}
                alt="Your cover photo"
                className="cover-picker__current"
              />
            ) : (
              <span className="cover-picker__empty-art">Photo</span>
            )}
            <div className="cover-picker__actions">
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  className="cover-action-btn"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading
                    ? 'Preparing…'
                    : customCoverDataUrl
                      ? 'Replace photo'
                      : 'Choose photo'}
                </button>
                {customCoverDataUrl && (
                  <button
                    type="button"
                    className="tray-danger-btn"
                    style={{ height: '36px', fontSize: '0.76rem', padding: '0 10px' }}
                    onClick={onClearUpload}
                  >
                    Remove
                  </button>
                )}
              </div>
              <span className="field-hint">
                Saved only on this device.
              </span>
            </div>
          </div>
          {uploadError && <p className="tray-error">{uploadError}</p>}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
            aria-label="Upload cover photo"
          />
        </div>
      )}

      {coverMode === 'cloth' && (
        <div className="cover-picker__panel">
          <div className="tone-swatches" role="radiogroup" aria-label="Cloth color">
            {PRESET_COVER_TONES.map((tone) => (
              <button
                key={tone}
                type="button"
                role="radio"
                aria-checked={coverTone === tone}
                aria-label={TONE_LABELS[tone]}
                title={TONE_LABELS[tone]}
                className={`tone-swatch tone-swatch--${tone} ${
                  coverTone === tone ? 'tone-swatch--active' : ''
                }`}
                onClick={() => onSelectTone(tone)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
