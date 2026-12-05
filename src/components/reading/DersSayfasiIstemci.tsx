"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useSyncExternalStore } from "react";
import { useBitinceSifirla } from "@/components/child/useBitinceSifirla";
import { Card, Mascot } from "@/components/ui";
import { odevDogrula } from "@/lib/schema";
import type { Ders, Odev } from "@/lib/types";
import { TurkceAkisi } from "./TurkceAkisi";

const ODEV_ANAHTARI = "adimadim.odev.aktif";
const SSR_BEKLEME = "__SSR_BEKLEME__";

function depoAnlik(): string | null {
  try {
    return window.localStorage.getItem(ODEV_ANAHTARI);
  } catch {
    return null;
  }
}

function odevYukle(
  ders: Ders,
  demoOdev: unknown,
  demo: boolean,
  ham: string | null,
): Odev | null {
  try {
    const veri: unknown = demo ? demoOdev : JSON.parse(ham ?? "null");
    const sonuc = odevDogrula(veri);
    return sonuc.ok && sonuc.odev.ders === ders ? sonuc.odev : null;
  } catch {
    return null;
  }
}

function aboneYok(): () => void {
  return () => {};
}

function Yukleniyor() {
  return <p className="p-10 text-center text-[24px] font-bold">Hazırlanıyor…</p>;
}

export interface DersSayfasiIstemciProps {
  ders: Ders;
  demoOdev: unknown;
}

function DersIcerik({ ders, demoOdev }: DersSayfasiIstemciProps) {
  const demo = useSearchParams().get("demo") === "1";
  const router = useRouter();
  const [tur, bittiIsaretle] = useBitinceSifirla();
  // localStorage yalnız tarayıcıda okunur.
  const ham = useSyncExternalStore(aboneYok, depoAnlik, () => SSR_BEKLEME);
  const odev = useMemo(
    () => (ham === SSR_BEKLEME ? null : odevYukle(ders, demoOdev, demo, ham)),
    [ders, demoOdev, demo, ham],
  );

  if (ham === SSR_BEKLEME) return <Yukleniyor />;

  if (!odev) {
    return (
      <main className="mx-auto w-full max-w-[720px] px-6 py-16">
        <Card className="flex flex-col items-center gap-6 text-center">
          <Mascot hal="dusunen" />
          <h1 className="font-baslik text-[44px] font-extrabold">Ödev bulunamadı</h1>
          <p className="text-[24px] font-bold">Velinden ödevi yüklemesini iste.</p>
          <Link
            href="/veli"
            prefetch={false}
            className="inline-flex min-h-[44px] items-center text-[20px] font-extrabold text-yesil-koyu underline"
          >
            Veli paneline git
          </Link>
        </Card>
      </main>
    );
  }

  return (
    <TurkceAkisi
      key={`${ders}:${tur}:${demo ? "demo" : ham}`}
      odev={odev}
      demoModu={demo}
      onBitir={() => {
        if (!demo) {
          try {
            window.localStorage.removeItem(ODEV_ANAHTARI);
          } catch {
            // Sessizce geç
          }
        }
        bittiIsaretle();
        router.push("/cocuk/bitti");
      }}
    />
  );
}

export function DersSayfasiIstemci({ ders, demoOdev }: DersSayfasiIstemciProps) {
  return (
    <Suspense fallback={<Yukleniyor />}>
      <DersIcerik ders={ders} demoOdev={demoOdev} />
    </Suspense>
  );
}
