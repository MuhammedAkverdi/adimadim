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

      <main className="relative mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-5 py-3 sm:gap-6 sm:px-6 sm:py-4 md:flex-row md:gap-14 lg:gap-20 [@media(max-height:740px)]:justify-start [@media(max-height:740px)]:gap-3 [@media(max-height:740px)]:py-2">
        <div className="flex shrink-0 flex-col items-center gap-2 sm:gap-3">
          {!odakModu ? (
            <Mascot
              hal="mutlu"
              boyut={300}
              className="h-auto max-h-[36dvh] w-[clamp(140px,24vw,320px)] max-w-full object-contain [@media(max-height:740px)]:max-h-[22dvh] [@media(max-height:740px)]:w-[130px]"
            />
          ) : null}
          <p
            data-testid="karsilama-yz-bilgi"
            className="text-center font-arayuz text-[14px] font-bold text-metin-ikincil sm:text-[15px]"
          >
            Ben Adım, bir yapay zekâ yardımcısıyım.
          </p>
        </div>

        <div className="flex max-w-[620px] shrink-0 flex-col items-center gap-3.5 text-center sm:gap-5 md:items-start md:text-left [@media(max-height:740px)]:gap-2.5">
          <h1 className="font-baslik text-[clamp(26px,4.5vw,64px)] font-extrabold leading-tight text-metin-ana [@media(max-height:740px)]:text-[26px]">
            {karsilamaBasligi}
          </h1>

          {durum === "bekliyor" ? (
            <p className="text-[20px] font-bold text-metin-ikincil sm:text-[22px]">Hazırlanıyor…</p>
          ) : durum === "yok" ? (
            <>
              <p className="text-[clamp(18px,2.2vw,28px)] font-bold text-metin-ikincil">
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
              <p className="text-[clamp(18px,2.2vw,28px)] font-bold text-metin-ikincil">
                Adım adım, birlikte gideceğiz.
              </p>
              <StickyNote>
                <p className="text-[17px] font-bold sm:text-[20px]">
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
