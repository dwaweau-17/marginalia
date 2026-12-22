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
  const [hasLoadedEditions, setHasLoadedEditions] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setEditions([]);
    setHasLoadedEditions(false);
    setEditionsError(null);
  }, [workKey, title, author]);

  const handleLoadEditions = async () => {
    if (!workKey && !title.trim()) {
      setEditionsError('Enter a title first to look up editions.');
      return;
    }
    setLoadingEditions(true);
    setEditionsError(null);
    try {
      const found = await fetchEditionCovers({ workKey, title, author });
      setEditions(found);
      setHasLoadedEditions(true);
      onEditionsLoaded?.(found);
      if (found.length === 0) {
        setEditionsError('No edition covers found for this title.');
      }
    } catch {
      setEditionsError('Could not load editions right now (offline or unavailable).');
    } finally {
      setLoadingEditions(false);
    }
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
          <div className="cover-picker__row">
            {coverUrl ? (
              <img src={coverUrl} alt="Selected edition cover" className="cover-picker__current" />
            ) : (
              <span className="cover-picker__empty-art">No art</span>
            )}
            <div className="cover-picker__actions">
              <button
                type="button"
                className="tray-outline-btn"
                style={{ height: '34px', fontSize: '0.76rem' }}
                onClick={handleLoadEditions}
                disabled={loadingEditions}
              >
                {loadingEditions
                  ? 'Finding editions…'
                  : hasLoadedEditions
                    ? 'Refresh editions'
                    : coverUrl
                      ? 'Switch edition art'
                      : 'Find edition covers'}
              </button>
              <span className="field-hint">
                Pick the cover that matches your copy.
              </span>
            </div>
          </div>

          {editionsError && <p className="field-hint">{editionsError}</p>}

          {editions.length > 0 && (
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
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className="tray-outline-btn"
                  style={{ height: '34px', fontSize: '0.76rem' }}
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
                    style={{ height: '34px', fontSize: '0.75rem', padding: '0 10px' }}
                    onClick={onClearUpload}
                  >
                    Remove
                  </button>
                )}
              </div>
              <span className="field-hint">
                Saved only on this device — never shared publicly.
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
