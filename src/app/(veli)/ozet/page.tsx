"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Card, Chip, OdakToggle, TopBar } from "@/components/ui";
import { dersEtiketi } from "@/lib/ders";
import { aktifOturum, oturumlariOku, oturumunOdevi } from "@/lib/session/oturum";
import {
  icgoruGirdisiCikar,
  oturumSayilari,
  ozetCikar,
  yarimMi,
  type IcgoruOturumOzeti,
} from "@/lib/session/ozet";
import type { Ders, Odev, Oturum } from "@/lib/types";
import { AdiminNotu } from "./AdiminNotu";

const GOSTERILEN = 7;
const SATIR_RENGI = ["bg-yesil-acik", "bg-sari-acik", "bg-mavi-acik"];

function guvenliDersEtiketi(ders: Ders): string {
  return dersEtiketi(ders) ?? "Çalışma";
}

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

interface Veri {
  kayitlar: { oturum: Oturum; yarim: boolean; odev?: Odev }[];
  toplamOturum: number;
  icgoruGirdisi: IcgoruOturumOzeti[];
  /** Bugünün başlangıcı. */
  simdi: number;
}

/** Dize döner: veri değişmedikçe `useSyncExternalStore` için aynı değer kalır. */
function veriAnlik(): string {
  const gecmis = oturumlariOku();
  const aktif = aktifOturum();
  // Yarım kalan çalışma da gösterilir (henüz hiçbir şey yapılmadıysa gösterilmez).
  const hepsi =
    aktif && aktif.olaylar.length > 0 && !gecmis.some((o) => o.id === aktif.id)
      ? [aktif, ...gecmis]
      : gecmis;
  const sirali = [...hepsi].sort((a, b) => b.baslangic - a.baslangic);
  const veri: Veri = {
    kayitlar: sirali
      .slice(0, GOSTERILEN)
      .map((oturum) => {
        const yarim = yarimMi(oturum);
        return { oturum, yarim, odev: yarim ? oturumunOdevi(oturum) : undefined };
      }),
    toplamOturum: sirali.length,
    icgoruGirdisi: icgoruGirdisiCikar(sirali, oturumunOdevi),
    simdi: new Date().setHours(0, 0, 0, 0),
  };
  return JSON.stringify(veri);
}

function veriyeAboneOl(degisti: () => void): () => void {
  window.addEventListener("storage", degisti);
  window.addEventListener("focus", degisti);
  document.addEventListener("visibilitychange", degisti);
  return () => {
    window.removeEventListener("storage", degisti);
    window.removeEventListener("focus", degisti);
    document.removeEventListener("visibilitychange", degisti);
  };
}

function OzetIcerik({
  veri: { kayitlar, toplamOturum, icgoruGirdisi, simdi },
}: {
  veri: Veri;
}) {
  const son = kayitlar[0];

  if (!son) {
    return (
      <Card className="flex flex-col items-start gap-5">
        <p className="text-[24px] font-bold">Henüz tamamlanan bir çalışma yok.</p>
        <Link href="/veli" prefetch={false} className="text-[20px] font-extrabold text-yesil-koyu underline">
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
          <Chip renk="mavi">{`${guvenliDersEtiketi(son.oturum.ders)} · ${tarihYaz(son.oturum.baslangic)}`}</Chip>
          {son.yarim ? <Chip renk="sari">Yarım kaldı</Chip> : null}
        </div>
        <ul aria-label="Son çalışma özeti" className="flex flex-col gap-4">
          {ozetCikar(son.oturum, son.odev, simdi).map((satir, i) => (
            <li key={satir} className={`rounded-[20px] px-5 py-4 text-[20px] font-extrabold ${SATIR_RENGI[i]}`}>
              {satir}
            </li>
          ))}
        </ul>
      </Card>

      <AdiminNotu
        toplamOturum={toplamOturum}
        icgoruGirdisi={icgoruGirdisi}
      />

      <Card>
        <h2 className="mb-4 font-baslik text-[26px] font-extrabold">Son çalışmalar</h2>
        <ul aria-label="Son çalışmalar" className="flex flex-col">
          {kayitlar.map(({ oturum, yarim, odev }) => {
            const sayilar = oturumSayilari(oturum, odev);
            return (
              <li
                key={oturum.id}
                className="flex flex-wrap justify-between gap-3 border-b-2 border-cizgi py-3 text-[18px] font-bold last:border-b-0"
              >
                <span>{tarihYaz(oturum.baslangic)}</span>
                <span>{guvenliDersEtiketi(oturum.ders)}</span>
                <span>{`${sayilar.dogru} / ${sayilar.soru} doğru${yarim ? " · yarım kaldı" : ""}`}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Link href="/veli" prefetch={false} className="text-[20px] font-extrabold text-yesil-koyu underline">
        Veli paneline git
      </Link>
    </>
  );
}

export default function OzetSayfasi() {
  // Sunucuda `null`: depo yalnız tarayıcıda okunur.
  const anlik = useSyncExternalStore(veriyeAboneOl, veriAnlik, () => null);

  return (
    <>
      <TopBar>
        <Link
          href="/veli"
          prefetch={false}
          className="inline-flex min-h-[44px] items-center rounded-[18px] bg-yesil-acik px-4 py-2 font-arayuz text-[16px] font-extrabold text-yesil-koyu focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
        >
          Veli paneli
        </Link>
        <OdakToggle />
      </TopBar>
      <main className="mx-auto flex w-full max-w-[800px] flex-col gap-8 px-6 py-8">
        <h1 className="font-baslik text-[44px] font-extrabold">Çalışma özeti</h1>
        {anlik !== null ? (
          <OzetIcerik veri={JSON.parse(anlik) as Veri} />
        ) : (
          <p className="text-[20px] font-bold">Hazırlanıyor…</p>
        )}
      </main>
    </>
  );
}
