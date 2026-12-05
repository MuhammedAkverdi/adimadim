export type StepStoneDurum = "bitti" | "simdi" | "sirada";

export interface StepStoneProps {
  durum: StepStoneDurum;
  adimNo: number;
  className?: string;
}

const DURUM_ETIKET: Record<StepStoneDurum, string> = {
  bitti: "bitti",
  simdi: "şimdi",
  sirada: "sırada",
};

const DURUM_STIL: Record<StepStoneDurum, string> = {
  bitti: "bg-yesil text-metin-ters",
  simdi: "bg-sari text-metin-ters shadow-[0_0_0_7px_#FFE7A3]",
  sirada: "bg-cizgi text-metin-ikincil",
};

export function StepStone({ durum, adimNo, className = "" }: StepStoneProps) {
  const guvenliNo = Number.isFinite(adimNo) && adimNo > 0 ? Math.floor(adimNo) : 1;

  return (
    <span
      role="listitem"
      aria-label={`Adım ${guvenliNo}, ${DURUM_ETIKET[durum]}`}
      aria-current={durum === "simdi" ? "step" : undefined}
      className={[
        "inline-flex h-12 w-16 shrink-0 items-center justify-center rounded-[24px]",
        DURUM_STIL[durum],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {durum === "bitti" ? (
        <svg
          width="24"
          height="24"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6.67 16.67L12.67 22.67L25.33 10"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
      {durum === "simdi" ? (
        <svg
          width="24"
          height="24"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M16 4L19.6 11.47L27.73 12.67L21.87 18.4L23.2 26.53L16 22.67L8.8 26.53L10.13 18.4L4.27 12.67L12.4 11.47L16 4Z"
            fill="currentColor"
          />
        </svg>
      ) : null}
    </span>
  );
}
