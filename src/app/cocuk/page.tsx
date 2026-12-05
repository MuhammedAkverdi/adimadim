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

      <main className="relative mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 flex-col items-center justify-center gap-6 px-6 py-4 md:flex-row md:gap-14 lg:gap-20">
        <div className="flex flex-col items-center gap-3">
          {!odakModu ? (
            <Mascot
              hal="mutlu"
              boyut={300}
              className="h-auto max-h-[42dvh] w-[clamp(180px,24vw,320px)] max-w-full object-contain"
            />
          ) : null}
          <p
            data-testid="karsilama-yz-bilgi"
            className="text-center font-arayuz text-[15px] font-bold text-metin-ikincil"
          >
            Ben Adım, bir yapay zekâ yardımcısıyım.
          </p>
        </div>

        <div className="flex max-w-[620px] flex-col items-center gap-5 text-center md:items-start md:text-left">
          <h1 className="font-baslik text-[clamp(32px,4.5vw,64px)] font-extrabold leading-tight text-metin-ana">
            {karsilamaBasligi}
          </h1>

          {durum === "bekliyor" ? (
            <p className="text-[22px] font-bold text-metin-ikincil">Hazırlanıyor…</p>
          ) : durum === "yok" ? (
            <>
              <p className="text-[clamp(20px,2.2vw,28px)] font-bold text-metin-ikincil">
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
              <p className="text-[clamp(20px,2.2vw,28px)] font-bold text-metin-ikincil">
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
