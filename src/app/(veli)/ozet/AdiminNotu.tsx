"use client";

import { useState } from "react";
import { Button, Card } from "@/components/ui";
import type { IcgoruOturumOzeti } from "@/lib/session/ozet";

export const ICGORU_ONBELLEK_ANAHTARI = "adimadim.icgoru";

export interface IcgoruVerisi {
  guclu_yan: string;
  zorlanilan: string;
  yarin_oneri: string;
}

interface IcgoruOnbellek {
  oturumSayisi: number;
  icgoru: IcgoruVerisi;
}

function icgoruVerisiGecerliMi(deger: unknown): deger is IcgoruVerisi {
  if (!deger || typeof deger !== "object" || Array.isArray(deger)) return false;
  const kayit = deger as Record<string, unknown>;
  return (
    typeof kayit.guclu_yan === "string" &&
    kayit.guclu_yan.trim().length > 0 &&
    typeof kayit.zorlanilan === "string" &&
    kayit.zorlanilan.trim().length > 0 &&
    typeof kayit.yarin_oneri === "string" &&
    kayit.yarin_oneri.trim().length > 0
  );
}

function onbellekOku(beklenenOturumSayisi: number): IcgoruVerisi | null {
  try {
    const ham = window.localStorage.getItem(ICGORU_ONBELLEK_ANAHTARI);
    if (!ham) return null;
    const veri = JSON.parse(ham) as Partial<IcgoruOnbellek>;
    if (
      veri &&
      typeof veri === "object" &&
      veri.oturumSayisi === beklenenOturumSayisi &&
      icgoruVerisiGecerliMi(veri.icgoru)
    ) {
      return veri.icgoru;
    }
    return null;
  } catch {
    return null;
  }
}

function onbellegeYaz(oturumSayisi: number, icgoru: IcgoruVerisi): void {
  try {
    const kayit: IcgoruOnbellek = { oturumSayisi, icgoru };
    window.localStorage.setItem(ICGORU_ONBELLEK_ANAHTARI, JSON.stringify(kayit));
  } catch {
    // Depo yazılamazsa sessizce geç.
  }
}

function YildizIkon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 shrink-0 text-yesil-koyu"
      fill="currentColor"
    >
      <path d="M12 2.5l2.8 5.7 6.3.9-4.55 4.43 1.07 6.27L12 16.84 6.38 19.8l1.07-6.27L2.9 9.1l6.3-.9L12 2.5z" />
    </svg>
  );
}

function PusulaIkon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 shrink-0 text-metin-ana"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" fill="currentColor" />
    </svg>
  );
}

function AmpulIkon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 shrink-0 text-metin-ana"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 18h6" />
      <path d="M10 21h4" />
      <path d="M8.5 14.5C7 13.2 6 11.4 6 9.5a6 6 0 1 1 12 0c0 1.9-1 3.7-2.5 5-.6.5-1 1.2-1 2v.5h-5v-.5c0-.8-.4-1.5-1-2z" />
    </svg>
  );
}

export interface AdiminNotuProps {
  toplamOturum: number;
  icgoruGirdisi: IcgoruOturumOzeti[];
}

export function AdiminNotu({ toplamOturum, icgoruGirdisi }: AdiminNotuProps) {
  const [durum, setDurum] = useState<"hazir" | "yukleniyor" | "hata">("hazir");
  const [ekSonuc, setEkSonuc] = useState<IcgoruOnbellek | null>(null);

  const gosterilen =
    (ekSonuc && ekSonuc.oturumSayisi === toplamOturum ? ekSonuc.icgoru : null) ??
    onbellekOku(toplamOturum);

  async function icgoruAl() {
    if (durum === "yukleniyor" || icgoruGirdisi.length === 0) return;

    const mevcutOnbellek = onbellekOku(toplamOturum);
    if (mevcutOnbellek) {
      setEkSonuc({ oturumSayisi: toplamOturum, icgoru: mevcutOnbellek });
      setDurum("hazir");
      return;
    }

    setDurum("yukleniyor");
    try {
      const yanit = await fetch("/api/icgoru", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oturumlar: icgoruGirdisi }),
      });

      if (!yanit.ok) {
        setDurum("hata");
        return;
      }

      const veri = (await yanit.json()) as {
        durum?: unknown;
        icgoru?: unknown;
      };
      if (veri.durum !== "tamam" || !icgoruVerisiGecerliMi(veri.icgoru)) {
        setDurum("hata");
        return;
      }

      onbellegeYaz(toplamOturum, veri.icgoru);
      setEkSonuc({ oturumSayisi: toplamOturum, icgoru: veri.icgoru });
      setDurum("hazir");
    } catch {
      setDurum("hata");
    }
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-baslik text-[28px] font-extrabold">Adım&apos;ın notu</h2>
      </div>

      {gosterilen ? (
        <ul aria-label="Adım'ın notu" className="flex flex-col gap-4">
          <li className="flex items-start gap-3.5 rounded-[20px] bg-yesil-acik px-5 py-4 text-[19px] font-bold">
            <span className="mt-0.5">
              <YildizIkon />
            </span>
            <div>
              <span className="block text-[14px] font-extrabold uppercase tracking-wide text-yesil-koyu">
                Güçlü yön
              </span>
              <span>{gosterilen.guclu_yan}</span>
            </div>
          </li>
          <li className="flex items-start gap-3.5 rounded-[20px] bg-sari-acik px-5 py-4 text-[19px] font-bold">
            <span className="mt-0.5">
              <PusulaIkon />
            </span>
            <div>
              <span className="block text-[14px] font-extrabold uppercase tracking-wide text-metin-ikincil">
                Desteklenebilecek alan
              </span>
              <span>{gosterilen.zorlanilan}</span>
            </div>
          </li>
          <li className="flex items-start gap-3.5 rounded-[20px] bg-mavi-acik px-5 py-4 text-[19px] font-bold">
            <span className="mt-0.5">
              <AmpulIkon />
            </span>
            <div>
              <span className="block text-[14px] font-extrabold uppercase tracking-wide text-metin-ikincil">
                Yarın için 5 dakikalık öneri
              </span>
              <span>{gosterilen.yarin_oneri}</span>
            </div>
          </li>
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-4">
          {durum === "yukleniyor" ? (
            <p role="status" aria-live="polite" className="text-[19px] font-bold text-metin-ikincil">
              Adım son çalışmaları inceliyor…
            </p>
          ) : (
            <>
              {durum === "hata" ? (
                <p role="alert" className="text-[19px] font-bold text-metin-ana">
                  Şu an not hazırlanamadı.
                </p>
              ) : (
                <p className="text-[19px] font-bold text-metin-ikincil">
                  Son çalışmalara göre sakin bir değerlendirme ve yarın için 5 dakikalık bir öneri hazırlayabiliriz.
                </p>
              )}
              <Button
                varyant="ikincil"
                className="min-h-[56px] px-6 text-[20px]"
                onClick={icgoruAl}
              >
                İçgörü al
              </Button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
