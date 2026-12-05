"use client";

import { useSyncExternalStore } from "react";
import { BaglantiButonu } from "@/components/child/BaglantiButonu";
import { DekorLekeler } from "@/components/parent/DekorLekeler";
import { Chip, Mascot, OdakToggle, StarBurst, TopBar } from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import { dersEtiketi } from "@/lib/ders";
import { oturumlariOku } from "@/lib/session/oturum";
import { kutlamaMesaji } from "@/lib/session/ozet";

function aboneYok(): () => void {
  return () => {};
}

/** Bugün tamamlanan son oturumun mesajı ve dersi; yoksa boş dize (sayı uydurulmaz). */
function kutlamaAnlik(): string {
  const oturumlar = oturumlariOku();
  const simdi = Date.now();
  const mesaj = kutlamaMesaji(oturumlar, simdi);
  if (!mesaj) return "";
  const son = oturumlar.find((o) => o.olaylar.some((e) => e.tip === "oturum_bitti"));
  const ders = son ? dersEtiketi(son.ders) ?? "" : "";
  return JSON.stringify({ mesaj, ders });
}

export default function KutlamaSayfasi() {
  const ham = useSyncExternalStore(aboneYok, kutlamaAnlik, () => "");
  const veri = ham ? (JSON.parse(ham) as { mesaj: string; ders: string }) : null;
  const mesaj = veri?.mesaj ?? null;
  const ders = veri?.ders || null;
  const odakModu = useOdak();

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-zemin">
      {!odakModu ? <DekorLekeler /> : null}
      <TopBar>
        <OdakToggle />
      </TopBar>

      <main className="relative mx-auto flex w-full max-w-[900px] flex-1 flex-col items-center justify-center gap-7 px-6 py-10 text-center">
        {odakModu ? (
          mesaj ? (
            <span
              aria-hidden="true"
              className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-yesil font-baslik text-[44px] font-extrabold text-metin-ters"
            >
              ✓
            </span>
          ) : null
        ) : (
          <div className="flex flex-col items-center">
            {mesaj ? <StarBurst /> : null}
            <Mascot
              hal={mesaj ? "sevincli" : "mutlu"}
              boyut={320}
              className="max-w-full h-auto"
            />
          </div>
        )}

        {ders ? <Chip renk="mavi">{ders}</Chip> : null}

        <h1 className="font-baslik text-[40px] font-extrabold leading-tight text-metin-ana sm:text-[56px] md:text-[72px]">
          {mesaj ? "Harika iş çıkardın!" : "Bugün çalışmaya hazırız"}
        </h1>
        {mesaj ? (
          <p className="text-[28px] font-bold text-metin-ikincil">{mesaj}</p>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-5">
          {mesaj ? (
            <BaglantiButonu href="/ozet" prefetch={false} ikon="/ikon/yildiz.svg">
              Veline göster
            </BaglantiButonu>
          ) : null}
          <BaglantiButonu href="/cocuk" varyant="ikincil" ikon="/ikon/ok.svg">
            Ana ekran
          </BaglantiButonu>
        </div>
      </main>
    </div>
  );
}
