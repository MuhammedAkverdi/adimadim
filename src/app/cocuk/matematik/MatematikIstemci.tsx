"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import { MatematikAkisi } from "@/components/child";
import { Button, Card, Mascot, OdakToggle, TopBar } from "@/components/ui";
import {
  odevDogrula,
  oturumOlayiSemasi,
  oturumSemasi,
} from "@/lib/schema";
import type { Odev, Oturum, OturumOlayi } from "@/lib/types";
import demoMatematikJson from "../../../../fixtures/matematik-bolme.json";

export const ODEV_STORAGE_KEY = "adimadim.odev.aktif";
export const OTURUM_STORAGE_KEY = "adimadim.oturum.aktif";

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

function yeniOturumOlustur(oturumId: string): Oturum {
  return {
    id: oturumId,
    ders: "matematik",
    baslangic: Date.now(),
    olaylar: [],
  };
}

function oturumOlayiKaydet(olay: OturumOlayi, oturumId: string): void {
  const dogrulananOlay = oturumOlayiSemasi.safeParse(olay);
  if (!dogrulananOlay.success) return;

  try {
    if (typeof window === "undefined" || !window.localStorage) return;

    let mevcutOturum: Oturum | null = null;
    const ham = window.localStorage.getItem(OTURUM_STORAGE_KEY);
    if (ham) {
      try {
        const parsed: unknown = JSON.parse(ham);
        const kontrol = oturumSemasi.safeParse(parsed);
        if (kontrol.success && kontrol.data.id === oturumId) {
          mevcutOturum = kontrol.data;
        }
      } catch {
        mevcutOturum = null;
      }
    }

    const taban = mevcutOturum ?? yeniOturumOlustur(oturumId);
    const guncel: Oturum = {
      ...taban,
      olaylar: [...taban.olaylar, dogrulananOlay.data],
    };

    window.localStorage.setItem(OTURUM_STORAGE_KEY, JSON.stringify(guncel));
  } catch {
    // localStorage kapalı veya doluysa sessizce devam et
  }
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
  const oturumIdAl = useCallback(() => {
    if (!oturumIdRef.current) {
      oturumIdRef.current = `oturum-mat-${Date.now()}`;
    }
    return oturumIdRef.current;
  }, []);

  const odev = useMemo<Odev | null | "yukleniyor">(() => {
    if (demoModu) {
      return demoOdeviYukle();
    }
    if (hamDepo === SSR_BEKLEME) {
      return "yukleniyor";
    }
    return depodanOdevYukle(hamDepo);
  }, [demoModu, hamDepo]);

  const handleOlay = useCallback(
    (olay: OturumOlayi) => {
      oturumOlayiKaydet(olay, oturumIdAl());
    },
    [oturumIdAl],
  );

  const handleBitir = useCallback(() => {
    router.push("/ozet");
  }, [router]);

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
              <Link href="/veli">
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
    <MatematikAkisi odev={odev} onOlay={handleOlay} onBitir={handleBitir} />
  );
}
