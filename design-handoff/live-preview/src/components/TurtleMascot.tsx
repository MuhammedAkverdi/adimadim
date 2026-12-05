import React, { useId } from 'react';
import type { MascotMood } from '../types';

export interface TurtleMascotProps {
  mood: MascotMood;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<TurtleMascotProps['size']>, number> = {
  sm: 42,
  md: 72,
  lg: 108,
  xl: 148,
  hero: 224,
};

export const TurtleMascot: React.FC<TurtleMascotProps> = ({
  mood,
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const px = SIZE_MAP[size];

  const shellGradId = `turtle-shell-${uid}`;
  const skinGradId = `turtle-skin-${uid}`;
  const bellyGradId = `turtle-belly-${uid}`;
  const shadowId = `turtle-shadow-${uid}`;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Adım kaplumbağa maskotu"
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <radialGradient id={shellGradId} cx="42%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#6BE0A8" />
          <stop offset="52%" stopColor="#2EB886" />
          <stop offset="100%" stopColor="#1D8A62" />
        </radialGradient>
        <linearGradient id={skinGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94ECC0" />
          <stop offset="100%" stopColor="#4BC68F" />
        </linearGradient>
        <linearGradient id={bellyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF0BD" />
          <stop offset="100%" stopColor="#F4C765" />
        </linearGradient>
        <radialGradient id={shadowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2B2A4C" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#2B2A4C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="78" cy="142" rx="52" ry="11" fill={`url(#${shadowId})`} />

      {/* Cute little tail */}
      <path
        d="M28 112C19 112 14 107 17 101C20 96 28 100 32 106Z"
        fill="#4BC68F"
        stroke="#1E9469"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Back legs */}
      <ellipse
        cx="46"
        cy="128"
        rx="13"
        ry="11"
        fill={`url(#${skinGradId})`}
        stroke="#1E9469"
        strokeWidth="2.8"
      />
      <path
        d="M40 135C41 132 43 132 44 135M47 136C48 133 50 133 51 136"
        stroke="#1E9469"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Front leg */}
      <ellipse
        cx="94"
        cy="129"
        rx="14"
        ry="11"
        fill={`url(#${skinGradId})`}
        stroke="#1E9469"
        strokeWidth="2.8"
      />
      <path
        d="M92 136C93 133 95 133 96 136M99 135C100 132 102 132 103 135"
        stroke="#1E9469"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Golden-butter underbelly rim */}
      <path
        d="M30 112C30 123 50 130 72 130C94 130 109 123 110 112C99 116 42 117 30 112Z"
        fill={`url(#${bellyGradId})`}
        stroke="#D49E32"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M49 121C58 124 82 124 91 121"
        stroke="#E4AF44"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Main Dome Shell */}
      <path
        d="M24 109C23 71 45 45 71 45C98 45 117 72 115 109C100 116 40 116 24 109Z"
        fill={`url(#${shellGradId})`}
        stroke="#177452"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Rounded hexagonal storybook shell patches */}
      <path
        d="M61 61C65 56 77 56 81 61L86 73C87 77 84 82 79 83H63C58 82 55 77 56 73L61 61Z"
        fill="#249D71"
        fillOpacity="0.65"
        stroke="#177452"
        strokeOpacity="0.45"
        strokeWidth="2"
      />
      <path
        d="M36 77C39 71 48 70 52 75L54 88C54 93 50 97 45 97H34C30 96 29 90 31 85L36 77Z"
        fill="#39C792"
        fillOpacity="0.55"
        stroke="#177452"
        strokeOpacity="0.4"
        strokeWidth="2"
      />
      <path
        d="M90 75C94 70 103 72 106 78L108 88C109 93 105 97 100 97H91C86 96 84 91 86 86L90 75Z"
        fill="#39C792"
        fillOpacity="0.55"
        stroke="#177452"
        strokeOpacity="0.4"
        strokeWidth="2"
      />

      {/* Soft specular highlight on shell */}
      <ellipse
        cx="54"
        cy="63"
        rx="13"
        ry="5.5"
        transform="rotate(-24 54 63)"
        fill="#FFFFFF"
        fillOpacity="0.34"
      />

      {/* Scalloped shell rim */}
      <path
        d="M23 107C33 114 48 115 62 114C78 115 98 114 116 107"
        stroke="#E4AF44"
        strokeWidth="4.2"
        strokeLinecap="round"
      />

      {/* Tiny golden star charm on the shell */}
      <path
        d="M71 67L72.6 70.6L76.5 71L73.5 73.6L74.4 77.4L71 75.3L67.6 77.4L68.5 73.6L65.5 71L69.4 70.6Z"
        fill="#FFE07D"
        stroke="#D49E32"
        strokeWidth="1"
        strokeLinejoin="round"
      />

      {/* Neck & Friendly Head */}
      <path
        d="M100 97C106 95 111 90 113 84C116 74 126 67 137 70C147 73 151 85 147 96C143 107 130 113 117 110C110 109 104 106 100 102Z"
        fill={`url(#${skinGradId})`}
        stroke="#1E9469"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Cozy explorer bandana around neck */}
      <path
        d="M103 101C109 108 118 111 124 109C121 114 115 117 109 116C106 113 104 107 103 101Z"
        fill="#FF8B70"
        stroke="#D9654B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M106 103C111 106 117 108 123 108"
        stroke="#FFE5DE"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Rosy cheeks */}
      <ellipse cx="122" cy="96" rx="5.2" ry="3.3" fill="#FF9478" fillOpacity="0.68" />
      <ellipse cx="141" cy="95" rx="4.2" ry="2.8" fill="#FF9478" fillOpacity="0.62" />

      {/* Eyes & Expressions by mood */}
      {mood === 'excited' ? (
        <>
          {/* Happy curved ^^ eyes */}
          <path
            d="M119 85C121 79 127 79 129 85"
            stroke="#2B2A4C"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M135 84C137 79 142 79 143 84"
            stroke="#2B2A4C"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Cheerful open mouth */}
          <path
            d="M127 98C130 105 137 105 139 98Z"
            fill="#2B2A4C"
            stroke="#2B2A4C"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M130 102C132 100 135 100 136 102C134 104 132 104 130 102Z"
            fill="#FF9478"
          />
          {/* Tiny sparkle accents */}
          <path
            d="M142 54L144 59L149 61L144 63L142 68L140 63L135 61L140 59Z"
            fill="#FFC94A"
          />
          <circle cx="117" cy="59" r="3" fill="#5AB6F0" />
        </>
      ) : (
        <>
          {/* Left big eye */}
          <circle cx="123" cy="83" r="6.2" fill="#FFFFFF" stroke="#1E9469" strokeWidth="1.5" />
          <circle cx="124.2" cy="83.4" r="4" fill="#2B2A4C" />
          <circle cx="125.6" cy="81.6" r="1.6" fill="#FFFFFF" />
          <circle cx="122.7" cy="85" r="0.8" fill="#FFFFFF" />

          {/* Right big eye */}
          <circle cx="139" cy="82.5" r="5.5" fill="#FFFFFF" stroke="#1E9469" strokeWidth="1.5" />
          <circle cx="140" cy="82.8" r="3.5" fill="#2B2A4C" />
          <circle cx="141.2" cy="81.2" r="1.4" fill="#FFFFFF" />
          <circle cx="138.8" cy="84.3" r="0.7" fill="#FFFFFF" />

          {mood === 'thinking' && (
            <>
              {/* Slightly raised brow */}
              <path
                d="M118 74C121 71.5 126 71.5 128 74"
                stroke="#1E9469"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Curious 'o' mouth */}
              <ellipse
                cx="133"
                cy="99.5"
                rx="3.2"
                ry="3.8"
                fill="#2B2A4C"
              />
              {/* Thought bubble + tiny leaf */}
              <circle cx="132" cy="61" r="2.2" fill="#FFFFFF" stroke="#DFCEA9" strokeWidth="1.5" />
              <circle cx="137" cy="54" r="3.4" fill="#FFFFFF" stroke="#DFCEA9" strokeWidth="1.5" />
              <circle cx="144" cy="43" r="9" fill="#FFFFFF" stroke="#DFCEA9" strokeWidth="2" />
              <path
                d="M140 45C141 40 146 38 148 39C148 43 145 46 140 45Z"
                fill="#2EB886"
              />
            </>
          )}

          {mood === 'happy' && (
            <path
              d="M126 98C130 103 136 103 139 97"
              stroke="#2B2A4C"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}

          {mood === 'encouraging' && (
            <>
              {/* Supportive gentle smile */}
              <path
                d="M127 98.5C130.5 102 135.5 101.8 138 97.5"
                stroke="#2B2A4C"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Soft warm eyebrow */}
              <path
                d="M119 75.5C122 74 125 74 127.5 75.5"
                stroke="#1E9469"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Tiny warm heart badge */}
              <path
                d="M137 56C137 53.5 140.5 52.5 142 55C143.5 52.5 147 53.5 147 56C147 59.5 142 63 142 63C142 63 137 59.5 137 56Z"
                fill="#FF9478"
                stroke="#FFFFFF"
                strokeWidth="1.6"
              />
            </>
          )}
        </>
      )}
    </svg>
  );
};

export interface FruitIconProps {
  type: 'apple' | 'pear' | 'basket';
  size?: number;
  className?: string;
}

export const FruitIcon: React.FC<FruitIconProps> = ({
  type,
  size = 36,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  if (type === 'apple') {
    const gradId = `apple-grad-${uid}`;
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Elma"
        className={`shrink-0 select-none ${className}`}
      >
        <defs>
          <radialGradient id={gradId} cx="35%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#FFB09A" />
            <stop offset="50%" stopColor="#FF755D" />
            <stop offset="100%" stopColor="#D94D3A" />
          </radialGradient>
        </defs>
        <ellipse cx="24" cy="43" rx="11" ry="2.8" fill="#2B2A4C" fillOpacity="0.1" />
        {/* Stem */}
        <path
          d="M24 14C24 10 26 7 29 6"
          stroke="#7A4E2D"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Leaf */}
        <path
          d="M24 12C19 9 16 11 16 14C19 16 22 15 24 12Z"
          fill="#2EB886"
          stroke="#1E9469"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Apple body */}
        <path
          d="M24 15C19 12 10 15 10 25C10 34 16 41 21 41C23 41 23.5 39.8 24 39.8C24.5 39.8 25 41 27 41C32 41 38 34 38 25C38 15 29 12 24 15Z"
          fill={`url(#${gradId})`}
          stroke="#BA3F2E"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Highlight shine */}
        <ellipse
          cx="17.5"
          cy="22"
          rx="3"
          ry="5.5"
          transform="rotate(-18 17.5 22)"
          fill="#FFFFFF"
          fillOpacity="0.45"
        />
      </svg>
    );
  }

  if (type === 'pear') {
    const gradId = `pear-grad-${uid}`;
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Armut"
        className={`shrink-0 select-none ${className}`}
      >
        <defs>
          <radialGradient id={gradId} cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFE680" />
            <stop offset="58%" stopColor="#C9DB57" />
            <stop offset="100%" stopColor="#8DB63A" />
          </radialGradient>
        </defs>
        <ellipse cx="24" cy="43" rx="11" ry="2.8" fill="#2B2A4C" fillOpacity="0.1" />
        {/* Stem */}
        <path
          d="M24 12C24 8 25.5 6 28 5"
          stroke="#7A4E2D"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Leaf */}
        <path
          d="M24.5 10.5C28 7 33 8 33 11.5C30 13.5 26.5 13 24.5 10.5Z"
          fill="#2EB886"
          stroke="#1E9469"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Pear body */}
        <path
          d="M24 11.5C20 11.5 18 15 18 19.5C18 23.5 12.5 26.5 12.5 32.5C12.5 38 17.5 41.5 24 41.5C30.5 41.5 35.5 38 35.5 32.5C35.5 26.5 30 23.5 30 19.5C30 15 28 11.5 24 11.5Z"
          fill={`url(#${gradId})`}
          stroke="#6E9428"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Soft cheek blush & shine */}
        <ellipse
          cx="18.5"
          cy="31"
          rx="2.6"
          ry="4.8"
          transform="rotate(-14 18.5 31)"
          fill="#FFFFFF"
          fillOpacity="0.45"
        />
      </svg>
    );
  }

  // basket
  const basketGradId = `basket-grad-${uid}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Meyve sepeti"
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <linearGradient id={basketGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F5C97B" />
          <stop offset="100%" stopColor="#C98A3E" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="14" ry="2.8" fill="#2B2A4C" fillOpacity="0.1" />
      {/* Handle */}
      <path
        d="M14 23C14 11 34 11 34 23"
        stroke="#A46B2A"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Peeking fruits inside */}
      <circle cx="19" cy="21" r="6" fill="#FF755D" stroke="#BA3F2E" strokeWidth="1.6" />
      <circle cx="28.5" cy="20.5" r="5.8" fill="#C9DB57" stroke="#6E9428" strokeWidth="1.6" />
      <path d="M22 15C24 13 26 14 26 16" stroke="#2EB886" strokeWidth="2.2" strokeLinecap="round" />

      {/* Basket base */}
      <path
        d="M9 24H39L35.5 39.5C35 41 33.5 42 31.5 42H16.5C14.5 42 13 41 12.5 39.5L9 24Z"
        fill={`url(#${basketGradId})`}
        stroke="#945D22"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Weave lines */}
      <path
        d="M11 30H37M12 36H36M18 24V42M24 24V42M30 24V42"
        stroke="#945D22"
        strokeOpacity="0.55"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Top braided rim */}
      <rect
        x="7"
        y="21"
        width="34"
        height="5.5"
        rx="2.75"
        fill="#FFD893"
        stroke="#945D22"
        strokeWidth="2"
      />
    </svg>
  );
};
