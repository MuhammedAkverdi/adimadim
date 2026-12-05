"use client";

import { notFound } from "next/navigation";
import { useState } from "react";
import {
  AnswerBox,
  Button,
  Card,
  Chip,
  Mascot,
  OdakToggle,
  SpeechBubble,
  StarBurst,
  StepStone,
  StepTrack,
  StickyNote,
  Timer,
  TopBar,
} from "@/components/ui";

const RENK_TOKENLARI = [
  { ad: "--bg-zemin", sinif: "bg-zemin border border-cizgi" },
  { ad: "--bg-kart", sinif: "bg-kart border border-cizgi" },
  { ad: "--cizgi", sinif: "bg-cizgi" },
  { ad: "--metin-ana", sinif: "bg-metin-ana" },
  { ad: "--metin-ikincil", sinif: "bg-metin-ikincil" },
  { ad: "--metin-ters", sinif: "bg-metin-ters border border-cizgi" },
  { ad: "--yesil", sinif: "bg-yesil" },
  { ad: "--yesil-koyu", sinif: "bg-yesil-koyu" },
  { ad: "--yesil-acik", sinif: "bg-yesil-acik" },
  { ad: "--sari", sinif: "bg-sari" },
  { ad: "--sari-acik", sinif: "bg-sari-acik" },
  { ad: "--mavi", sinif: "bg-mavi" },
  { ad: "--mavi-acik", sinif: "bg-mavi-acik" },
  { ad: "--mercan", sinif: "bg-mercan" },
  { ad: "--mercan-acik", sinif: "bg-mercan-acik" },
  { ad: "--lila", sinif: "bg-lila" },
  { ad: "--lila-acik", sinif: "bg-lila-acik" },
];

export default function UiKitPage() {
  const [cevap, setCevap] = useState("23");
  const [odulSayaci, setOdulSayaci] = useState(0);

  // Tasarım vitrini yalnız geliştirme içindir.
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="min-h-screen bg-zemin pb-20 text-metin-ana">
      <TopBar>
        <StepTrack toplam={6} simdiki={2} />
        <OdakToggle />
        <Timer kalanSn={105} toplamSn={120} />
      </TopBar>

      <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-12 px-6 pt-6">
        <header className="flex flex-col gap-2">
          <h1 className="font-baslik text-[48px] font-extrabold leading-tight text-metin-ana">
            AdımAdım · Tasarım Sistemi Vitrini
          </h1>
          <p className="font-arayuz text-[20px] font-semibold text-metin-ikincil">
            Üst çubuktaki Odak modu anahtarı ile Standart ve Odak görünümleri
            karşılaştırılabilir.
          </p>
        </header>

        <section className="flex flex-col gap-4">
          <h2 className="font-baslik text-[32px] font-extrabold">Renkler</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {RENK_TOKENLARI.map((token) => (
              <div
                key={token.ad}
                className="flex flex-col gap-2 rounded-[20px] bg-kart p-3 border border-cizgi"
              >
                <div className={`h-14 w-full rounded-[14px] ${token.sinif}`} />
                <span className="font-arayuz text-[14px] font-bold text-metin-ana">
                  {token.ad}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-baslik text-[32px] font-extrabold">Yazı</h2>
          <Card className="flex flex-col gap-4">
            <p className="font-baslik text-[46px] font-extrabold leading-tight">
              Başlık · Baloo 2 ExtraBold — Hadi başlayalım!
            </p>
            <p className="font-arayuz text-[30px] font-bold leading-snug">
              Kart metni · Nunito Bold — Önce toplam meyveyi bulalım.
            </p>
            <p className="font-okuma text-[32px] leading-[1.5]">
              Okuma metni · Andika — Bir gün Nasrettin Hoca&apos;nın eşeği
              çalınmış. (ğ, ş, ı, İ, ö, ü, ç)
            </p>
            <p className="font-arayuz text-[18px] font-semibold text-metin-ikincil">
              Açıklama metni · Nunito SemiBold 18
            </p>
          </Card>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-baslik text-[32px] font-extrabold">Butonlar</h2>
          <div className="flex flex-wrap items-center gap-5">
            <Button varyant="ana" ikon="/ikon/onay.svg">
              Kontrol et
            </Button>
            <Button varyant="ikincil" ikon="/ikon/hoparlor.svg">
              Sesli Oku
            </Button>
            <Button varyant="ipucu" ikon="/ikon/ampul.svg">
              İpucu iste
            </Button>
            <Button varyant="ana" disabled>
              Pasif Buton
            </Button>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-baslik text-[32px] font-extrabold">
            Kart, Çipler, Defter Notu ve Cevap Kutusu
          </h2>
          <Card className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <Chip renk="mavi">Soru 1 · Matematik</Chip>
              <Chip renk="lila">Türkçe Okuma</Chip>
              <Chip renk="yesil">Tamamlandı</Chip>
              <Chip renk="sari">İpucu Hazır</Chip>
            </div>

            <h3 className="font-baslik text-[42px] font-extrabold leading-tight">
              Önce toplam meyveyi bulalım.
            </h3>

            <p className="font-arayuz text-[26px] font-bold">
              14 elma ile 9 armudu defterine alt alta yaz ve topla.
            </p>

            <StickyNote>Bulduğun sayıyı defterinde kutu içine al.</StickyNote>

            <div className="flex flex-wrap items-center gap-5">
              <span className="font-arayuz text-[24px] font-extrabold">
                Defterindeki sayı:
              </span>
              <AnswerBox
                value={cevap}
                onChange={setCevap}
                aria-label="Defterindeki sayı"
                inputMode="numeric"
              />
              <Button varyant="ana" ikon="/ikon/onay.svg">
                Kontrol et
              </Button>
            </div>
          </Card>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-baslik text-[32px] font-extrabold">
            Maskot · Adım (kaplumbağa)
          </h2>
          <div className="flex flex-wrap items-end gap-8">
            <div className="flex flex-col items-center gap-2">
              <Mascot hal="mutlu" />
              <span className="font-arayuz text-[16px] font-bold text-metin-ikincil">
                mutlu
              </span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Mascot hal="sevincli" />
              <span className="font-arayuz text-[16px] font-bold text-metin-ikincil">
                sevincli
              </span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Mascot hal="dusunen" />
              <span className="font-arayuz text-[16px] font-bold text-metin-ikincil">
                dusunen
              </span>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-baslik text-[32px] font-extrabold">
            Adım Taşları ve İlerleme
          </h2>
          <div className="flex flex-wrap items-center gap-6">
            <StepStone durum="bitti" adimNo={1} />
            <StepStone durum="simdi" adimNo={2} />
            <StepStone durum="sirada" adimNo={3} />
          </div>
          <StepTrack toplam={6} simdiki={2} />
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-baslik text-[32px] font-extrabold">
            Konuşma Balonu (İpucu 1–3)
          </h2>
          <div className="grid gap-6 lg:grid-cols-3">
            <SpeechBubble seviye={1}>
              <p className="font-arayuz text-[22px] font-bold">
                Elmaları ve armutları birleştiriyoruz. Yani toplama yapacağız!
              </p>
            </SpeechBubble>
            <SpeechBubble seviye={2}>
              <p className="font-arayuz text-[22px] font-bold">
                Önce birler basamağındaki 4 ile 9&apos;u topla.
              </p>
            </SpeechBubble>
            <SpeechBubble seviye={3}>
              <p className="font-arayuz text-[22px] font-bold">
                Elde gelen 1 onluğu onlar basamağına eklemeyi unutma.
              </p>
            </SpeechBubble>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-baslik text-[32px] font-extrabold">
            Eriyen Dondurma Sayacı ve Ödül Patlaması
          </h2>
          <div className="flex flex-wrap items-center gap-6">
            <Timer kalanSn={120} toplamSn={120} />
            <Timer kalanSn={90} toplamSn={120} />
            <Timer kalanSn={0} toplamSn={120} />
          </div>
          <div className="flex items-center gap-6 pt-4">
            <Button
              varyant="ipucu"
              ikon="/ikon/yildiz.svg"
              onClick={() => setOdulSayaci((s) => s + 1)}
            >
              Yıldız patlamasını oynat
            </Button>
            <div className="relative flex h-12 w-12 items-center justify-center">
              {odulSayaci > 0 ? <StarBurst key={odulSayaci} aktif /> : null}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
