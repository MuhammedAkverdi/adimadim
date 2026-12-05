export type GezinmeIkonuTur = "geri" | "ileri" | "ana-sayfa";

export interface GezinmeIkonuProps {
  tur: GezinmeIkonuTur;
  className?: string;
}

export function GezinmeIkonu({ tur, className = "h-6 w-6 shrink-0" }: GezinmeIkonuProps) {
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
      {tur === "geri" ? (
        <path
          d="M25.33 16H6.67M14.67 24L6.67 16L14.67 8"
          stroke="currentColor"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : tur === "ileri" ? (
        <path
          d="M6.67 16H25.33M17.33 24L25.33 16L17.33 8"
          stroke="currentColor"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M5.5 14.5L16 5.5L26.5 14.5M8.5 12.5V25.5C8.5 26.05 8.95 26.5 9.5 26.5H22.5C23.05 26.5 23.5 26.05 23.5 25.5V12.5M13.5 26.5V19.5C13.5 18.95 13.95 18.5 14.5 18.5H17.5C18.05 18.5 18.5 18.95 18.5 19.5V26.5"
          stroke="currentColor"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
