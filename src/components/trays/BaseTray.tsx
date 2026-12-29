import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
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

type TrayPhase = 'closed' | 'entering' | 'open' | 'closing';

const CLOSE_MS = 210;

export function BaseTray({
  isOpen,
  title,
  subtitle,
  headerAction,
  onClose,
  children,
}: BaseTrayProps) {
  const [phase, setPhase] = useState<TrayPhase>(isOpen ? 'open' : 'closed');
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef<number | null>(null);

  // Global left-edge swipe dismisses active tray
  useEdgeSwipeDismiss(isOpen, onClose);

  // Drive entering -> open -> closing -> closed without conflicting @keyframes
  useEffect(() => {
    if (isOpen) {
      setDragY(0);
      setIsDragging(false);
      setPhase((cur) => (cur === 'open' ? 'open' : 'entering'));
      return;
    }

    setIsDragging(false);
    setPhase((cur) => (cur === 'closed' ? 'closed' : 'closing'));
  }, [isOpen]);

  // Paint initial offscreen frame first, then transition smoothly up to 0
  useEffect(() => {
    if (phase !== 'entering') return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setPhase('open');
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [phase]);

  // Unmount cleanly once the slide-down transition finishes
  useEffect(() => {
    if (phase !== 'closing') return;
    const timer = window.setTimeout(() => {
      setPhase('closed');
      setDragY(0);
    }, CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Escape key dismissal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (phase === 'closed') return null;

  const isClosing = phase === 'closing';
  const isEntering = phase === 'entering';

  const handleTouchStart = (e: TouchEvent) => {
    if (e.touches.length !== 1 || isClosing) return;
    startYRef.current = e.touches[0].clientY;
    setIsDragging(true);
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (startYRef.current === null || e.touches.length !== 1 || isClosing) return;
    const delta = e.touches[0].clientY - startYRef.current;
    setDragY(delta > 0 ? delta : 0);
  };

  const handleTouchEnd = () => {
    if (startYRef.current === null) return;
    startYRef.current = null;
    setIsDragging(false);

    if (dragY > 72) {
      // Transition straight from the painted dragY -> 100% with zero intermediate frame at 0
      setPhase('closing');
      onClose();
    } else {
      setDragY(0);
    }
  };

  const backdropStyle: CSSProperties = isDragging
    ? {
        opacity: Math.max(0.15, 1 - dragY / 360),
        transition: 'none',
      }
    : {};

  const sheetStyle: CSSProperties = isDragging
    ? {
        transform: `translate3d(0, ${dragY}px, 0)`,
        transition: 'none',
      }
    : isEntering || isClosing
      ? {
          transform: 'translate3d(0, 100%, 0)',
        }
      : {
          transform: 'translate3d(0, 0, 0)',
        };

  return (
    <div
      className={`tray-backdrop ${
        isEntering || isClosing ? 'tray-backdrop--hidden' : ''
      } ${isClosing ? 'tray-backdrop--closing' : ''}`}
      style={backdropStyle}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isClosing) onClose();
      }}
    >
      <div
        className={`tray-sheet ${isEntering ? 'tray-sheet--entering' : ''} ${
          isClosing ? 'tray-sheet--closing' : ''
        }`}
        style={sheetStyle}
      >
        <div
          className="tray-handle-area"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          <span className="tray-handle" aria-hidden="true" />
        </div>

        <div
          className="tray-header"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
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
