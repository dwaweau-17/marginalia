import { useEffect, useRef } from 'react';

/**
 * Global left-edge swipe gesture to dismiss open sheets/trays.
 * Activates when a touch starts within `edgeWidthPx` of the left screen edge
 * and drags rightward past `thresholdPx` without significant vertical drift.
 */
export function useEdgeSwipeDismiss(
  enabled: boolean,
  onDismiss: () => void,
  edgeWidthPx = 28,
  thresholdPx = 64
) {
  const startRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      startRef.current = null;
      return;
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (touch.clientX <= edgeWidthPx) {
        startRef.current = { x: touch.clientX, y: touch.clientY };
      } else {
        startRef.current = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!startRef.current || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startRef.current.x;
      const dy = Math.abs(touch.clientY - startRef.current.y);
      if (dx >= thresholdPx && dx > dy * 1.4) {
        startRef.current = null;
        onDismiss();
      }
    };

    const onTouchEnd = () => {
      startRef.current = null;
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [enabled, onDismiss, edgeWidthPx, thresholdPx]);
}
