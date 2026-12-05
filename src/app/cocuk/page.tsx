"use client";

import { useSyncExternalStore } from "react";
import { BaglantiButonu } from "@/components/child/BaglantiButonu";
import { DekorLekeler } from "@/components/parent/DekorLekeler";
import { Mascot, OdakToggle, StickyNote, TopBar } from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import { cocukRotasi } from "@/lib/ders";
import { odevDogrula } from "@/lib/schema";
import type { SesTercihi } from "@/lib/ses/ayar";
import { useSesTercihi } from "@/lib/ses/useSes";
import type { Ders } from "@/lib/types";

const SES_SECENEKLERI: readonly { deger: SesTercihi; etiket: string }[] = [
  { deger: "kadin", etiket: "Kadın sesi" },
  { deger: "erkek", etiket: "Erkek sesi" },
];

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
  const [sesTercihi, sesTercihiDegistir] = useSesTercihi();
  const odakModu = useOdak();

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-zemin">
      {!odakModu ? <DekorLekeler /> : null}
      <TopBar>
        <div
          role="radiogroup"
          aria-label="Adım'ın sesi"
          className="inline-flex items-center gap-1 rounded-[20px] border-2 border-cizgi bg-kart p-1"
        >
          {SES_SECENEKLERI.map((secenek) => {
            const secili = sesTercihi === secenek.deger;
            return (
              <button
                key={secenek.deger}
                type="button"
                role="radio"
                aria-checked={secili}
                onClick={() => sesTercihiDegistir(secenek.deger)}
                className={[
                  "inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-[16px] px-3 font-arayuz text-[15px] font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
                  secili
                    ? "bg-yesil text-metin-ters"
                    : "bg-transparent text-metin-ikincil hover:text-metin-ana",
                ].join(" ")}
              >
                {secenek.etiket}
              </button>
            );
          })}
        </div>
        <OdakToggle />
      </TopBar>

      <main className="relative mx-auto flex w-full max-w-[1200px] flex-1 flex-col items-center justify-center gap-10 px-6 py-10 md:flex-row md:gap-20">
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
