"use client";

import { useSyncExternalStore } from "react";
import { BaglantiButonu } from "@/components/child/BaglantiButonu";
import { DekorLekeler } from "@/components/parent/DekorLekeler";
import { Mascot, OdakToggle, StickyNote, TopBar } from "@/components/ui";
import { odevDogrula } from "@/lib/schema";

const ODEV_ANAHTARI = "adimadim.odev.aktif";

type Durum = "bekliyor" | "yok" | "matematik" | "turkce";

function depoAboneOl(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("focus", onStoreChange);
  document.addEventListener("visibilitychange", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("focus", onStoreChange);
    document.removeEventListener("visibilitychange", onStoreChange);
  };
}

function odevDurumu(): Durum {
  try {
    const sonuc = odevDogrula(
      JSON.parse(window.localStorage.getItem(ODEV_ANAHTARI) ?? "null"),
    );
    return sonuc.ok ? sonuc.odev.ders : "yok";
  } catch {
    return "yok";
  }
}

export default function CocukKarsilamaSayfasi() {
  const durum = useSyncExternalStore<Durum>(depoAboneOl, odevDurumu, () => "bekliyor");

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      <DekorLekeler />
      <TopBar>
        <OdakToggle />
      </TopBar>

      <main className="relative mx-auto flex w-full max-w-[1200px] flex-1 flex-col items-center justify-center gap-10 px-6 py-10 md:flex-row md:gap-20">
        <Mascot hal="mutlu" boyut={360} className="max-w-full h-auto" />

        <div className="flex max-w-[620px] flex-col items-center gap-7 text-center md:items-start md:text-left">
          <h1 className="font-baslik text-[40px] font-extrabold leading-tight text-metin-ana sm:text-[52px] md:text-[72px]">
            Merhaba! Bugün ne çalışıyoruz?
          </h1>

          {durum === "bekliyor" ? (
            <p className="text-[24px] font-bold text-metin-ikincil">Hazırlanıyor…</p>
          ) : durum === "yok" ? (
            <>
              <p className="text-[28px] font-bold text-metin-ikincil">
                Velinden ödev fotoğrafı çekmesini iste.
              </p>
              <BaglantiButonu
                href="/cocuk/matematik?demo=1"
                varyant="ikincil"
                ikon="/ikon/ok.svg"
              >
                Örnek ödevle dene
              </BaglantiButonu>
            </>
          ) : (
            <>
              <p className="text-[28px] font-bold text-metin-ikincil">
                Adım adım, birlikte gideceğiz.
              </p>
              <StickyNote>
                <p className="text-[20px] font-bold">
                  Defterini ve kalemini yanına al.
                </p>
              </StickyNote>
              <BaglantiButonu href={`/cocuk/${durum}`} ikon="/ikon/ok.svg">
                Ödevine başla
              </BaglantiButonu>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
