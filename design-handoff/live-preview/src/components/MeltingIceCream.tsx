import React, { useId } from 'react';
import type { StudyMode } from '../types';

export interface MeltingIceCreamProps {
  progressPercent: number;
  mode: StudyMode;
  onBreakClick?: () => void;
}

export const MeltingIceCream: React.FC<MeltingIceCreamProps> = ({
  progressPercent,
  mode,
  onBreakClick,
}) => {
  const uid = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(100, progressPercent));
  const meltFactor = 1 - clamped / 100; // 0 = fresh scoop, 1 = mostly melted
  const scoopScale = 0.52 + (clamped / 100) * 0.48;
  const dripLength = 3 + meltFactor * 11;
  const isBreakReady = clamped <= 15;

  const scoopGradId = `ice-scoop-${uid}`;
  const coneGradId = `ice-cone-${uid}`;

  const labelText = isBreakReady ? 'Mola hazır!' : 'Mola yaklaşıyor';

  const content = (
    <>
      <svg
        width="34"
        height="40"
        viewBox="0 0 36 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 overflow-visible"
      >
        <defs>
          <radialGradient id={scoopGradId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFD8CE" />
            <stop offset="55%" stopColor="#FFAB96" />
            <stop offset="100%" stopColor="#F0836C" />
          </radialGradient>
          <linearGradient id={coneGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FAD28B" />
            <stop offset="100%" stopColor="#DDA24B" />
          </linearGradient>
        </defs>

        {/* Waffle cone */}
        <path
          d="M9.5 21H26.5L19.4 40.5C18.9 41.8 17.1 41.8 16.6 40.5L9.5 21Z"
          fill={`url(#${coneGradId})`}
          stroke="#B57B2E"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Gentle waffle criss-cross */}
        <path
          d="M12 24.5L22.5 31.5M14.5 31L20.5 35.5M23.5 24.5L14 31.5M21.5 31L16 35.5"
          stroke="#B57B2E"
          strokeOpacity="0.45"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Pastel ice-cream scoop that gently shrinks as time flows */}
        <g
          style={{
            transform: `translate(18px, 21px) scale(${scoopScale.toFixed(3)}) translate(-18px, -21px)`,
            transition: 'transform 600ms ease-out',
          }}
        >
          {/* Soft melted rim */}
          <path
            d="M7.5 18C7.5 11.4 12.2 6.5 18 6.5C23.8 6.5 28.5 11.4 28.5 18C28.5 20.4 26.8 22 24.5 22C23.2 22 22.3 21.3 21 21.3C19.5 21.3 18.8 22.3 17.5 22.3C16.1 22.3 15.2 21.2 13.8 21.2C12.3 21.2 11.6 22.2 10.2 22.2C8.5 22.2 7.5 20.4 7.5 18Z"
            fill={`url(#${scoopGradId})`}
            stroke="#DB7059"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Scoop shine */}
          <ellipse
            cx="14"
            cy="12.5"
            rx="2.3"
            ry="3.6"
            transform="rotate(-24 14 12.5)"
            fill="#FFFFFF"
            fillOpacity="0.55"
          />
        </g>

        {/* Soft melt drop */}
        <path
          d={`M23.5 20.5C23.5 20.5 26 ${20.5 + dripLength * 0.55} 26 ${20.5 + dripLength}C26 ${22.2 + dripLength} 24.9 23.4 23.5 23.4C22.1 23.4 21 ${22.2 + dripLength} 21 ${20.5 + dripLength}C21 ${20.5 + dripLength * 0.55} 23.5 20.5 23.5 20.5Z`}
          fill="#FFAB96"
          stroke="#DB7059"
          strokeWidth="1.2"
          style={{
            opacity: meltFactor > 0.08 ? 0.95 : 0,
            transition: 'opacity 400ms ease, d 600ms ease',
          }}
        />
      </svg>

      <div className="flex flex-col items-start leading-tight text-left">
        <span
          className="font-display text-xs sm:text-sm font-bold tracking-tight"
          style={{ color: 'var(--ink-primary)' }}
        >
          {labelText}
        </span>
        {/* Calm visual progress bar — sky/peach, no stressful numbers */}
        <span
          className="mt-1 h-1.5 w-20 overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--accent-sky-soft)' }}
          aria-hidden="true"
        >
          <span
            className="block h-full rounded-full transition-all duration-500"
            style={{
              width: `${clamped}%`,
              backgroundColor: isBreakReady ? 'var(--accent-peach)' : 'var(--accent-sky)',
            }}
          />
        </span>
      </div>
    </>
  );

  const containerStyle: React.CSSProperties = {
    backgroundColor: isBreakReady ? 'var(--accent-peach-soft)' : 'var(--bg-surface)',
    borderColor: isBreakReady ? 'var(--accent-peach)' : 'var(--border-soft)',
    boxShadow: mode === 'focus'
      ? '0 3px 0 var(--border-soft)'
      : '0 4px 0 var(--border-soft)',
  };

  if (onBreakClick) {
    return (
      <button
        type="button"
        onClick={onBreakClick}
        title="Mola zamanını gör veya mola ver"
        aria-label={`${labelText} — Mola ekranını aç`}
        className="clay-btn inline-flex items-center gap-2.5 rounded-2xl border-2 px-3 py-1.5"
        style={containerStyle}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-2.5 rounded-2xl border-2 px-3 py-1.5"
      style={containerStyle}
      aria-label={labelText}
    >
      {content}
    </div>
  );
};
