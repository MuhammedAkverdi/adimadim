"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ODEV_FOTO_STORAGE_KEY } from "./OdevSayfasi";

export interface SoruTablo {
  satirlar: string[][];
  baslik_satiri?: boolean;
}

export interface SoruGorselKutu {
  y0: number;
  x0: number;
  y1: number;
  x1: number;
}

export interface SoruGorseliVerisi {
  id?: string;
  govde?: string;
  tablo?: SoruTablo;
  gorsel_kutu?: SoruGorselKutu;
}

export interface SoruGorseliProps {
  soru: SoruGorseliVerisi;
  /** Demo veya fixture ödevinde cihazdaki ödev fotoğrafından kırpma yapılmaz. */
  demoModu?: boolean;
  className?: string;
}

const KUTU_PAY_ORANI = 30; // 0-1000 ölçeğinde %3 pay

function urlDemoModuMu(): boolean {
  try {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("demo") === "1";
  } catch {
    return false;
  }
}

function fotoAboneOl(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function fotoSnapshot(): string | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    if (urlDemoModuMu()) return null;
    const ham = window.localStorage.getItem(ODEV_FOTO_STORAGE_KEY);
    if (!ham || !ham.startsWith("data:image/")) return null;
    return ham;
  } catch {
    return null;
  }
}

function fotoServerSnapshot(): string | null {
  return null;
}

function gecerliTabloSatirlari(tablo?: SoruTablo): string[][] | null {
  if (!tablo || !Array.isArray(tablo.satirlar) || tablo.satirlar.length === 0) {
    return null;
  }
  const satirlar = tablo.satirlar.filter(
    (satir) => Array.isArray(satir) && satir.length > 0,
  );
  return satirlar.length > 0 ? satirlar : null;
}

export function gecerliGorselKutuMu(
  kutu?: SoruGorselKutu,
): kutu is SoruGorselKutu {
  if (!kutu) return false;
  const { x0, y0, x1, y1 } = kutu;
  if (
    !Number.isFinite(x0) ||
    !Number.isFinite(y0) ||
    !Number.isFinite(x1) ||
    !Number.isFinite(y1)
  ) {
    return false;
  }
  if (x0 < 0 || y0 < 0 || x1 > 1000 || y1 > 1000) {
    return false;
  }
  return x0 < x1 && y0 < y1;
}

/**
 * Sesli okuma için soru metnini ve varsa tablo satırlarını sırayla birleştirir.
 */
export function soruOkumaMetniOlustur(
  soru: SoruGorseliVerisi & { govde: string },
): string {
  const satirlar = gecerliTabloSatirlari(soru.tablo);
  if (!satirlar) {
    return soru.govde;
  }
  const tabloParcalari = satirlar
    .map((satir) =>
      satir
        .map((hucre) => (typeof hucre === "string" ? hucre.trim() : ""))
        .filter((hucre) => hucre.length > 0)
        .join(", "),
    )
    .filter((satirMetni) => satirMetni.length > 0);

  if (tabloParcalari.length === 0) {
    return soru.govde;
  }

  const govde = soru.govde.trim();
  const ayirici = /[.!?…]$/.test(govde) ? " " : ". ";
  return `${govde}${ayirici}${tabloParcalari.join(". ")}`;
}

export function SoruGorseli({
  soru,
  demoModu = false,
  className = "",
}: SoruGorseliProps) {
  const fotoDataUrl = useSyncExternalStore(
    fotoAboneOl,
    fotoSnapshot,
    fotoServerSnapshot,
  );

  const tabloSatirlari = gecerliTabloSatirlari(soru.tablo);
  const baslikSatiri = Boolean(soru.tablo?.baslik_satiri);
  const kutu = gecerliGorselKutuMu(soru.gorsel_kutu) ? soru.gorsel_kutu : null;

  const kirpmaAnahtari =
    !demoModu && kutu && fotoDataUrl
      ? `${fotoDataUrl}|${kutu.x0},${kutu.y0},${kutu.x1},${kutu.y1}`
      : null;

  const [kirpmaSonucu, setKirpmaSonucu] = useState<{
    anahtar: string;
    src: string;
  } | null>(null);

  useEffect(() => {
    if (!kirpmaAnahtari || !kutu || !fotoDataUrl) {
      return;
    }

    let iptal = false;
    const img = new window.Image();

    img.onload = () => {
      if (iptal) return;
      try {
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (natW <= 0 || natH <= 0) {
          setKirpmaSonucu(null);
          return;
        }

        const px0 = Math.max(0, kutu.x0 - KUTU_PAY_ORANI);
        const py0 = Math.max(0, kutu.y0 - KUTU_PAY_ORANI);
        const px1 = Math.min(1000, kutu.x1 + KUTU_PAY_ORANI);
        const py1 = Math.min(1000, kutu.y1 + KUTU_PAY_ORANI);

        const sx = Math.floor((px0 / 1000) * natW);
        const sy = Math.floor((py0 / 1000) * natH);
        const ex = Math.ceil((px1 / 1000) * natW);
        const ey = Math.ceil((py1 / 1000) * natH);
        const sw = Math.max(1, Math.min(natW - sx, ex - sx));
        const sh = Math.max(1, Math.min(natH - sy, ey - sy));

        const canvas = document.createElement("canvas");
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setKirpmaSonucu(null);
          return;
        }

        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        const kirpilmis = canvas.toDataURL("image/png");
        if (kirpilmis && kirpilmis.startsWith("data:image/")) {
          setKirpmaSonucu({ anahtar: kirpmaAnahtari, src: kirpilmis });
        } else {
          setKirpmaSonucu(null);
        }
      } catch {
        setKirpmaSonucu(null);
      }
    };

    img.onerror = () => {
      if (!iptal) {
        setKirpmaSonucu(null);
      }
    };

    img.src = fotoDataUrl;

    return () => {
      iptal = true;
    };
  }, [kirpmaAnahtari, kutu, fotoDataUrl]);

  const kirpilmisSrc =
    kirpmaAnahtari && kirpmaSonucu?.anahtar === kirpmaAnahtari
      ? kirpmaSonucu.src
      : null;

  if (!tabloSatirlari && !kirpilmisSrc) {
    return null;
  }

  const baslikSatiriVeri = baslikSatiri ? tabloSatirlari?.[0] : null;
  const govdeSatirlari = tabloSatirlari
    ? baslikSatiri
      ? tabloSatirlari.slice(1)
      : tabloSatirlari
    : [];

  return (
    <div
      data-testid="soru-gorseli"
      className={["flex w-full min-w-0 flex-col gap-4", className]
        .filter(Boolean)
        .join(" ")}
    >
      {tabloSatirlari ? (
        <div
          data-testid="soru-tablo-kapsayici"
          className="w-full max-w-full overflow-x-auto rounded-[20px] border-2 border-cizgi bg-kart"
        >
          <table
            aria-label="Soruya ait tablo"
            className="w-full border-collapse text-left text-metin-ana"
          >
            {baslikSatiriVeri ? (
              <thead>
                <tr>
                  {baslikSatiriVeri.map((hucre, hucreIdx) => (
                    <th
                      key={`baslik-${hucreIdx}`}
                      scope="col"
                      className="border border-cizgi bg-sari-acik/70 px-4 py-3 font-arayuz text-[18px] font-extrabold leading-snug text-metin-ana sm:text-[22px]"
                    >
                      {hucre}
                    </th>
                  ))}
                </tr>
              </thead>
            ) : null}
            {govdeSatirlari.length > 0 ? (
              <tbody>
                {govdeSatirlari.map((satir, satirIdx) => (
                  <tr key={`satir-${satirIdx}`}>
                    {satir.map((hucre, hucreIdx) => (
                      <td
                        key={`hucre-${satirIdx}-${hucreIdx}`}
                        className="border border-cizgi bg-kart px-4 py-3 font-okuma text-[20px] font-bold leading-snug text-metin-ana sm:text-[24px]"
                      >
                        {hucre}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ) : null}
          </table>
        </div>
      ) : null}

      {kirpilmisSrc ? (
        <div className="flex w-full justify-center rounded-[20px] border-2 border-cizgi bg-kart p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={kirpilmisSrc}
            alt="Soruya ait şekil"
            className="max-h-[320px] w-auto max-w-full rounded-[12px] object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}
