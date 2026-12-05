"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Card, Chip, TopBar } from "@/components/ui";
import { aktifOturum, oturumlariOku } from "@/lib/session/oturum";
import { oturumSayilari, ozetCikar } from "@/lib/session/ozet";

const GOSTERILEN = 7;
const DERS_ADI = { matematik: "Matematik", turkce: "Türkçe" } as const;
const SATIR_RENGI = ["bg-yesil-acik", "bg-sari-acik", "bg-mavi-acik"];

function tarihYaz(zaman: number): string {
  const tarih = new Date(zaman);
  if (Number.isNaN(tarih.getTime())) return "Tarih yok";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(tarih);
}

function oturumlariTopla() {
  const gecmis = oturumlariOku();
  const aktif = aktifOturum();
  // Yarım kalan çalışma da gösterilir (henüz hiçbir şey yapılmadıysa gösterilmez).
  const hepsi =
    aktif && aktif.olaylar.length > 0 && !gecmis.some((o) => o.id === aktif.id)
      ? [aktif, ...gecmis]
      : gecmis;
  return {
    oturumlar: [...hepsi].sort((a, b) => b.baslangic - a.baslangic).slice(0, GOSTERILEN),
    simdi: Date.now(),
  };
}

function OzetIcerik() {
  const [{ oturumlar, simdi }] = useState(oturumlariTopla);
  const son = oturumlar[0];

  if (!son) {
    return (
      <Card className="flex flex-col items-start gap-5">
        <p className="text-[24px] font-bold">Henüz tamamlanan bir çalışma yok.</p>
        <Link href="/veli" className="text-[20px] font-extrabold text-yesil-koyu underline">
          Veli paneline git
        </Link>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <h2 className="font-baslik text-[30px] font-extrabold">Son çalışma</h2>
          <Chip renk="mavi">{`${DERS_ADI[son.ders]} · ${tarihYaz(son.baslangic)}`}</Chip>
        </div>
        <ul aria-label="Son çalışma özeti" className="flex flex-col gap-4">
          {ozetCikar(son, undefined, simdi).map((satir, i) => (
            <li key={satir} className={`rounded-[20px] px-5 py-4 text-[20px] font-extrabold ${SATIR_RENGI[i]}`}>
              {satir}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-4 font-baslik text-[26px] font-extrabold">Son çalışmalar</h2>
        <ul aria-label="Son çalışmalar" className="flex flex-col">
          {oturumlar.map((oturum) => {
            const sayilar = oturumSayilari(oturum);
            return (
              <li
                key={oturum.id}
                className="flex flex-wrap justify-between gap-3 border-b-2 border-cizgi py-3 text-[18px] font-bold last:border-b-0"
              >
                <span>{tarihYaz(oturum.baslangic)}</span>
                <span>{DERS_ADI[oturum.ders]}</span>
                <span>{`${sayilar.dogru} / ${sayilar.soru} doğru`}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Link href="/veli" className="text-[20px] font-extrabold text-yesil-koyu underline">
        Veli paneline git
      </Link>
    </>
  );
}

function aboneYok(): () => void {
  return () => {};
}

export default function OzetSayfasi() {
  const tarayicida = useSyncExternalStore(aboneYok, () => true, () => false);

  return (
    <>
      <TopBar>
        <Chip renk="yesil">Veli paneli</Chip>
      </TopBar>
      <main className="mx-auto flex w-full max-w-[800px] flex-col gap-8 px-6 py-8">
        <h1 className="font-baslik text-[44px] font-extrabold">Çalışma özeti</h1>
        {tarayicida ? <OzetIcerik /> : <p className="text-[20px] font-bold">Hazırlanıyor…</p>}
      </main>
    </>
  );
}
