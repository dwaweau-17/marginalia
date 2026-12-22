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
import { BaseTray } from './BaseTray';

interface CatalogBookInfoTrayProps {
  isOpen: boolean;
  catalogBook: CatalogBook | null;
  existingBook?: Book;
  matchingStackCopy?: StackCopy;
  isStackCopyLoaned: boolean;
  onClose: () => void;
  onOpenExistingBook: (bookId: string) => void;
  onQuickAddToUpNext: (book: CatalogBook) => void;
  onCustomizeAdd: (book: CatalogBook) => void;
  onCheckoutStackCopy: (copy: StackCopy) => void;
}

export function CatalogBookInfoTray({
  isOpen,
  catalogBook,
  existingBook,
  matchingStackCopy,
  isStackCopyLoaned,
  onClose,
  onOpenExistingBook,
  onQuickAddToUpNext,
  onCustomizeAdd,
  onCheckoutStackCopy,
}: CatalogBookInfoTrayProps) {
  const [selectedCoverUrl, setSelectedCoverUrl] = useState<string | undefined>(undefined);
  const [selectedPages, setSelectedPages] = useState<number | undefined>(undefined);
  const [details, setDetails] = useState<WorkDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [editions, setEditions] = useState<EditionCoverOption[]>([]);
  const [loadingEditions, setLoadingEditions] = useState(false);

  useEffect(() => {
    if (!isOpen || !catalogBook) return;
    setSelectedCoverUrl(catalogBook.coverUrl);
    setSelectedPages(catalogBook.pageCount);
    setDetails(null);
    setEditions([]);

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
                  First published {catalogBook.firstPublishYear}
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

        {/* Actions */}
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
              onClick={() => onCustomizeAdd(enrichedBook)}
            >
              Add to library
            </button>
            <button
              type="button"
              className="folio-action-btn"
              onClick={() => {
                onQuickAddToUpNext(enrichedBook);
                onClose();
              }}
            >
              + Up Next
            </button>
          </div>
        )}

        {/* Description */}
        {loadingDetails ? (
          <p className="field-hint">Loading book details…</p>
        ) : (
          details?.description && (
            <div className="field-group">
              <span className="field-label">About</span>
              <p className="catalog-info-desc">{details.description}</p>
            </div>
          )
        )}

        {/* Matching Annotated Copy in The Stacks */}
        {matchingStackCopy && (
          <div className="stack-offer-bar">
            <div>
              <span className="stack-offer-bar__title">
                Annotated copy in The Stacks
              </span>
              <span className="stack-offer-bar__sub">
                Marked by {matchingStackCopy.readerLabel} · {matchingStackCopy.notes.length} notes
              </span>
            </div>
            <button
              type="button"
              className="tbr-item__btn"
              disabled={isStackCopyLoaned}
              onClick={() => {
                onCheckoutStackCopy(matchingStackCopy);
                onClose();
              }}
            >
              {isStackCopyLoaned ? 'On loan' : 'Check out'}
            </button>
          </div>
        )}

        {/* Edition Cover & Page Selector */}
        {(loadingEditions || editions.length > 0) && (
          <div className="folio-shelves">
            <div className="field-label-row">
              <span className="field-label">Editions</span>
              <span className="field-hint">
                Tap a cover to match your copy & page count
              </span>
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
                        if (ed.pages) setSelectedPages(ed.pages);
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
