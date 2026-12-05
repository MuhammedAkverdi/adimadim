export type StepStoneDurum = "bitti" | "simdi" | "sirada" | "atlandi";

export interface StepStoneProps {
  durum: StepStoneDurum;
  adimNo: number;
  kompakt?: boolean;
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
  simdi:
    "bg-sari text-metin-ters shadow-[0_0_0_3px_#FFE7A3] sm:shadow-[0_0_0_7px_#FFE7A3] [@media(max-height:800px)]:sm:shadow-[0_0_0_4px_#FFE7A3]",
  sirada: "bg-cizgi text-metin-ikincil",
  atlandi: "border-2 border-sari bg-sari-acik text-metin-ana",
};

const DURUM_STIL_KOMPAKT: Record<StepStoneDurum, string> = {
  bitti: "bg-yesil text-metin-ters",
  simdi:
    "bg-sari text-metin-ters shadow-[0_0_0_2px_#FFE7A3] sm:shadow-[0_0_0_4px_#FFE7A3]",
  sirada: "bg-cizgi text-metin-ikincil",
  atlandi: "border-2 border-sari bg-sari-acik text-metin-ana",
};

export function StepStone({
  durum,
  adimNo,
  kompakt = false,
  onSec,
  className = "",
}: StepStoneProps) {
  const guvenliNo = Number.isFinite(adimNo) && adimNo > 0 ? Math.floor(adimNo) : 1;
  const etiket =
    durum === "atlandi"
      ? `Adım ${guvenliNo}: atlandı, sonra dönebilirsin`
      : `Adım ${guvenliNo}, ${DURUM_ETIKET[durum]}`;
  const boyutSinif = kompakt
    ? "h-6 w-7 rounded-[10px] sm:h-8 sm:w-10 sm:rounded-[16px]"
    : "h-7 w-9 rounded-[12px] sm:h-12 sm:w-16 sm:rounded-[24px] [@media(max-height:800px)]:sm:h-9 [@media(max-height:800px)]:sm:w-12 [@media(max-height:800px)]:sm:rounded-[18px]";
  const durumSinif = kompakt ? DURUM_STIL_KOMPAKT[durum] : DURUM_STIL[durum];
  const ikonBoyut = kompakt ? 16 : 24;
  const ikonSinif = kompakt
    ? "h-3.5 w-3.5 sm:h-4 sm:w-4"
    : "h-4 w-4 sm:h-6 sm:w-6 [@media(max-height:800px)]:sm:h-5 [@media(max-height:800px)]:sm:w-5";
  const ortakSinif = [
    "inline-flex shrink-0 items-center justify-center",
    boyutSinif,
    durumSinif,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (durum === "atlandi" && onSec) {
    return (
      <span
        role="listitem"
        aria-label={etiket}
        data-kompakt={kompakt ? "true" : "false"}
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
            className={[
              "font-baslik font-extrabold leading-none",
              kompakt ? "text-[13px] sm:text-[16px]" : "text-[15px] sm:text-[22px]",
            ].join(" ")}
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
      data-kompakt={kompakt ? "true" : "false"}
      className={ortakSinif}
    >
      {durum === "bitti" ? (
        <svg
          width={ikonBoyut}
          height={ikonBoyut}
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={ikonSinif}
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
          width={ikonBoyut}
          height={ikonBoyut}
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={ikonSinif}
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
          className={[
            "font-baslik font-extrabold leading-none",
            kompakt ? "text-[16px]" : "text-[22px]",
          ].join(" ")}
        >
          ?
        </span>
      ) : null}
    </span>
  );
}
