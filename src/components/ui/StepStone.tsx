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
    "bg-sari text-metin-ters shadow-[0_0_0_3px_#FFE7A3] sm:shadow-[0_0_0_4px_#FFE7A3]",
  sirada: "bg-cizgi text-metin-ikincil",
  atlandi: "border-2 border-sari bg-sari-acik text-metin-ana",
};

const BOYUT_SINIF =
  "h-7 w-9 shrink-0 rounded-[12px] sm:h-9 sm:w-11 sm:rounded-[14px]";
const IKON_BOYUT = 22;
const IKON_SINIF = "h-4 w-4 sm:h-5 sm:w-5";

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
  const durumSinif = DURUM_STIL[durum];
  const ortakSinif = [
    "inline-flex items-center justify-center",
    BOYUT_SINIF,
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
        className="inline-flex w-9 shrink-0 sm:w-11"
      >
        <button
          type="button"
          onClick={onSec}
          aria-label={`${guvenliNo}. soruya dön`}
          className={[
            ortakSinif,
            "w-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
          ].join(" ")}
        >
          <span
            aria-hidden="true"
            className="font-baslik text-[15px] font-extrabold leading-none sm:text-[19px]"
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
          width={IKON_BOYUT}
          height={IKON_BOYUT}
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={IKON_SINIF}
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
          width={IKON_BOYUT}
          height={IKON_BOYUT}
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={IKON_SINIF}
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
          className="font-baslik text-[18px] font-extrabold leading-none sm:text-[22px]"
        >
          ?
        </span>
      ) : null}
      {durum === "sirada" ? (
        <span
          aria-hidden="true"
          className="font-arayuz text-[12px] font-normal leading-none text-metin-ikincil/60 sm:text-[13px]"
        >
          {guvenliNo}
        </span>
      ) : null}
    </span>
  );
}
