import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface FitViewportProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Proportionally scales its child only when natural unscaled dimensions exceed
 * the available viewport area, guaranteeing zero page scroll without clipping.
 */
export const FitViewport: React.FC<FitViewportProps> = ({
  children,
  className = '',
}) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const recomputeScale = useCallback(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const style = window.getComputedStyle(outer);
    const padX =
      parseFloat(style.paddingLeft || '0') +
      parseFloat(style.paddingRight || '0');
    const padY =
      parseFloat(style.paddingTop || '0') +
      parseFloat(style.paddingBottom || '0');

    const availW = Math.max(240, outer.clientWidth - padX - 8);
    const availH = Math.max(240, outer.clientHeight - padY - 12);

    // offsetWidth/offsetHeight & scrollWidth/scrollHeight reflect unscaled CSS layout size
    const naturalW = Math.max(inner.offsetWidth, inner.scrollWidth);
    const naturalH = Math.max(inner.offsetHeight, inner.scrollHeight);

    if (naturalW <= 0 || naturalH <= 0) return;

    const nextScale = Math.max(
      0.55,
      Math.min(1, availW / naturalW, availH / naturalH),
    );
    const rounded = nextScale > 0.995 ? 1 : Math.floor(nextScale * 1000) / 1000;

    setScale((prev) => (Math.abs(prev - rounded) > 0.004 ? rounded : prev));
  }, []);

  useLayoutEffect(() => {
    recomputeScale();
  }, [recomputeScale, children]);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const observer = new ResizeObserver(() => {
      recomputeScale();
    });
    observer.observe(outer);
    observer.observe(inner);
    window.addEventListener('resize', recomputeScale);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', recomputeScale);
    };
  }, [recomputeScale]);

  return (
    <div
      ref={outerRef}
      className={`flex-1 min-h-0 w-full h-full flex items-center justify-center overflow-hidden px-3 py-2 sm:px-5 sm:py-2.5 ${className}`}
    >
      <div
        ref={innerRef}
        className="w-full flex flex-col items-center justify-center"
        style={{
          transform: scale < 0.999 ? `scale(${scale})` : undefined,
          transformOrigin: 'center center',
          transition: 'transform 160ms ease-out',
        }}
      >
        {children}
      </div>
    </div>
  );
};
