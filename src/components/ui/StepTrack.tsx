"use client";

import { useEffect, useRef, type WheelEvent } from "react";
import { useReducedMotion } from "motion/react";
import { StepStone, type StepStoneDurum } from "./StepStone";
import { useOdak } from "./useOdak";

export const GORUNUR_TAS_SAYISI = 7;
export const TAS_GENISLIK_PX = 44;
export const TAS_BOSLUK_PX = 8;

export function kaydirmaHedefiHesapla(
  toplam: number,
  simdiki: number,
  tasGenislik = TAS_GENISLIK_PX,
  bosluk = TAS_BOSLUK_PX,
  gorunurSayi = GORUNUR_TAS_SAYISI,
): number {
  if (toplam <= gorunurSayi) return 0;
  const guvenliSimdiki = Math.min(Math.max(Math.floor(simdiki), 1), toplam);
  const yari = Math.floor(gorunurSayi / 2);
  const maxBaslangic = toplam - gorunurSayi;
  const baslangicIndeks = Math.min(
    Math.max(guvenliSimdiki - 1 - yari, 0),
    maxBaslangic,
  );
  return baslangicIndeks * (tasGenislik + bosluk);
}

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
  const kaydirmali = guvenliToplam > GORUNUR_TAS_SAYISI;

  const pencereRef = useRef<HTMLDivElement>(null);
  const odakModu = useOdak();
  const azaltilmisHareket = useReducedMotion();
  const animasyonsuz = odakModu || Boolean(azaltilmisHareket);

  useEffect(() => {
    if (!kaydirmali) return;
    const pencere = pencereRef.current;
    if (!pencere) return;

    let hedef = kaydirmaHedefiHesapla(guvenliToplam, guvenliSimdiki);
    if (pencere.clientWidth > 0 && pencere.scrollWidth > pencere.clientWidth) {
      const aktifTas = pencere.querySelector<HTMLElement>(
        '[aria-current="step"]',
      );
      if (aktifTas && aktifTas.offsetWidth > 0) {
        const maksKaydirma = Math.max(
          0,
          pencere.scrollWidth - pencere.clientWidth,
        );
        const ortali =
          aktifTas.offsetLeft +
          aktifTas.offsetWidth / 2 -
          pencere.clientWidth / 2;
        hedef = Math.min(Math.max(ortali, 0), maksKaydirma);
      }
    }

    const behavior: ScrollBehavior = animasyonsuz ? "auto" : "smooth";
    if (typeof pencere.scrollTo === "function") {
      pencere.scrollTo({ left: hedef, behavior });
    } else {
      pencere.scrollLeft = hedef;
    }
  }, [kaydirmali, guvenliToplam, guvenliSimdiki, animasyonsuz]);

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!kaydirmali) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  const taslar = Array.from({ length: guvenliToplam }, (_, index) => {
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
        onSec={
          durum === "atlandi" && onAdimSec
            ? () => onAdimSec(index)
            : undefined
        }
      />
    );
  });

  return (
    <div
      data-testid="step-track"
      data-pencere={kaydirmali ? "true" : "false"}
      className={[
        "flex w-full min-w-0 flex-nowrap items-center justify-center gap-x-2 gap-y-1 sm:gap-x-2.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {kaydirmali ? (
        <div
          ref={pencereRef}
          data-testid="step-track-pencere"
          data-gorunur-tas={String(GORUNUR_TAS_SAYISI)}
          onWheel={handleWheel}
          className="w-[304px] max-w-full overflow-x-auto px-2 py-1.5 [mask-image:linear-gradient(to_right,transparent,black_8px,black_calc(100%-8px),transparent)] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:w-[372px]"
        >
          <div
            role="list"
            aria-label="İlerleme adımları"
            className="flex w-max flex-nowrap items-center gap-1.5 sm:gap-2"
          >
            {taslar}
          </div>
        </div>
      ) : (
        <div
          role="list"
          aria-label="İlerleme adımları"
          className="flex min-w-0 flex-nowrap items-center justify-center gap-1.5 py-1.5 sm:gap-2"
        >
          {taslar}
        </div>
      )}
      <span className="shrink-0 whitespace-nowrap font-arayuz text-[13px] font-extrabold text-metin-ikincil sm:text-[15px]">
        {`Adım ${guvenliSimdiki} / ${guvenliToplam}`}
      </span>
    </div>
  );
}
