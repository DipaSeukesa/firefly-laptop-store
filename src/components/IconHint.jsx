import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

/**
 * Pembungkus tombol/elemen berbasis ikon dengan kotak keterangan mengambang (Portal-based):
 * - Desktop (mouse fine pointer): muncul saat hover / keyboard focus-visible
 * - HP / Layar sentuh (Android/iOS): HANYA muncul saat ditahan (long-press >= 450ms),
 *   TIDAK muncul saat tap/klik biasa atau saat scroll.
 */
const IconHint = ({
  title,
  description,
  position = 'bottom',
  align = 'center',
  children,
  className = '',
}) => {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, placement: position });
  const wrapperRef = useRef(null);
  const holdTimerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const lastTouchTimeRef = useRef(0);
  const longPressTriggeredRef = useRef(false);

  const canHoverWithMouse = () => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  };

  const updateCoords = useCallback(() => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const tooltipWidth = 200;
    const margin = 10;

    let left = rect.left + rect.width / 2 - tooltipWidth / 2;
    if (align === 'left') left = rect.left;
    if (align === 'right') left = rect.right - tooltipWidth;

    left = Math.max(margin, Math.min(left, window.innerWidth - tooltipWidth - margin));

    const preferTop = position === 'top' || rect.bottom + 90 > window.innerHeight;
    const top = preferTop ? rect.top - 8 : rect.bottom + 8;

    setCoords({
      top,
      left,
      placement: preferTop ? 'top' : 'bottom',
    });
  }, [align, position]);

  useEffect(() => {
    if (!visible) return undefined;
    updateCoords();
    window.addEventListener('scroll', updateCoords, true);
    window.addEventListener('resize', updateCoords);
    return () => {
      window.removeEventListener('scroll', updateCoords, true);
      window.removeEventListener('resize', updateCoords);
    };
  }, [visible, updateCoords]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const showHint = () => {
    updateCoords();
    setVisible(true);
  };

  const handleMouseEnter = () => {
    if (!canHoverWithMouse()) return;
    if (Date.now() - lastTouchTimeRef.current < 800) return;
    showHint();
  };

  const handleMouseLeave = () => {
    if (!canHoverWithMouse()) return;
    setVisible(false);
  };

  const handleFocus = (e) => {
    if (!canHoverWithMouse()) return;
    if (Date.now() - lastTouchTimeRef.current < 800) return;
    if (e.target?.matches && !e.target.matches(':focus-visible')) return;
    showHint();
  };

  const handleTouchStart = () => {
    lastTouchTimeRef.current = Date.now();
    longPressTriggeredRef.current = false;
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);

    holdTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      showHint();
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(25);
      }
    }, 450);
  };

  const handleTouchMove = () => {
    // Batalkan hold jika pengguna sedang menggeser/scroll layar
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleTouchEnd = () => {
    lastTouchTimeRef.current = Date.now();
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (longPressTriggeredRef.current) {
      hideTimerRef.current = setTimeout(() => {
        setVisible(false);
        longPressTriggeredRef.current = false;
      }, 1800);
    }
  };

  const handleClickCapture = (e) => {
    // Jika baru saja memunculkan keterangan lewat hold lama, cegah klik tombol tidak sengaja
    if (longPressTriggeredRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={`relative inline-flex ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={() => setVisible(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onClickCapture={handleClickCapture}
    >
      {children}

      {visible &&
        (title || description) &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: '200px',
              transform: coords.placement === 'top' ? 'translateY(-100%)' : 'translateY(0)',
            }}
            className="pointer-events-none z-[9999] rounded-2xl border border-slate-700/90 bg-slate-900/95 px-3 py-2 text-left shadow-2xl backdrop-blur-xl"
          >
            {title && (
              <div className="font-display text-xs font-bold text-cyan-300">
                {title}
              </div>
            )}
            {description && (
              <div className="mt-0.5 text-[11px] leading-snug text-slate-300">
                {description}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

export default IconHint;
