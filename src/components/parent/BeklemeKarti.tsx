"use client";

import { useEffect, useState } from "react";
import { Button, Card, Mascot } from "@/components/ui";

export interface BeklemeKartiProps {
  onVazgec: () => void;
}

const BEKLEME_ASAMALARI = [
  { baslangicSn: 0, metin: "Fotoğraf küçültülüyor…" },
  { baslangicSn: 3, metin: "Sorular okunuyor…" },
  { baslangicSn: 12, metin: "Her soru küçük adımlara bölünüyor…" },
  { baslangicSn: 25, metin: "İpuçları cevap sızıntısına karşı denetleniyor…" },
] as const;

function asamaIndeksiBul(gecenSn: number): number {
  let indeks = 0;
  for (let i = 0; i < BEKLEME_ASAMALARI.length; i++) {
    if (gecenSn >= BEKLEME_ASAMALARI[i].baslangicSn) {
      indeks = i;
    }
  }
  return indeks;
}

/** Fotoğraf işlenirken gösterilen sakin, hareketsiz bekleme kartı. */
export function BeklemeKarti({ onVazgec }: BeklemeKartiProps) {
  const [gecenSn, setGecenSn] = useState(0);

  useEffect(() => {
    const zamanlayici = setInterval(() => {
      setGecenSn((sn) => (sn >= 25 ? sn : sn + 1));
    }, 1000);
    return () => clearInterval(zamanlayici);
  }, []);

  const asamaIndeksi = asamaIndeksiBul(gecenSn);
  const aktifAsama = BEKLEME_ASAMALARI[asamaIndeksi];

  return (
    <Card className="mx-auto flex w-full max-w-[720px] flex-col items-center gap-6 text-center">
      <Mascot hal="dusunen" boyut={230} />
      <div className="space-y-3">
        <p
          role="status"
          aria-live="polite"
          className="font-baslik text-[32px] font-extrabold leading-tight text-metin-ana"
        >
          {aktifAsama.metin}
        </p>

        <div
          aria-label={`Adım ${asamaIndeksi + 1} / ${BEKLEME_ASAMALARI.length}`}
          className="flex items-center justify-center gap-2.5 pt-1"
        >
          {BEKLEME_ASAMALARI.map((asama, idx) => {
            const gecildi = idx <= asamaIndeksi;
            return (
              <span
                key={asama.baslangicSn}
                data-gecildi={gecildi ? "true" : "false"}
                className={[
                  "h-3 w-3 rounded-full",
                  gecildi ? "bg-yesil" : "bg-cizgi",
                ].join(" ")}
              />
            );
          })}
        </div>

        <p className="font-arayuz text-[16px] leading-relaxed text-metin-ikincil">
          Ödevini küçük kartlara bölüyorum… Bu genelde 20–60 saniye sürer.
        </p>
        <p className="font-arayuz text-[15px] leading-relaxed text-metin-ikincil">
          Sayfa uzunsa biraz daha sürebilir; bu ekranda kalabilirsin.
        </p>
      </div>
      <Button varyant="ikincil" onClick={onVazgec}>
        Vazgeç
      </Button>
    </Card>
  );
}
