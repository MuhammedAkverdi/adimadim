import React, { useId } from 'react';
import type { StudyMode } from '../types';

export interface StoryBackdropProps {
  mode: StudyMode;
  variant?: 'meadow' | 'sky' | 'celebration';
}

const PALETTES: Record<
  NonNullable<StoryBackdropProps['variant']>,
  {
    skyWash: string;
    hillBack: string;
    hillMid: string;
    hillFront: string;
    cloudFill: string;
    sunColor: string;
    sunRayColor: string;
  }
> = {
  meadow: {
    skyWash: 'rgba(182, 232, 255, 0.45)',
    hillBack: '#CBEAD8',
    hillMid: '#B1E2C7',
    hillFront: '#93D6B3',
    cloudFill: '#FFFFFF',
    sunColor: '#FFD65A',
    sunRayColor: '#FFE89B',
  },
  sky: {
    skyWash: 'rgba(176, 224, 255, 0.5)',
    hillBack: '#CFE3FA',
    hillMid: '#BED8F8',
    hillFront: '#D8D0F7',
    cloudFill: '#FFFFFF',
    sunColor: '#FFE07D',
    sunRayColor: '#FFF0B8',
  },
  celebration: {
    skyWash: 'rgba(255, 228, 173, 0.45)',
    hillBack: '#FBE0B4',
    hillMid: '#C7ECD4',
    hillFront: '#A4E0BD',
    cloudFill: '#FFFDF9',
    sunColor: '#FFC94A',
    sunRayColor: '#FFE499',
  },
};

export const StoryBackdrop: React.FC<StoryBackdropProps> = ({
  mode,
  variant = 'meadow',
}) => {
  const uid = useId().replace(/:/g, '');
  const grainId = `paper-grain-${uid}`;
  const palette = PALETTES[variant];
  const isFocus = mode === 'focus';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transition-opacity duration-500"
      style={{ opacity: 'var(--backdrop-opacity)' }}
    >
      {/* Cheerful sunny sky wash in Standard mode; faded out in Focus mode */}
      <div
        className="absolute inset-x-0 top-0 h-80 transition-opacity duration-500"
        style={{
          opacity: isFocus ? 0 : 1,
          background: `linear-gradient(180deg, ${palette.skyWash} 0%, rgba(255, 247, 224, 0) 100%)`,
        }}
      />

      {/* Handmade storybook paper grain */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.28]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={grainId} width="48" height="48" patternUnits="userSpaceOnUse">
            <circle cx="8" cy="12" r="0.95" fill="#C2AE8B" fillOpacity="0.48" />
            <circle cx="29" cy="7" r="0.75" fill="#C2AE8B" fillOpacity="0.38" />
            <circle cx="40" cy="28" r="0.95" fill="#C2AE8B" fillOpacity="0.42" />
            <circle cx="17" cy="39" r="0.75" fill="#C2AE8B" fillOpacity="0.38" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${grainId})`} />
      </svg>

      {/* Cute illustrated golden sun with soft rays (Standard mode only) */}
      <svg
        className="absolute right-6 sm:right-14 top-14 w-28 sm:w-36 transition-opacity duration-500"
        style={{ opacity: isFocus ? 0 : 0.92 }}
        viewBox="0 0 140 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="70" cy="70" r="56" fill={palette.sunRayColor} fillOpacity="0.35" />
        <g stroke={palette.sunColor} strokeWidth="6" strokeLinecap="round">
          <line x1="70" y1="10" x2="70" y2="22" />
          <line x1="70" y1="118" x2="70" y2="130" />
          <line x1="10" y1="70" x2="22" y2="70" />
          <line x1="118" y1="70" x2="130" y2="70" />
          <line x1="27" y1="27" x2="36" y2="36" />
          <line x1="104" y1="104" x2="113" y2="113" />
          <line x1="113" y1="27" x2="104" y2="36" />
          <line x1="36" y1="104" x2="27" y2="113" />
        </g>
        <circle cx="70" cy="70" r="34" fill={palette.sunColor} stroke="#F5AF28" strokeWidth="3" />
        <ellipse cx="59" cy="58" rx="9" ry="5" transform="rotate(-25 59 58)" fill="#FFF8D6" fillOpacity="0.7" />
      </svg>

      {/* Fluffy soft-shaded storybook clouds (Standard mode only) */}
      <svg
        className="absolute left-[-1%] top-16 w-56 sm:w-72 transition-opacity duration-500"
        style={{ opacity: isFocus ? 0 : 0.92 }}
        viewBox="0 0 240 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M36 76H198C213 76 224 65 224 52C224 40 214 31 202 30C197 16 182 7 164 7C148 7 134 15 128 27C122 22 113 19 104 19C87 19 73 30 70 45C65 42 59 40 52 40C34 40 20 51 20 64C20 71 27 76 36 76Z"
          fill="#DDECF7"
          transform="translate(0, 4)"
        />
        <path
          d="M36 74H198C213 74 224 63 224 50C224 38 214 29 202 28C197 14 182 5 164 5C148 5 134 13 128 25C122 20 113 17 104 17C87 17 73 28 70 43C65 40 59 38 52 38C34 38 20 49 20 62C20 69 27 74 36 74Z"
          fill={palette.cloudFill}
          stroke="#DFD5C0"
          strokeOpacity="0.65"
          strokeWidth="2"
        />
      </svg>

      <svg
        className="absolute right-[8%] top-28 w-44 sm:w-56 transition-opacity duration-500"
        style={{ opacity: isFocus ? 0 : 0.86 }}
        viewBox="0 0 220 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M32 68H182C196 68 206 58 206 46C206 35 197 26 186 25C180 12 166 4 150 4C135 4 121 12 115 23C109 18 100 15 91 15C75 15 62 25 59 39C54 36 48 34 41 34C26 34 14 44 14 56C14 63 22 68 32 68Z"
          fill={palette.cloudFill}
          stroke="#DFD5C0"
          strokeOpacity="0.65"
          strokeWidth="2"
        />
      </svg>

      {/* Celebration sparkles (Standard mode only) */}
      <svg
        className="absolute inset-x-0 top-12 mx-auto h-40 w-full max-w-4xl transition-opacity duration-500"
        style={{ opacity: variant === 'celebration' && !isFocus ? 0.8 : 0 }}
        viewBox="0 0 800 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M120 44L123 52L131 55L123 58L120 66L117 58L109 55L117 52Z" fill="#FFB82E" />
        <path d="M676 36L679 44L687 47L679 50L676 58L673 50L665 47L673 44Z" fill="#FF8B70" />
        <circle cx="215" cy="28" r="4.5" fill="#38A8F5" />
        <circle cx="590" cy="70" r="5" fill="#8468F0" />
      </svg>

      {/* Layered storybook hills (barely-there horizon wash in Focus mode) */}
      <svg
        className="absolute bottom-0 left-0 h-44 sm:h-56 w-full transition-opacity duration-500"
        style={{ opacity: isFocus ? 0.28 : 1 }}
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 145C240 85 480 95 720 135C960 175 1200 105 1440 120V240H0V145Z"
          fill={palette.hillBack}
        />
        <path
          d="M0 175C280 125 520 190 820 155C1080 125 1280 165 1440 150V240H0V175Z"
          fill={palette.hillMid}
        />
        <path
          d="M0 205C340 170 620 225 940 188C1180 160 1340 195 1440 192V240H0V205Z"
          fill={palette.hillFront}
        />

        {/* Meadow daisies & sparkles (Standard mode only) */}
        {!isFocus && variant !== 'sky' && (
          <g opacity="0.9">
            <circle cx="155" cy="202" r="5" fill="#FFFFFF" />
            <circle cx="155" cy="202" r="2.2" fill="#FFB82E" />
            <circle cx="1290" cy="195" r="5.5" fill="#FFFFFF" />
            <circle cx="1290" cy="195" r="2.4" fill="#FF8B70" />
            <circle cx="420" cy="214" r="4.2" fill="#FFFFFF" />
            <circle cx="420" cy="214" r="1.8" fill="#FFB82E" />
            <circle cx="1010" cy="208" r="4.5" fill="#FFFFFF" />
            <circle cx="1010" cy="208" r="2" fill="#8468F0" />
          </g>
        )}
      </svg>
    </div>
  );
};
