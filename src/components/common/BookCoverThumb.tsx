import { useEffect, useState } from 'react';
import type { Book, CoverTone } from '../../types/marginalia';

export function resolveBookCoverSrc(
  book: Pick<Book, 'coverMode' | 'coverUrl' | 'customCoverDataUrl'>
): string | null {
  if (book.coverMode === 'cloth') return null;
  if (book.coverMode === 'upload') {
    return book.customCoverDataUrl || null;
  }
  if (book.coverMode === 'catalog') {
    return book.coverUrl || null;
  }
  // Legacy / unspecified mode: prefer upload -> catalog -> cloth
  return book.customCoverDataUrl || book.coverUrl || null;
}

interface BookCoverThumbProps {
  title: string;
  coverTone: CoverTone;
  coverSrc?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export function BookCoverThumb({
  title,
  coverTone,
  coverSrc,
  size = 'sm',
}: BookCoverThumbProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [coverSrc]);

  const showImg = Boolean(coverSrc) && !failed;
  const monogram = title.trim().slice(0, 1).toUpperCase() || 'B';

  return (
    <span
      className={`cover-thumb cover-thumb--${size} cover-thumb--${coverTone}`}
      aria-hidden="true"
    >
      {showImg ? (
        <img
          src={coverSrc!}
          alt=""
          className="cover-thumb__img"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <>
          <span className="cover-thumb__spine" />
          <span className="cover-thumb__letter">{monogram}</span>
        </>
      )}
    </span>
  );
}
