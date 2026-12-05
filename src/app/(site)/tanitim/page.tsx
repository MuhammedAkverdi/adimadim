import type { Metadata } from "next";
import Link from "next/link";
import { DekorLekeler } from "@/components/parent";
import { Card, Chip, Mascot, OdakToggle, TopBar } from "@/components/ui";

export const metadata: Metadata = {
  title: "AdımAdım — Sakin, Adım Adım Ödev Arkadaşı",
  description:
    "2–4. sınıf öğrencileri için DEHB dostu, cevabı vermeden düşündüren ödev çalışma arkadaşı.",
};

const UC_ADIM = [
  {
    no: "1",
    baslik: "Fotoğrafını çek",
    aciklama:
      "Veli, Matematik, Türkçe, Fen ya da Sosyal ödev sayfasının fotoğrafını yükler.",
    renk: "yesil" as const,
  },
  {
    no: "2",
    baslik: "Tek kartlara bölünsün",
    aciklama:
      "Kalabalık çalışma sayfası, gözü yormayan 2 dakikalık tek kartlara ayrılır.",
    renk: "sari" as const,
  },
  {
    no: "3",
    baslik: "Çocuğun kendi çözsün",
    aciklama:
      "Kâğıt-kalemle ve sakin sesli yönlendirmeyle, cevabı almadan kendi çözer.",
    renk: "mavi" as const,
  },
];

export default function TanitimSayfasi() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <DekorLekeler />

      <TopBar>
        <nav
          aria-label="Ana gezinti"
          className="flex flex-wrap items-center gap-3"
        >
          <Link
            href="/fiyatlar"
            className="inline-flex min-h-[44px] items-center rounded-[18px] px-4 py-2font-arayuz text-[16px] font-extrabold text-metin-ana hover:bg-sari-acik/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Fiyatlar
          </Link>
          <Link
            href="/veli"
            prefetch={false}
            className="inline-flex min-h-[44px] items-center rounded-[18px] bg-yesil-acik px-4 py-2font-arayuz text-[16px] font-extrabold text-yesil-koyu focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Veli paneli
          </Link>
          <OdakToggle />
        </nav>
      </TopBar>

      <main className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-12 px-6 pb-16 pt-6">
        {/* Hero */}
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Chip renk="yesil">2–4. sınıf · Matematik, Türkçe, Fen ve Sosyal</Chip>
            <h1 className="font-baslik text-[46px] font-extrabold leading-[1.08] text-metin-ana sm:text-[64px]">
              Ödev zamanı artık daha sakin.
            </h1>
            <p className="max-w-2xl text-[20px] leading-relaxed text-metin-ikincil">
              AdımAdım, uzun ödev sayfalarını tek seferde bir karta bölerek
              çocuğunun dikkatini korumasını destekler ve evde ödev yapmayı
              kolaylaştırır.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/veli"
                prefetch={false}
                className="inline-flex min-h-[72px] items-center justify-center rounded-[30px] bg-yesil px-9 font-baslik text-[26px] font-extrabold text-metin-ters shadow-[0_6px_0_var(--yesil-koyu)] transition-transform duration-100 active:translate-y-1 active:shadow-[0_2px_0_var(--yesil-koyu)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
              >
                Hemen dene
              </Link>
              <Link
                href="/fiyatlar"
                className="inline-flex min-h-[72px] items-center justify-center rounded-[30px] border-[3px] border-cizgi bg-kart px-9 font-baslik text-[26px] font-extrabold text-yesil-koyu shadow-[0_6px_0_var(--cizgi)] transition-transform duration-100 active:translate-y-1 active:shadow-[0_2px_0_var(--cizgi)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
              >
                Fiyatlar
              </Link>
            </div>
          </div>

          <Card className="flex flex-col items-center gap-4 text-center lg:col-span-5">
            <Mascot hal="mutlu" boyut={210} />
            <p className="font-baslik text-[26px] font-extrabold text-metin-ana">
              Cevabı vermez, düşündürür
            </p>
            <p className="text-[16px] leading-relaxed text-metin-ikincil">
              Adım, 3 kademeli küçük ipuçlarıyla çocuğun kâğıtta kendi yolunu
              bulmasına eşlik eder.
            </p>
          </Card>
        </section>

        {/* 3 adım */}
        <section aria-labelledby="nasil-baslik" className="space-y-5">
          <h2
            id="nasil-baslik"
            className="font-baslik text-[34px] font-extrabold text-metin-ana sm:text-[40px]"
          >
            3 adımda sakin ödev rutini
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {UC_ADIM.map((adim) => (
              <Card key={adim.no} className="flex flex-col gap-3 px-7 py-7">
                <Chip renk={adim.renk}>Adım {adim.no}</Chip>
                <h3 className="font-baslik text-[26px] font-extrabold text-metin-ana">
                  {adim.baslik}
                </h3>
                <p className="text-[16px] leading-relaxed text-metin-ikincil">
                  {adim.aciklama}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* İlkeler: Sokratik + Odak modu + Gizlilik */}
        <section
          aria-label="AdımAdım ilkeleri"
          className="grid grid-cols-1 gap-6 md:grid-cols-3"
        >
          <Card className="space-y-3 px-7 py-7">
            <Chip renk="sari">Sokratik ipucu</Chip>
            <h3 className="font-baslik text-[26px] font-extrabold text-metin-ana">
              Cevabı vermez, düşündürür
            </h3>
            <p className="text-[16px] leading-relaxed text-metin-ikincil">
              Hiçbir ipucu doğrudan cevabı söylemez. Çocuk önce kâğıt-kalemle
              dener, takıldığında küçük bir soruyla kendi çözer.
            </p>
          </Card>

          <Card className="space-y-3 px-7 py-7">
            <Chip renk="lila">Odak modu</Chip>
            <h3 className="font-baslik text-[26px] font-extrabold text-metin-ana">
              Daha sakin renkler ve hareketsiz ekran
            </h3>
            <p className="text-[16px] leading-relaxed text-metin-ikincil">
              Çocuk okurken ve çözerken ekranda hiçbir şey hareket etmez. Odak
              modu renkleri yumuşatır ve dikkati tek kartta tutmayı kolaylaştırır.
            </p>
          </Card>

          <Card className="space-y-3 px-7 py-7">
            <Chip renk="yesil">Önce gizlilik</Chip>
            <h3 className="font-baslik text-[26px] font-extrabold text-metin-ana">
              Veriler cihazında kalır
            </h3>
            <p className="text-[16px] leading-relaxed text-metin-ikincil">
              Fotoğraf sunucuda saklanmaz; çalışma verisi yalnız bu cihazda
              tutulur.
            </p>
          </Card>
        </section>

        {/* Tek kaynaklı araştırma notu + tıbbi iddia yok uyarısı */}
        <Card className="flex flex-col items-start justify-between gap-6 bg-mavi-acik/45 px-7 py-7 md:flex-row md:items-center">
          <div className="max-w-3xl space-y-2">
            <Chip renk="mavi">Neden adım adım?</Chip>
            <p className="text-[18px] font-bold leading-relaxed text-metin-ana">
              Türkiye&apos;de 2–4. sınıf öğrencileriyle yapılan ulusal bir
              çalışmada DEHB yaygınlığı %12,4 bulundu (Ercan ve ark., 2022).
            </p>
            <p className="text-[15px] leading-relaxed text-metin-ikincil">
              AdımAdım bir eğitim destek aracıdır; tıbbi değerlendirme yapmaz,
              evdeki ödev sürecini sakinleştirerek destekler ve kolaylaştırır.
            </p>
          </div>
          <Mascot hal="sevincli" boyut={128} className="shrink-0" />
        </Card>
      </main>
    </div>
  );
}
