import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type SyntheticEvent,
  type TouchEvent,
} from 'react';
import type { Book } from '../../types/marginalia';
import { resolveBookCoverSrc } from '../common/BookCoverThumb';

export interface ReadingStamp {
  id: 'library' | 'borrowed' | 'club';
  label: string;
  hasAlert?: boolean;
  onClick?: () => void;
}

interface BookHeroCardProps {
  book: Book;
  percent: number;
  canSwipe: boolean;
  enterDirection: 'next' | 'prev' | null;
  stamps?: ReadingStamp[];
  onSwipePrev: () => void;
  onSwipeNext: () => void;
  onOpenFolio?: () => void;
}

function StampIcon({ id }: { id: ReadingStamp['id'] }) {
  if (id === 'library') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10h18" />
        <path d="M5 10v8M10 10v8M14 10v8M19 10v8" />
        <path d="M2 18h20" />
        <path d="M12 4L3 10h18L12 4Z" />
      </svg>
    );
  }
  if (id === 'borrowed') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6" />
        <path d="M8 13h5M8 17h7" />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="9" r="3.5" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <circle cx="16.5" cy="9.5" r="2.5" />
      <path d="M16 14.2a4.5 4.5 0 0 1 4.5 4.8" />
    </svg>
  );
}

export function BookHeroCard({
  book,
  percent,
  canSwipe,
  enterDirection,
  stamps = [],
  onSwipePrev,
  onSwipeNext,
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
    const maxW = 224;
    const maxH = 290;
    const scale = Math.min(maxW / naturalWidth, maxH / naturalHeight);
    const width = Math.max(148, Math.min(maxW, Math.round(naturalWidth * scale)));
    const height = Math.max(176, Math.min(maxH, Math.round(naturalHeight * scale)));
    setArtDims({ width, height });
  };

  const showArtCover = Boolean(coverSrc) && !imgFailed;
  const heroWidth = showArtCover && artDims ? artDims.width : showArtCover ? 194 : 212;
  const heroHeight = showArtCover && artDims ? artDims.height : 290;
  const showRibbon = book.currentPage > 0;
  const maxRibbonTravel = Math.max(110, heroHeight - 74);
  const ribbonHeightPx = Math.round(
    46 + (Math.max(0, Math.min(100, percent)) / 100) * maxRibbonTravel
  );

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
          </div>
        </article>

        {/* Universal side-margin icon stamps (clean cover, clear meaning at a glance) */}
        {stamps.length > 0 && (
          <div className="reading-margin-stamps" aria-label="Book indicators">
            {stamps.map((stamp) => (
              <button
                key={stamp.id}
                type="button"
                className={`margin-stamp margin-stamp--${stamp.id}`}
                onClick={stamp.onClick}
                aria-label={stamp.label}
                title={stamp.label}
              >
                <StampIcon id={stamp.id} />
                {stamp.hasAlert && (
                  <span className="margin-stamp__dot" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Consistent caption beneath every cover (art or cloth) — zero empty gap */}
      <div className="book-hero-caption">
        <h2 className="book-hero-caption__title">{book.title}</h2>
        <p className="book-hero-caption__author">{book.author}</p>
      </div>
    </div>
  );
}
