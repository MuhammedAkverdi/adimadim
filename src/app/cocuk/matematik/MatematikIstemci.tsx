"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import { MatematikAkisi } from "@/components/child";
import { useBitinceSifirla } from "@/components/child/useBitinceSifirla";
import { Button, Card, Mascot, OdakToggle, TopBar } from "@/components/ui";
import { odevDogrula } from "@/lib/schema";
import {
  AKTIF_OTURUM_ANAHTARI,
  aktifOturum,
  olayEkle,
  oturumBaslat,
  oturumuBitir,
} from "@/lib/session/oturum";
import type { Odev, OturumOlayi } from "@/lib/types";
import demoMatematikJson from "../../../../fixtures/matematik-bolme.json";

export const ODEV_STORAGE_KEY = "adimadim.odev.aktif";
export const OTURUM_STORAGE_KEY = AKTIF_OTURUM_ANAHTARI;

const SSR_BEKLEME = "__SSR_BEKLEME__";

function bosAbone(): () => void {
  return () => {};
}

function odevDepoSnapshot(): string | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage.getItem(ODEV_STORAGE_KEY);
  } catch {
    return null;
  }
}

function odevDepoServerSnapshot(): string | null {
  return SSR_BEKLEME;
}

function demoOdeviYukle(): Odev | null {
  const sonuc = odevDogrula(demoMatematikJson);
  if (!sonuc.ok || sonuc.odev.ders !== "matematik") {
    return null;
  }
  return sonuc.odev;
}

function depodanOdevYukle(ham: string | null): Odev | null {
  if (!ham) return null;
  try {
    const parsed: unknown = JSON.parse(ham);
    const sonuc = odevDogrula(parsed);
    if (!sonuc.ok || sonuc.odev.ders !== "matematik") {
      return null;
    }
    return sonuc.odev;
  } catch {
    return null;
  }
}

function odevImzasiOlustur(odev: Odev, demoModu: boolean): string {
  const soruIdleri = odev.sorular.map((s) => s.id).join(",");
  return `${demoModu ? "demo" : "gercek"}:${odev.ders}:${odev.baslik}:${odev.sorular.length}:${soruIdleri}`;
}

interface OturumMeta {
  odevImzasi?: string;
  soruIndeks?: number;
}

function oturumMetaOku(): OturumMeta | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const ham = window.localStorage.getItem(OTURUM_STORAGE_KEY);
    if (!ham) return null;
    const veri: unknown = JSON.parse(ham);
    if (!veri || typeof veri !== "object") return null;
    const kayit = veri as Record<string, unknown>;
    return {
      odevImzasi:
        typeof kayit.odevImzasi === "string" ? kayit.odevImzasi : undefined,
      soruIndeks:
        typeof kayit.soruIndeks === "number" ? kayit.soruIndeks : undefined,
    };
  } catch {
    return null;
  }
}

function oturumMetaYaz(odevImzasi: string, soruIndeks: number): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    const ham = window.localStorage.getItem(OTURUM_STORAGE_KEY);
    if (!ham) return;
    const veri: unknown = JSON.parse(ham);
    if (!veri || typeof veri !== "object") return;
    window.localStorage.setItem(
      OTURUM_STORAGE_KEY,
      JSON.stringify({
        ...(veri as Record<string, unknown>),
        odevImzasi,
        soruIndeks,
      }),
    );
  } catch {
    // Depo yazılamıyorsa sessizce geç
  }
}

export function devamDurumuOku(
  odev: Odev,
  demoModu: boolean,
): { oturumId: string | null; soruIndeks: number; cozulenler: number[] } {
  if (typeof window === "undefined") {
    return { oturumId: null, soruIndeks: 0, cozulenler: [] };
  }
  const aktif = aktifOturum();
  if (!aktif || aktif.ders !== "matematik") {
    return { oturumId: null, soruIndeks: 0, cozulenler: [] };
  }

  const imza = odevImzasiOlustur(odev, demoModu);
  const meta = oturumMetaOku();
  const soruIndeksHaritasi = new Map(odev.sorular.map((s, i) => [s.id, i]));

  let eslesti = false;
  if (meta?.odevImzasi !== undefined) {
    eslesti = meta.odevImzasi === imza;
  } else {
    const soruOlaylari = aktif.olaylar.filter(
      (o): o is Extract<OturumOlayi, { soru_id: string }> => "soru_id" in o,
    );
    eslesti =
      soruOlaylari.length > 0 &&
      soruOlaylari.every((o) => soruIndeksHaritasi.has(o.soru_id));
  }

  if (!eslesti) {
    return { oturumId: null, soruIndeks: 0, cozulenler: [] };
  }

  const cozulenKume = new Set<number>();
  for (const olay of aktif.olaylar) {
    if (
      (olay.tip === "cevap_verildi" && olay.dogru) ||
      olay.tip === "kendin_isaretledi"
    ) {
      const idx = soruIndeksHaritasi.get(olay.soru_id);
      if (idx !== undefined) {
        cozulenKume.add(idx);
      }
    }
  }
  const cozulenler = Array.from(cozulenKume).sort((a, b) => a - b);

  if (
    meta?.soruIndeks !== undefined &&
    Number.isInteger(meta.soruIndeks) &&
    meta.soruIndeks >= 0 &&
    meta.soruIndeks < odev.sorular.length
  ) {
    return { oturumId: aktif.id, soruIndeks: meta.soruIndeks, cozulenler };
  }

  let sonIndeks = 0;
  for (const olay of aktif.olaylar) {
    if ("soru_id" in olay) {
      const idx = soruIndeksHaritasi.get(olay.soru_id);
      if (idx !== undefined) {
        sonIndeks = idx;
      }
    }
  }
  return { oturumId: aktif.id, soruIndeks: sonIndeks, cozulenler };
}

export function MatematikIstemci() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const demoModu = searchParams.get("demo") === "1";

  const hamDepo = useSyncExternalStore(
    bosAbone,
    odevDepoSnapshot,
    odevDepoServerSnapshot,
  );

  const oturumIdRef = useRef<string>("");
  const oturumImzaRef = useRef<string>("");
  const [tur, bittiIsaretle] = useBitinceSifirla();

  const odev = useMemo<Odev | null | "yukleniyor">(() => {
    if (demoModu) {
      return demoOdeviYukle();
    }
    if (hamDepo === SSR_BEKLEME) {
      return "yukleniyor";
    }
    return depodanOdevYukle(hamDepo);
  }, [demoModu, hamDepo]);

  const devamBilgisi = useMemo(() => {
    if (!odev || odev === "yukleniyor" || tur < 0) {
      return { oturumId: null as string | null, soruIndeks: 0, cozulenler: [] as number[] };
    }
    return devamDurumuOku(odev, demoModu);
  }, [odev, demoModu, tur]);

  const handleBitir = useCallback(() => {
    bittiIsaretle();
    router.push("/cocuk/bitti");
  }, [bittiIsaretle, router]);

  const handleOlay = useCallback(
    (olay: OturumOlayi) => {
      if (!odev || odev === "yukleniyor") return;

      const imza = odevImzasiOlustur(odev, demoModu);
      if (oturumImzaRef.current !== imza) {
        oturumIdRef.current = "";
        oturumImzaRef.current = imza;
      }

      const mevcutAktif = aktifOturum();
      if (
        !oturumIdRef.current &&
        devamBilgisi.oturumId &&
        mevcutAktif?.id === devamBilgisi.oturumId
      ) {
        oturumIdRef.current = devamBilgisi.oturumId;
      }

      // Oturum ilk olayda açılır; başka bir oturum araya girdiyse yenilenir.
      if (!oturumIdRef.current || mevcutAktif?.id !== oturumIdRef.current) {
        oturumIdRef.current = oturumBaslat("matematik", olay.zaman).id;
      }

      if (olay.tip === "oturum_bitti") {
        oturumuBitir(olay.zaman);
        oturumIdRef.current = "";
        oturumImzaRef.current = "";
        if (!demoModu) {
          try {
            window.localStorage.removeItem(ODEV_STORAGE_KEY);
          } catch {
            // Sessizce geç
          }
        }
        handleBitir();
      } else {
        const sonOlay = aktifOturum()?.olaylar.at(-1);
        const ayniKartBasladi =
          olay.tip === "kart_basladi" &&
          sonOlay?.tip === "kart_basladi" &&
          sonOlay.soru_id === olay.soru_id;
        if (!ayniKartBasladi) {
          olayEkle(olay);
        }

        let guncelIndeks =
          oturumMetaOku()?.soruIndeks ?? devamBilgisi.soruIndeks;
        if ("soru_id" in olay) {
          const idx = odev.sorular.findIndex((s) => s.id === olay.soru_id);
          if (idx >= 0) {
            if (
              (olay.tip === "cevap_verildi" && olay.dogru) ||
              olay.tip === "kendin_isaretledi"
            ) {
              guncelIndeks = Math.min(idx + 1, odev.sorular.length - 1);
            } else {
              guncelIndeks = idx;
            }
          }
        }
        oturumMetaYaz(imza, guncelIndeks);
      }
    },
    [odev, demoModu, devamBilgisi, handleBitir],
  );

  if (odev === "yukleniyor") {
    return (
      <div className="min-h-screen bg-zemin">
        <TopBar>
          <OdakToggle />
        </TopBar>
        <main className="mx-auto flex max-w-[760px] flex-col items-center px-6 py-16 text-center">
          <p className="font-arayuz text-[22px] font-bold text-metin-ikincil">
            Ödevin hazırlanıyor...
          </p>
        </main>
      </div>
    );
  }

  if (!odev) {
    return (
      <div className="min-h-screen bg-zemin">
        <TopBar>
          <OdakToggle />
        </TopBar>

        <main className="mx-auto flex max-w-[820px] flex-col items-center px-6 py-10 sm:py-16">
          <Card className="flex w-full flex-col items-center text-center">
            <Mascot hal="dusunen" boyut={180} />
            <h1 className="mt-6 font-baslik text-[40px] font-extrabold leading-tight text-metin-ana sm:text-[48px]">
              Ödev bulunamadı
            </h1>
            <p className="mt-3 max-w-[540px] font-okuma text-[22px] leading-[1.5] text-metin-ikincil">
              Şu an açık bir matematik ödevi görünmüyor. Velin, veli panelinden
              ödev fotoğrafını yüklediğinde buradan hemen başlayabilirsin.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link href="/veli" prefetch={false}>
                <Button varyant="ana" ikon="/ikon/kamera.svg">
                  Veli paneline git
                </Button>
              </Link>
              <Link href="/cocuk/matematik?demo=1">
                <Button varyant="ikincil" ikon="/ikon/ok.svg">
                  Örnek ödevi dene
                </Button>
              </Link>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <MatematikAkisi
      key={`${tur}:${demoModu ? "demo" : hamDepo}`}
      odev={odev}
      baslangicSoruIndeks={devamBilgisi.soruIndeks}
      baslangicCozulenler={devamBilgisi.cozulenler}
      onOlay={handleOlay}
      onBitir={handleBitir}
    />
  );
}
