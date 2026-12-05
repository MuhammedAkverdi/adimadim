"use client";

import { useSyncExternalStore } from "react";
import { ProfilDugmesi } from "@/components/ayarlar";
import { BaglantiButonu } from "@/components/child/BaglantiButonu";
import { DekorLekeler } from "@/components/parent/DekorLekeler";
import { Mascot, StickyNote, TopBar } from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import { cocukRotasi } from "@/lib/ders";
import { useProfil } from "@/lib/profil";
import { odevDogrula } from "@/lib/schema";
import type { Ders } from "@/lib/types";

const ODEV_ANAHTARI = "adimadim.odev.aktif";

type Durum = "bekliyor" | "yok" | Ders;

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
  const [profil] = useProfil();
  const odakModu = useOdak();
  const karsilamaBasligi = profil.ad
    ? `Merhaba ${profil.ad}! Bugün ne çalışıyoruz?`
    : "Merhaba! Bugün ne çalışıyoruz?";

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-zemin">
      {!odakModu ? <DekorLekeler /> : null}
      <TopBar className="shrink-0">
        <ProfilDugmesi kapsam="cocuk" />
      </TopBar>

      <main className="relative mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 flex-col items-center justify-center-safe gap-10 overflow-y-auto px-6 py-10 md:flex-row md:gap-20">
        <div className="flex flex-col items-center gap-3">
          {!odakModu ? (
            <Mascot hal="mutlu" boyut={360} className="max-w-full h-auto" />
          ) : null}
          <p
            data-testid="karsilama-yz-bilgi"
            className="text-center font-arayuz text-[15px] font-bold text-metin-ikincil"
          >
            Ben Adım, bir yapay zekâ yardımcısıyım.
          </p>
        </div>

        <div className="flex min-w-0 max-w-[620px] flex-col items-center gap-7 text-center md:items-start md:text-left">
          <h1 className="break-words font-baslik text-[40px] font-extrabold leading-[1.1] text-metin-ana sm:text-[52px] md:text-[72px]">
            {karsilamaBasligi}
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
              <BaglantiButonu href={cocukRotasi(durum)} ikon="/ikon/ok.svg">
                Ödevine başla
              </BaglantiButonu>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
