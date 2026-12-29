import { useEffect, useState } from 'react';
import type { Book, StackCopy } from '../../types/marginalia';
import {
  fetchEditionCovers,
  fetchWorkDetails,
  type CatalogBook,
  type EditionCoverOption,
  type WorkDetails,
} from '../../utils/catalog';
import { BookCoverThumb } from '../common/BookCoverThumb';
import { NoteProgressTrack } from '../common/NoteProgressTrack';
import { BaseTray } from './BaseTray';

interface CatalogBookInfoTrayProps {
  isOpen: boolean;
  catalogBook: CatalogBook | null;
  existingBook?: Book;
  matchingStackCopies: StackCopy[];
  loanedCopyIds: Set<string>;
  appreciatedReaders: Record<string, { lastBookTitle: string; savedAt: string }>;
  onClose: () => void;
  onOpenExistingBook: (bookId: string) => void;
  onStartReadingNow: (book: CatalogBook, editionVerified: boolean) => void;
  onOpenShelfPicker: (book: CatalogBook, editionVerified: boolean) => void;
  onCheckoutStackCopy: (
    copy: StackCopy,
    catalogHint?: {
      coverUrl?: string;
      pageCount?: number;
      workKey?: string;
      isbn?: string;
      editionVerified?: boolean;
    }
  ) => void;
}

export function CatalogBookInfoTray({
  isOpen,
  catalogBook,
  existingBook,
  matchingStackCopies,
  loanedCopyIds,
  appreciatedReaders,
  onClose,
  onOpenExistingBook,
  onStartReadingNow,
  onOpenShelfPicker,
  onCheckoutStackCopy,
}: CatalogBookInfoTrayProps) {
  const [selectedCoverUrl, setSelectedCoverUrl] = useState<string | undefined>(undefined);
  const [selectedPages, setSelectedPages] = useState<number | undefined>(undefined);
  const [editionVerified, setEditionVerified] = useState(false);
  const [details, setDetails] = useState<WorkDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [editions, setEditions] = useState<EditionCoverOption[]>([]);
  const [loadingEditions, setLoadingEditions] = useState(false);
  const [copyIndex, setCopyIndex] = useState(0);
  const [expandAbout, setExpandAbout] = useState(false);

  useEffect(() => {
    if (!isOpen || !catalogBook) return;
    setSelectedCoverUrl(catalogBook.coverUrl);
    setSelectedPages(catalogBook.pageCount);
    setEditionVerified(false);
    setDetails(null);
    setEditions([]);
    setCopyIndex(0);
    setExpandAbout(false);

    const controller = new AbortController();
    setLoadingDetails(true);
    setLoadingEditions(true);

    fetchWorkDetails(catalogBook.key, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setDetails(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDetails(false);
      });

    fetchEditionCovers({ workKey: catalogBook.key }, controller.signal)
      .then((eds) => {
        if (!controller.signal.aborted) setEditions(eds);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoadingEditions(false);
      });

    return () => controller.abort();
  }, [isOpen, catalogBook]);

  if (!catalogBook) return null;

  const enrichedBook: CatalogBook = {
    ...catalogBook,
    coverUrl: selectedCoverUrl ?? catalogBook.coverUrl,
    pageCount: selectedPages ?? catalogBook.pageCount,
  };

  // Surface preferred reader first if present, then allow cycling copies cleanly
  const orderedCopies = [...matchingStackCopies].sort((a, b) => {
    const aFav = appreciatedReaders[a.readerId] ? 1 : 0;
    const bFav = appreciatedReaders[b.readerId] ? 1 : 0;
    return bFav - aFav;
  });
  const surfacedCopy =
    orderedCopies.length > 0
      ? orderedCopies[copyIndex % orderedCopies.length]
      : undefined;
  const surfacedAffinity = surfacedCopy
    ? appreciatedReaders[surfacedCopy.readerId]
    : undefined;

  return (
    <BaseTray
      isOpen={isOpen}
      title={catalogBook.title}
      subtitle={catalogBook.author}
      onClose={onClose}
    >
      <div className="folio-stack">
        <div className="folio-hero">
          <BookCoverThumb
            title={catalogBook.title}
            coverTone="slate"
            coverSrc={selectedCoverUrl ?? catalogBook.thumbUrl}
            size="lg"
          />
          <div className="folio-hero__info">
            <div className="tbr-item__badges">
              {catalogBook.firstPublishYear && (
                <span className="copy-badge tabular-nums">
                  {catalogBook.firstPublishYear}
                </span>
              )}
              {selectedPages && (
                <span className="copy-badge copy-badge--accent tabular-nums">
                  {selectedPages} pp
                </span>
              )}
            </div>
            {details && details.subjects.length > 0 && (
              <div className="tbr-item__badges" style={{ marginTop: '2px' }}>
                {details.subjects.slice(0, 3).map((subj) => (
                  <span key={subj} className="copy-badge">
                    {subj}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Consistent zero-wizard actions */}
        {existingBook ? (
          <button
            type="button"
            className="folio-action-btn folio-action-btn--primary"
            style={{ width: '100%' }}
            onClick={() => onOpenExistingBook(existingBook.id)}
          >
            Open in your library
          </button>
        ) : (
          <div className="folio-action-bar">
            <button
              type="button"
              className="folio-action-btn folio-action-btn--primary"
              onClick={() => {
                onStartReadingNow(enrichedBook, editionVerified);
                onClose();
              }}
            >
              Start reading
            </button>
            <button
              type="button"
              className="folio-action-btn"
              onClick={() => onOpenShelfPicker(enrichedBook, editionVerified)}
            >
              <span>Add to library</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          </div>
        )}

        {/* Description */}
        {loadingDetails ? (
          <p className="field-hint">Loading book details…</p>
        ) : (
          details?.description && (
            <div className="field-group" style={{ gap: '4px' }}>
              <span className="field-label">About</span>
              <p
                className={`catalog-info-desc ${
                  !expandAbout && details.description.length > 260
                    ? 'catalog-info-desc--clamped'
                    : ''
                }`}
              >
                {details.description}
              </p>
              {details.description.length > 260 && (
                <button
                  type="button"
                  className="pin-card-action"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => setExpandAbout((v) => !v)}
                >
                  {expandAbout ? 'Show less' : 'Read more'}
                </button>
              )}
            </div>
          )
        )}

        {/* Surfaced Annotated Copy from The Stacks (1 at a time + shuffle when 2+) */}
        {surfacedCopy && (
          <div className="stack-offer-card">
            <div className="stack-offer-card__top">
              <div>
                <span className="stack-offer-bar__title">
                  {orderedCopies.length > 1
                    ? `${orderedCopies.length} annotated copies in The Stacks`
                    : 'Annotated copy in The Stacks'}
                </span>
                <span className="stack-offer-bar__sub">
                  Marked by {surfacedCopy.readerLabel} · {surfacedCopy.notes.length} notes
                </span>
              </div>
              <div className="stack-offer-card__controls">
                {orderedCopies.length > 1 && (
                  <button
                    type="button"
                    className="stack-shuffle-btn"
                    onClick={() => setCopyIndex((i) => i + 1)}
                    aria-label="Try another copy"
                    title="Try another copy"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                      <path d="M21 3v6h-6" />
                    </svg>
                  </button>
                )}
                <button
                  type="button"
                  className="tbr-item__btn"
                  disabled={loanedCopyIds.has(surfacedCopy.id)}
                  onClick={() => {
                    onCheckoutStackCopy(surfacedCopy, {
                      coverUrl: enrichedBook.coverUrl,
                      pageCount: enrichedBook.pageCount,
                      workKey: enrichedBook.key,
                      isbn: enrichedBook.isbn,
                      editionVerified,
                    });
                  }}
                >
                  {loanedCopyIds.has(surfacedCopy.id) ? 'Borrowed' : 'Borrow'}
                </button>
              </div>
            </div>
            <p className="stack-copy__note" style={{ margin: 0 }}>
              {surfacedCopy.copyNote}
            </p>
            <NoteProgressTrack
              compact
              percent={null}
              markers={surfacedCopy.notes.map((n) => ({
                id: n.id,
                percent: n.percent,
                kind: n.kind,
              }))}
            />
            <div className="tbr-item__badges">
              {surfacedAffinity && (
                <span className="copy-badge copy-badge--accent">
                  Reader you enjoyed on {surfacedAffinity.lastBookTitle}
                </span>
              )}
              {surfacedCopy.moodTags.map((tag) => (
                <span key={tag} className="copy-badge">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Edition Cover & Page Selector */}
        {(loadingEditions || editions.length > 0) && (
          <div className="folio-shelves">
            <div className="field-label-row">
              <span className="field-label">Editions</span>
              {selectedPages && (
                <span className="field-hint tabular-nums">{selectedPages} pp</span>
              )}
            </div>
            {loadingEditions ? (
              <p className="field-hint">Loading editions…</p>
            ) : (
              <div className="edition-strip" role="listbox" aria-label="Choose edition">
                {editions.map((ed) => {
                  const isSelected = selectedCoverUrl === ed.coverUrl;
                  return (
                    <button
                      key={ed.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`edition-option ${isSelected ? 'edition-option--active' : ''}`}
                      onClick={() => {
                        setSelectedCoverUrl(ed.coverUrl);
                        if (ed.pages) {
                          setSelectedPages(ed.pages);
                          setEditionVerified(true);
                        }
                      }}
                      title={
                        [ed.publisher, ed.year, ed.pages ? `${ed.pages} pp` : null]
                          .filter(Boolean)
                          .join(' · ') || 'Select edition'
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
      </div>
    </BaseTray>
  );
}
