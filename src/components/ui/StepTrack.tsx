import { StepStone, type StepStoneDurum } from "./StepStone";

export interface StepTrackProps {
  toplam: number;
  simdiki: number;
  className?: string;
}

export function StepTrack({ toplam, simdiki, className = "" }: StepTrackProps) {
  const guvenliToplam =
    Number.isFinite(toplam) && toplam > 0 ? Math.floor(toplam) : 0;

  const guvenliSimdiki =
    guvenliToplam === 0
      ? 0
      : Math.min(
          Math.max(
            Number.isFinite(simdiki) ? Math.floor(simdiki) : 1,
            1,
          ),
          guvenliToplam,
        );

  return (
    <div
      className={["inline-flex flex-wrap items-center gap-3", className]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        role="list"
        aria-label="İlerleme adımları"
        className="inline-flex flex-wrap items-center gap-2.5"
      >
        {Array.from({ length: guvenliToplam }, (_, index) => {
          const adimNo = index + 1;
          const durum: StepStoneDurum =
            adimNo < guvenliSimdiki
              ? "bitti"
              : adimNo === guvenliSimdiki
                ? "simdi"
                : "sirada";

          return <StepStone key={adimNo} adimNo={adimNo} durum={durum} />;
        })}
      </div>
      <span className="font-arayuz text-[18px] font-extrabold text-metin-ikincil">
        {`Adım ${guvenliSimdiki} / ${guvenliToplam}`}
      </span>
    </div>
  );
}
