export type GirisIkonuTur = "cocuk" | "veli" | "cikis";

export interface GirisIkonuProps {
  tur: GirisIkonuTur;
  className?: string;
}

export function GirisIkonu({
  tur,
  className = "h-8 w-8 shrink-0",
}: GirisIkonuProps) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {tur === "cocuk" ? (
        <>
          <circle
            cx="16"
            cy="11"
            r="5"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 26.5C8.5 21.8 11.9 19 16 19C20.1 19 23.5 21.8 24.5 26.5"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 11.5C14.3 12.6 15.1 13 16 13C16.9 13 17.7 12.6 18.5 11.5"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : tur === "veli" ? (
        <>
          <circle
            cx="12.5"
            cy="10"
            r="4.2"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M5.5 26C6.2 21.4 9 18.5 12.5 18.5C16 18.5 18.8 21.4 19.5 26"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="22.5"
            cy="13"
            r="3"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19.5 26C20 22.8 21.3 20.5 23.5 20.5C25.2 20.5 26.5 22.2 27 26"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <path
            d="M13 6.5H8.5C7.4 6.5 6.5 7.4 6.5 8.5V23.5C6.5 24.6 7.4 25.5 8.5 25.5H13"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19.5 11L25.5 16L19.5 21M25 16H12.5"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}
