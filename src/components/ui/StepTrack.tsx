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
        "flex w-full min-w-0 flex-nowrap items-center justify-center gap-x-2 gap-y-1 sm:gap-x-2.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        role="list"
        aria-label="İlerleme adımları"
        className={[
          "flex min-w-0 flex-nowrap items-center justify-center",
          kompakt ? "gap-1" : "gap-1 sm:gap-2",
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
          "shrink-0 whitespace-nowrap font-arayuz font-extrabold text-metin-ikincil",
          kompakt ? "text-[12px] sm:text-[13px]" : "text-[13px] sm:text-[15px]",
        ].join(" ")}
      >
        {`Adım ${guvenliSimdiki} / ${guvenliToplam}`}
      </span>
    </div>
  );
}
