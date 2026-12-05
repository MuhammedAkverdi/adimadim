import { StepStone, type StepStoneDurum } from "./StepStone";

export interface StepTrackProps {
  toplam: number;
  simdiki: number;
  cozulenler?: readonly number[];
  onAdimSec?: (indeks: number) => void;
  className?: string;
}

export function StepTrack({
  toplam,
  simdiki,
  cozulenler,
  onAdimSec,
  className = "",
}: StepTrackProps) {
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

  const cozulenKume =
    cozulenler !== undefined ? new Set(cozulenler) : null;
  const kompakt = guvenliToplam > 8;

  return (
    <div
      data-testid="step-track"
      data-kompakt={kompakt ? "true" : "false"}
      className={[
        "flex w-full flex-nowrap items-center justify-center gap-x-2 gap-y-1 sm:flex-wrap sm:gap-x-3 sm:gap-y-1.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        role="list"
        aria-label="İlerleme adımları"
        className={[
          "flex flex-nowrap items-center justify-center sm:flex-wrap",
          kompakt ? "gap-1 sm:gap-1.5" : "gap-1 sm:gap-2.5",
        ].join(" ")}
      >
        {Array.from({ length: guvenliToplam }, (_, index) => {
          const adimNo = index + 1;
          const durum: StepStoneDurum =
            cozulenKume === null
              ? adimNo < guvenliSimdiki
                ? "bitti"
                : adimNo === guvenliSimdiki
                  ? "simdi"
                  : "sirada"
              : adimNo === guvenliSimdiki
                ? "simdi"
                : cozulenKume.has(index)
                  ? "bitti"
                  : adimNo < guvenliSimdiki
                    ? "atlandi"
                    : "sirada";

          return (
            <StepStone
              key={adimNo}
              adimNo={adimNo}
              durum={durum}
              kompakt={kompakt}
              onSec={
                durum === "atlandi" && onAdimSec
                  ? () => onAdimSec(index)
                  : undefined
              }
            />
          );
        })}
      </div>
      <span
        className={[
          "whitespace-nowrap font-arayuz font-extrabold text-metin-ikincil",
          kompakt ? "text-[12px] sm:text-[15px]" : "text-[13px] sm:text-[17px]",
        ].join(" ")}
      >
        {`Adım ${guvenliSimdiki} / ${guvenliToplam}`}
      </span>
    </div>
  );
}
