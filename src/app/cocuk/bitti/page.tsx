"use client";

import { useSyncExternalStore } from "react";
import { BaglantiButonu } from "@/components/child/BaglantiButonu";
import { DekorLekeler } from "@/components/parent/DekorLekeler";
import { Mascot, OdakToggle, StarBurst, TopBar } from "@/components/ui";
import { oturumlariOku } from "@/lib/session/oturum";
import { kutlamaMesaji } from "@/lib/session/ozet";

function aboneYok(): () => void {
  return () => {};
}

/** Bugün tamamlanan son oturumun mesajı; yoksa `null` (sayı uydurulmaz). */
function mesajAnlik(): string | null {
  return kutlamaMesaji(oturumlariOku(), Date.now());
}

export default function KutlamaSayfasi() {
  const mesaj = useSyncExternalStore(aboneYok, mesajAnlik, () => null);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      <DekorLekeler />
      <TopBar>
        <OdakToggle />
      </TopBar>

      <main className="relative mx-auto flex w-full max-w-[900px] flex-1 flex-col items-center justify-center gap-7 px-6 py-10 text-center">
        <div className="flex flex-col items-center">
          {mesaj ? <StarBurst /> : null}
          <Mascot
            hal={mesaj ? "sevincli" : "mutlu"}
            boyut={320}
            className="max-w-full h-auto"
          />
        </div>

        <h1 className="font-baslik text-[40px] font-extrabold leading-tight text-metin-ana sm:text-[56px] md:text-[72px]">
          {mesaj ? "Harika iş çıkardın!" : "Bugün çalışmaya hazırız"}
        </h1>
        {mesaj ? (
          <p className="text-[28px] font-bold text-metin-ikincil">{mesaj}</p>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-5">
          {mesaj ? (
            <BaglantiButonu href="/ozet" ikon="/ikon/yildiz.svg">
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
