import {
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';
import type { RoomId } from '../../types/marginalia';

const ROOM_ORDER: RoomId[] = ['clubs', 'reading', 'books'];

interface RoomPagerProps {
  activeRoom: RoomId;
  onRoomChange: (room: RoomId) => void;
  onScrollProgress: (progress: number) => void;
  clubs: ReactNode;
  reading: ReactNode;
  books: ReactNode;
}

export function RoomPager({
  activeRoom,
  onRoomChange,
  onScrollProgress,
  clubs,
  reading,
  books,
}: RoomPagerProps) {
  const pagerRef = useRef<HTMLDivElement>(null);
  const animFrameRef = useRef<number | null>(null);
  const isProgrammaticRef = useRef(false);
  const activeRoomRef = useRef(activeRoom);
  const prevRoomRef = useRef(activeRoom);
  activeRoomRef.current = activeRoom;

  // Snap instantaneously to Reading (index 1) on initial mount with zero slide-in animation
  useLayoutEffect(() => {
    const el = pagerRef.current;
    if (!el) return;
    const targetIndex = ROOM_ORDER.indexOf(activeRoom);
    el.style.scrollSnapType = 'none';
    el.scrollLeft = targetIndex * el.clientWidth;
    el.style.scrollSnapType = 'x mandatory';
    onScrollProgress(targetIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep pager cleanly aligned without animation if container resizes (e.g. cold PWA viewport settle)
  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;

    const snapToCurrent = () => {
      if (isProgrammaticRef.current) return;
      const idx = ROOM_ORDER.indexOf(activeRoomRef.current);
      const targetLeft = idx * el.clientWidth;
      if (Math.abs(el.scrollLeft - targetLeft) > 1) {
        el.scrollLeft = targetLeft;
        onScrollProgress(idx);
      }
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(snapToCurrent);
      ro.observe(el);
    }
    window.addEventListener('resize', snapToCurrent);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', snapToCurrent);
    };
  }, [onScrollProgress]);

  // Animate ONLY when activeRoom actually changes after initial mount
  useEffect(() => {
    if (prevRoomRef.current === activeRoom) {
      return;
    }
    prevRoomRef.current = activeRoom;

    const el = pagerRef.current;
    if (!el) return;

    const targetIndex = ROOM_ORDER.indexOf(activeRoom);
    const width = el.clientWidth || 1;
    const targetLeft = targetIndex * width;

    if (Math.abs(el.scrollLeft - targetLeft) < 2) {
      onScrollProgress(targetIndex);
      return;
    }

    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
    }

    const startLeft = el.scrollLeft;
    const delta = targetLeft - startLeft;
    const duration = 320;
    const startTime = performance.now();
    isProgrammaticRef.current = true;
    el.style.scrollSnapType = 'none';

    const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const currentLeft = startLeft + delta * easeOutQuart(t);
      el.scrollLeft = currentLeft;
      onScrollProgress(currentLeft / width);

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        el.scrollLeft = targetLeft;
        el.style.scrollSnapType = 'x mandatory';
        isProgrammaticRef.current = false;
        animFrameRef.current = null;
        onScrollProgress(targetIndex);
      }
    };

    animFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      el.style.scrollSnapType = 'x mandatory';
      isProgrammaticRef.current = false;
    };
  }, [activeRoom, onScrollProgress]);

  const handleScroll = () => {
    const el = pagerRef.current;
    if (!el || isProgrammaticRef.current) return;
    const width = el.clientWidth || 1;
    const progress = el.scrollLeft / width;
    onScrollProgress(progress);

    const nearestIndex = Math.max(0, Math.min(2, Math.round(progress)));
    const nearestRoom = ROOM_ORDER[nearestIndex];
    if (nearestRoom !== activeRoomRef.current) {
      prevRoomRef.current = nearestRoom;
      onRoomChange(nearestRoom);
    }
  };

  return (
    <main
      ref={pagerRef}
      className="room-pager"
      onScroll={handleScroll}
      aria-label="Reading views"
    >
      <section className="room-slide" aria-label="Clubs">
        <div className="room-content">{clubs}</div>
      </section>
      <section className="room-slide" aria-label="Reading">
        <div className="room-content">{reading}</div>
      </section>
      <section className="room-slide" aria-label="Books">
        <div className="room-content">{books}</div>
      </section>
    </main>
  );
}
