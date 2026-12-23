import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type SyntheticEvent,
  type TouchEvent,
} from 'react';
import type { Book } from '../../types/marginalia';
import { isAudioBook } from '../../utils/pacing';
import { resolveBookCoverSrc } from '../common/BookCoverThumb';

interface BookHeroCardProps {
  book: Book;
  percent: number;
  canSwipe: boolean;
  enterDirection: 'next' | 'prev' | null;
  onSwipePrev: () => void;
  onSwipeNext: () => void;
  onEdit: () => void;
  onOpenFolio?: () => void;
}

export function BookHeroCard({
  book,
  percent,
  canSwipe,
  enterDirection,
  onSwipePrev,
  onSwipeNext,
  onEdit,
  onOpenFolio,
}: BookHeroCardProps) {
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [artDims, setArtDims] = useState<{ width: number; height: number } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; locked?: 'x' | 'y' } | null>(null);

  const coverSrc = resolveBookCoverSrc(book);
  useEffect(() => {
    setImgFailed(false);
    setArtDims(null);
  }, [coverSrc, book.id]);

  const handleArtLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (!naturalWidth || !naturalHeight) return;
    const maxW = 228;
    const maxH = 290;
    const scale = Math.min(maxW / naturalWidth, maxH / naturalHeight);
    const width = Math.max(148, Math.min(maxW, Math.round(naturalWidth * scale)));
    const height = Math.max(176, Math.min(maxH, Math.round(naturalHeight * scale)));
    setArtDims({ width, height });
  };

  const showArtCover = Boolean(coverSrc) && !imgFailed;
  const heroWidth = showArtCover && artDims ? artDims.width : showArtCover ? 194 : 218;
  const heroHeight = showArtCover && artDims ? artDims.height : 290;
  const showRibbon = book.currentPage > 0;
  const maxRibbonTravel = Math.max(110, heroHeight - 74);
  const ribbonHeightPx = Math.round(
    46 + (Math.max(0, Math.min(100, percent)) / 100) * maxRibbonTravel
  );
  const audio = isAudioBook(book);
  const stampLabel = book.provenance
    ? audio && book.provenance === 'Library Loan'
      ? 'Library · Audio'
      : book.provenance
    : audio
      ? 'Audiobook'
      : null;

  const handleTouchStart = (e: TouchEvent) => {
    if (!canSwipe || e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchMove = (e: TouchEvent) => {
    const start = touchStartRef.current;
    if (!canSwipe || !start || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (!start.locked && (Math.abs(dx) > 7 || Math.abs(dy) > 7)) {
      start.locked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }

    if (start.locked === 'x') {
      e.stopPropagation();
      const clamped = Math.max(-105, Math.min(105, dx * 0.88));
      setDragOffsetX(clamped);
    }
  };

  const handleTouchEnd = (e: TouchEvent) => {
    const start = touchStartRef.current;
    if (!start) return;
    if (start.locked === 'x') {
      e.stopPropagation();
      if (dragOffsetX <= -36) {
        onSwipeNext();
      } else if (dragOffsetX >= 36) {
        onSwipePrev();
      }
    }
    touchStartRef.current = null;
    setDragOffsetX(0);
  };

  const enterClass =
    enterDirection === 'next'
      ? 'book-hero--enter-next'
      : enterDirection === 'prev'
        ? 'book-hero--enter-prev'
        : '';

  const dragScale = 1 - Math.min(0.045, Math.abs(dragOffsetX) / 2200);

  const stageStyle = {
    '--hero-w': `${heroWidth}px`,
    '--hero-h': `${heroHeight}px`,
  } as CSSProperties;

  const heroStyle: CSSProperties = {
    ...(showArtCover
      ? { width: `${heroWidth}px`, height: `${heroHeight}px` }
      : {}),
    ...(dragOffsetX !== 0
      ? {
          transform: `translate3d(${dragOffsetX}px, 0, 0) scale(${dragScale}) rotate(${dragOffsetX * 0.055}deg)`,
          transition: 'none',
        }
      : {}),
  };

  return (
    <div className="book-hero-wrap">
      <div className="book-hero-stage" style={stageStyle}>
        {canSwipe && (
          <>
            <span className="reading-carousel__peek reading-carousel__peek--left" aria-hidden="true" />
            <span className="reading-carousel__peek reading-carousel__peek--right" aria-hidden="true" />
          </>
        )}

        <article
          className={`book-hero book-hero--${book.coverTone} ${
            showArtCover ? 'book-hero--art' : ''
          } ${enterClass}`}
          style={heroStyle}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onClick={() => {
            if (dragOffsetX === 0 && onOpenFolio) {
              onOpenFolio();
            }
          }}
          aria-label={`${book.title} by ${book.author}, ${percent}%`}
        >
          {showRibbon && (
            <div
              className="book-ribbon"
              style={{ height: `${ribbonHeightPx}px` }}
              data-testid="bookmark-ribbon"
              data-percent={percent}
              aria-hidden="true"
            />
          )}

          <div className="book-hero__cover">
            {showArtCover && (
              <>
                <img
                  src={coverSrc!}
                  alt={`${book.title} cover`}
                  className="book-hero__art-img"
                  onLoad={handleArtLoad}
                  onError={() => setImgFailed(true)}
                />
                <div className="book-hero__art-scrim" aria-hidden="true" />
              </>
            )}

            <div className="book-hero__spine" aria-hidden="true" />
            {!showArtCover && <div className="book-hero__frame" aria-hidden="true" />}

            {!showArtCover ? (
              <div className="book-hero__meta">
                <p className="book-hero__author">{book.author}</p>
                <h2 className="book-hero__title">{book.title}</h2>
                <div className="book-hero__rule" aria-hidden="true" />
              </div>
            ) : (
              <div aria-hidden="true" />
            )}

            <div className="book-hero__footer">
              {stampLabel ? (
                <span className="provenance-stamp">{stampLabel}</span>
              ) : (
                <span aria-hidden="true" />
              )}
              <button
                type="button"
                className="book-hero__edit-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
                aria-label={`Edit ${book.title}`}
                title="Edit book"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>
            </div>
          </div>
        </article>
      </div>

      {/* Fixed-height caption slot so switcher arrows & Log/Pin buttons never jump */}
      <div className="book-hero-caption">
        {showArtCover && (
          <>
            <h2 className="book-hero-caption__title">{book.title}</h2>
            <p className="book-hero-caption__author">{book.author}</p>
          </>
        )}
      </div>
    </div>
  );
}
