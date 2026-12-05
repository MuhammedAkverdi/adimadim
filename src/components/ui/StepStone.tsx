export type StepStoneDurum = "bitti" | "simdi" | "sirada" | "atlandi";

export interface StepStoneProps {
  durum: StepStoneDurum;
  adimNo: number;
  onSec?: () => void;
  className?: string;
}

const DURUM_ETIKET: Record<Exclude<StepStoneDurum, "atlandi">, string> = {
  bitti: "bitti",
  simdi: "şimdi",
  sirada: "sırada",
};

const DURUM_STIL: Record<StepStoneDurum, string> = {
  bitti: "bg-yesil text-metin-ters",
  simdi: "bg-sari text-metin-ters shadow-[0_0_0_7px_#FFE7A3]",
  sirada: "bg-cizgi text-metin-ikincil",
  atlandi: "border-2 border-sari bg-sari-acik text-metin-ana",
};

export function StepStone({
  durum,
  adimNo,
  onSec,
  className = "",
}: StepStoneProps) {
  const guvenliNo = Number.isFinite(adimNo) && adimNo > 0 ? Math.floor(adimNo) : 1;
  const etiket =
    durum === "atlandi"
      ? `Adım ${guvenliNo}: atlandı, sonra dönebilirsin`
      : `Adım ${guvenliNo}, ${DURUM_ETIKET[durum]}`;
  const ortakSinif = [
    "inline-flex h-12 w-16 shrink-0 items-center justify-center rounded-[24px]",
    DURUM_STIL[durum],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (durum === "atlandi" && onSec) {
    return (
      <span
        role="listitem"
        aria-label={etiket}
        className="inline-flex shrink-0"
      >
        <button
          type="button"
          onClick={onSec}
          aria-label={`${guvenliNo}. soruya dön`}
          className={[
            ortakSinif,
            "cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
          ].join(" ")}
        >
          <span
            aria-hidden="true"
            className="font-baslik text-[22px] font-extrabold leading-none"
          >
            ?
          </span>
        </button>
      </span>
    );
  }

  return (
    <span
      role="listitem"
      aria-label={etiket}
      aria-current={durum === "simdi" ? "step" : undefined}
      className={ortakSinif}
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
      {durum === "atlandi" ? (
        <span
          aria-hidden="true"
          className="font-baslik text-[22px] font-extrabold leading-none"
        >
          ?
        </span>
      ) : null}
    </span>
  );
}
