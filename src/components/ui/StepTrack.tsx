"use client";

import { useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";
import { StepStone, type StepStoneDurum } from "./StepStone";
import { useOdak } from "./useOdak";

export const GORUNUR_TAS_SAYISI = 7;
export const TAS_GENISLIK_PX = 44;
export const TAS_BOSLUK_PX = 8;
export const MOBIL_TAS_GENISLIK_PX = 36;
export const MOBIL_TAS_BOSLUK_PX = 6;

const MASAUSTU_SORGU = "(min-width: 640px)";

function masaustuAboneOl(bildir: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia(MASAUSTU_SORGU);
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", bildir);
    return () => mql.removeEventListener("change", bildir);
  }
  if (typeof mql.addListener === "function") {
    mql.addListener(bildir);
    return () => mql.removeListener(bildir);
  }
  return () => {};
}

function masaustuAnlikDeger(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia(MASAUSTU_SORGU).matches;
}

function masaustuSunucuDeger(): boolean {
  return true;
}

export function kaydirmaHedefiHesapla(
  toplam: number,
  simdiki: number,
  tasGenislik = TAS_GENISLIK_PX,
  bosluk = TAS_BOSLUK_PX,
  gorunurSayi = GORUNUR_TAS_SAYISI,
): number {
  if (
    !Number.isFinite(toplam) ||
    !Number.isFinite(gorunurSayi) ||
    !Number.isFinite(tasGenislik) ||
    !Number.isFinite(bosluk) ||
    toplam <= gorunurSayi ||
    gorunurSayi <= 0 ||
    tasGenislik <= 0 ||
    bosluk < 0
  ) {
    return 0;
  }
  const guvenliToplam = Math.floor(toplam);
  const guvenliGorunur = Math.floor(gorunurSayi);
  if (guvenliToplam <= guvenliGorunur) return 0;

  const hamSimdiki = Number.isNaN(simdiki) ? 1 : Math.floor(simdiki);
  const guvenliSimdiki = Math.min(Math.max(hamSimdiki, 1), guvenliToplam);
  const indeks = guvenliSimdiki - 1;

  const icerikGenislik =
    guvenliToplam * tasGenislik + (guvenliToplam - 1) * bosluk;
  const pencereGenislik =
    guvenliGorunur * tasGenislik + (guvenliGorunur - 1) * bosluk;
  const maksKaydirma = Math.max(0, icerikGenislik - pencereGenislik);

  const hedef = indeks * (tasGenislik + bosluk) - (pencereGenislik - tasGenislik) / 2;
  return Math.min(Math.max(hedef, 0), maksKaydirma);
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

  const odakModu = useOdak();
  const azaltilmisHareket = useReducedMotion();
  const animasyonsuz = odakModu || Boolean(azaltilmisHareket);
  const masaustuMu = useSyncExternalStore(
    masaustuAboneOl,
    masaustuAnlikDeger,
    masaustuSunucuDeger,
  );
  const tasGenislik = masaustuMu ? TAS_GENISLIK_PX : MOBIL_TAS_GENISLIK_PX;
  const bosluk = masaustuMu ? TAS_BOSLUK_PX : MOBIL_TAS_BOSLUK_PX;
  const kaydirmaHedefi = kaydirmali
    ? kaydirmaHedefiHesapla(guvenliToplam, guvenliSimdiki, tasGenislik, bosluk)
    : 0;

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
        "flex w-full min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:flex-nowrap sm:gap-x-2.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {kaydirmali ? (
        <div
          data-testid="step-track-pencere"
          data-gorunur-tas={String(GORUNUR_TAS_SAYISI)}
          className="relative w-[300px] shrink-0 overflow-hidden px-1.5 py-1.5 [mask-image:linear-gradient(to_right,transparent,black_8px,black_calc(100%-8px),transparent)] sm:w-[372px] sm:px-2"
        >
          <div
            data-testid="step-track-serit"
            role="list"
            aria-label="İlerleme adımları"
            style={{ transform: `translateX(${-kaydirmaHedefi}px)` }}
            className={[
              "flex w-max flex-nowrap items-center gap-1.5 sm:gap-2",
              animasyonsuz ? "" : "transition-transform duration-300 ease-out",
            ]
              .filter(Boolean)
              .join(" ")}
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
