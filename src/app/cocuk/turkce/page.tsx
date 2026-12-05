"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, useSyncExternalStore } from "react";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { Card, Mascot } from "@/components/ui";
import { odevDogrula } from "@/lib/schema";
import type { Odev } from "@/lib/types";
import demoOdev from "../../../../fixtures/turkce-okuma.json";

const ODEV_ANAHTARI = "adimadim.odev.aktif";

function odevYukle(demo: boolean): Odev | null {
  try {
    const veri: unknown = demo
      ? demoOdev
      : JSON.parse(window.localStorage.getItem(ODEV_ANAHTARI) ?? "null");
    const sonuc = odevDogrula(veri);
    return sonuc.ok && sonuc.odev.ders === "turkce" ? sonuc.odev : null;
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

function OdevEkrani({ demo }: { demo: boolean }) {
  const [odev] = useState(() => odevYukle(demo));

  if (!odev) {
    return (
      <main className="mx-auto w-full max-w-[720px] px-6 py-16">
        <Card className="flex flex-col items-center gap-6 text-center">
          <Mascot hal="dusunen" />
          <h1 className="font-baslik text-[44px] font-extrabold">Ödev bulunamadı</h1>
          <p className="text-[24px] font-bold">Velinden ödevi yüklemesini iste.</p>
          <Link href="/veli" className="text-[20px] font-extrabold text-yesil-koyu underline">
            Veli paneline git
          </Link>
        </Card>
      </main>
    );
  }

  return <TurkceAkisi odev={odev} />;
}

function TurkceIcerik() {
  const demo = useSearchParams().get("demo") === "1";
  // localStorage yalnız tarayıcıda okunur.
  const tarayicida = useSyncExternalStore(aboneYok, () => true, () => false);

  return tarayicida ? <OdevEkrani key={String(demo)} demo={demo} /> : <Yukleniyor />;
}

export default function TurkceSayfasi() {
  return (
    <Suspense fallback={<Yukleniyor />}>
      <TurkceIcerik />
    </Suspense>
  );
}
