import { useEffect, useState } from 'react';
import type { Book } from '../../types/marginalia';
import { fetchBookMetadata, type BookMetadata } from '../../utils/catalog';
import {
  formatReadingDate,
  formatTotalLength,
  getBookFormat,
} from '../../utils/pacing';
import { BookCoverThumb, resolveBookCoverSrc } from '../common/BookCoverThumb';
import { BaseTray } from './BaseTray';

interface BookInfoTrayProps {
  isOpen: boolean;
  book: Book | undefined;
  onClose: () => void;
  onEditBook: (bookId: string) => void;
}

export function BookInfoTray({
  isOpen,
  book,
  onClose,
  onEditBook,
}: BookInfoTrayProps) {
  const [metadata, setMetadata] = useState<BookMetadata | null>(null);
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (!isOpen || !book) return;
    setMetadata(null);
    setOffline(false);

    const controller = new AbortController();
    setLoading(true);
    fetchBookMetadata(
      {
        workKey: book.workKey,
        title: book.title,
        author: book.author,
      },
      controller.signal
    )
      .then((res) => {
        if (!controller.signal.aborted) {
          setMetadata(res);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setOffline(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [isOpen, book?.id, book?.workKey, book?.title, book?.author]);

  if (!book) return null;

  const coverSrc = resolveBookCoverSrc(book) ?? metadata?.coverUrl;
  const format = getBookFormat(book);
  const displayIsbn = book.isbn ?? metadata?.isbn;
  const totalReads =
    (book.readHistory?.length ?? 0) + (book.status === 'finished' ? 1 : 0);

  return (
    <BaseTray
      isOpen={isOpen}
      title={book.title}
      subtitle={book.author}
      onClose={onClose}
    >
      <div className="folio-stack">
        <div className="folio-hero">
          <BookCoverThumb
            title={book.title}
            coverTone={book.coverTone}
            coverSrc={coverSrc}
            size="lg"
          />
          <div className="folio-hero__info">
            <div className="tbr-item__badges">
              <span className="copy-badge copy-badge--accent tabular-nums">
                {formatTotalLength(book)}
              </span>
              {metadata?.firstPublishYear && (
                <span className="copy-badge tabular-nums">
                  {metadata.firstPublishYear}
                </span>
              )}
              {book.provenance && (
                <span className="copy-badge">
                  {format === 'audio' && book.provenance === 'Library Loan'
                    ? 'Library · Audio'
                    : book.provenance}
                </span>
              )}
            </div>

            {metadata && metadata.subjects.length > 0 && (
              <div className="tbr-item__badges">
                {metadata.subjects.map((subj) => (
                  <span key={subj} className="copy-badge">
                    {subj}
                  </span>
                ))}
              </div>
            )}

            {displayIsbn && (
              <p className="folio-hero__sub tabular-nums">ISBN {displayIsbn}</p>
            )}
          </div>
        </div>

        {/* Synopsis / Description */}
        <div className="field-group">
          <span className="field-label">About</span>
          {loading ? (
            <p className="field-hint">Loading book info…</p>
          ) : offline ? (
            <p className="field-hint">
              Book synopsis isn’t available offline yet.
            </p>
          ) : metadata?.description ? (
            <p className="catalog-info-desc">{metadata.description}</p>
          ) : (
            <p className="field-hint">
              No synopsis found in the catalog for this edition.
            </p>
          )}
        </div>

        {/* Reading Dates & History */}
        <div className="folio-sessions">
          <span className="field-label">Reading record</span>
          <div className="folio-sessions__list tabular-nums">
            {book.status !== 'tbr' && (
              <div className="folio-sessions__row">
                <span>Started</span>
                <span className="field-hint">
                  {formatReadingDate(book.startedAt)}
                </span>
              </div>
            )}
            {book.status === 'paused' && book.pausedAt && (
              <div className="folio-sessions__row">
                <span>Paused</span>
                <span className="field-hint">
                  {formatReadingDate(book.pausedAt)}
                </span>
              </div>
            )}
            {book.status === 'finished' && book.finishedAt && (
              <div className="folio-sessions__row">
                <span>Finished</span>
                <span className="field-hint">
                  {formatReadingDate(book.finishedAt)}
                </span>
              </div>
            )}
            {book.status === 'dnf' && book.dnfAt && (
              <div className="folio-sessions__row">
                <span>Set aside</span>
                <span className="field-hint">
                  {formatReadingDate(book.dnfAt)}
                </span>
              </div>
            )}
            {totalReads > 1 && (
              <div className="folio-sessions__row">
                <span>Times read</span>
                <span className="field-hint">{totalReads}×</span>
              </div>
            )}
            {book.status === 'tbr' && (book.readHistory?.length ?? 0) === 0 && (
              <p className="field-hint" style={{ margin: 0 }}>
                Not started yet.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          className="folio-action-btn"
          style={{ width: '100%' }}
          onClick={() => onEditBook(book.id)}
        >
          Edit book details
        </button>
      </div>
    </BaseTray>
  );
}
