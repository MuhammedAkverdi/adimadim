"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Button,
  Card,
  Chip,
  Mascot,
  OdakToggle,
  StarBurst,
  StepTrack,
  TopBar,
} from "@/components/ui";
import { olayEkle, oturumBaslat, oturumuBitir } from "@/lib/session/oturum";
import type { Odev } from "@/lib/types";
import { OkumaPaneli } from "./OkumaPaneli";
import { SoruKarti } from "./SoruKarti";

export interface TurkceAkisiProps {
  /** `odevDogrula`'dan geçmiş Türkçe ödevi. */
  odev: Odev;
}

type Asama = { ad: "okuma" } | { ad: "soru"; sira: number } | { ad: "bitti" };

export function TurkceAkisi({ odev }: TurkceAkisiProps) {
  const [asama, setAsama] = useState<Asama>(
    odev.metin ? { ad: "okuma" } : { ad: "soru", sira: 0 },
  );

  useEffect(() => {
    oturumBaslat("turkce", Date.now());
    // Okuma metni yoksa ilk soru hemen açılır.
    if (!odev.metin) {
      olayEkle({ tip: "kart_basladi", soru_id: odev.sorular[0].id, zaman: Date.now() });
    }
  }, [odev]);

  function soruyaGec(sira: number) {
    olayEkle({ tip: "kart_basladi", soru_id: odev.sorular[sira].id, zaman: Date.now() });
    setAsama({ ad: "soru", sira });
  }

  function sonraki(sira: number) {
    if (sira + 1 < odev.sorular.length) {
      soruyaGec(sira + 1);
    } else {
      oturumuBitir(Date.now());
      setAsama({ ad: "bitti" });
    }
  }

  return (
    <>
      <TopBar>
        {asama.ad === "soru" ? (
          <StepTrack toplam={odev.sorular.length} simdiki={asama.sira + 1} />
        ) : null}
        <OdakToggle />
      </TopBar>
      <main className="mx-auto flex w-full max-w-[1300px] flex-col items-center gap-8 px-6 py-8">
        {asama.ad === "okuma" && odev.metin ? (
          <>
            <Card className="w-full max-w-[1080px]">
              <div className="mb-5">
                <Chip renk="lila">Türkçe · Okuduğunu anlama</Chip>
              </div>
              <OkumaPaneli metin={odev.metin} />
            </Card>
            <Button ikon="/ikon/ok.svg" onClick={() => soruyaGec(0)}>
              Okudum, sorulara geç
            </Button>
          </>
        ) : asama.ad === "soru" ? (
          <SoruKarti
            key={odev.sorular[asama.sira].id}
            soru={odev.sorular[asama.sira]}
            metin={odev.metin}
            sonSoruMu={asama.sira === odev.sorular.length - 1}
            onSonraki={() => sonraki(asama.sira)}
          />
        ) : (
          <Card className="flex w-full max-w-[720px] flex-col items-center gap-6 text-center">
            <StarBurst />
            <Mascot hal="sevincli" boyut={230} />
            <h1 className="font-baslik text-[48px] font-extrabold">Tebrikler!</h1>
            <p className="text-[26px] font-bold">Çalışmanı tamamladın.</p>
            <Link href="/ozet" className="text-[20px] font-extrabold text-yesil-koyu underline">
              Veli özeti
            </Link>
          </Card>
        )}
      </main>
    </>
  );
}
