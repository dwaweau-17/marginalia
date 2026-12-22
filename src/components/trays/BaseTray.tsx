import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from 'react';
import { useEdgeSwipeDismiss } from '../../hooks/useEdgeSwipeDismiss';

interface BaseTrayProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

export function BaseTray({
  isOpen,
  title,
  subtitle,
  headerAction,
  onClose,
  children,
}: BaseTrayProps) {
  const [dragY, setDragY] = useState(0);
  const startYRef = useRef<number | null>(null);

  // Global left-edge swipe dismisses active tray
  useEdgeSwipeDismiss(isOpen, onClose);

  // Escape key dismissal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) setDragY(0);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTouchStart = (e: TouchEvent) => {
    if (e.touches.length !== 1) return;
    startYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (startYRef.current === null || e.touches.length !== 1) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0) {
      setDragY(delta);
    }
  };

  const handleTouchEnd = () => {
    if (dragY > 72) {
      onClose();
    }
    setDragY(0);
    startYRef.current = null;
  };

  return (
    <div
      className="tray-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="tray-sheet"
        style={dragY > 0 ? { transform: `translate3d(0, ${dragY}px, 0)` } : undefined}
      >
        <div
          className="tray-handle-area"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <span className="tray-handle" aria-hidden="true" />
        </div>

        <div
          className="tray-header"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="tray-header__titles">
            <h2 className="tray-header__title">{title}</h2>
            {subtitle && <p className="tray-header__subtitle">{subtitle}</p>}
          </div>
          <div className="tray-header__actions">
            {headerAction}
            <button
              type="button"
              className="tray-close-btn"
              onClick={onClose}
              aria-label={`Close ${title}`}
              title="Close"
            >
              ×
            </button>
          </div>
        </div>

        <div className="tray-body">{children}</div>
      </div>
    </div>
  );
}
