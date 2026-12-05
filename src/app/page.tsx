import type { Metadata } from "next";
import Link from "next/link";
import { GirisIkonu } from "@/components/giris/GirisIkonu";
import { DekorLekeler } from "@/components/parent";
import { Mascot } from "@/components/ui";

export const metadata: Metadata = {
  title: "AdımAdım — Sakin, Adım Adım Ödev Arkadaşı",
  description:
    "İlkokul 1–4. sınıf öğrencileri için DEHB dostu, cevabı vermeden düşündüren ödev çalışma arkadaşı.",
};

export default function AnaSayfa() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-6 py-10">
      <DekorLekeler />

      <main className="relative z-10 flex w-full max-w-[560px] flex-col items-center gap-6">
        <section
          aria-labelledby="acilis-baslik"
          className="flex w-full flex-col items-center rounded-[32px] border-[3px] border-cizgi bg-kart px-7 py-9 text-center shadow-[0_12px_32px_rgba(43,42,76,0.08)] sm:px-10 sm:py-11"
        >
          <Mascot hal="mutlu" boyut={132} />

          <h1
            id="acilis-baslik"
            className="mt-4 font-baslik text-[40px] font-extrabold leading-none text-yesil-koyu sm:text-[46px]"
          >
            AdımAdım
          </h1>
          <p className="mt-2 text-[19px] font-bold text-metin-ikincil">
            Hoş geldin! Kim giriş yapıyor?
          </p>

          <div className="mt-8 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <Link
              href="/cocuk"
              className="flex min-h-[128px] flex-col items-center justify-center gap-3 rounded-[26px] bg-yesil px-6 py-5 font-baslik text-[28px] font-extrabold leading-none text-metin-ters shadow-[0_6px_0_var(--yesil-koyu)] transition-transform duration-100 ease-out active:translate-y-1 active:shadow-[0_2px_0_var(--yesil-koyu)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
            >
              <GirisIkonu tur="cocuk" className="h-10 w-10 shrink-0" />
              <span>Öğrenci</span>
            </Link>

            <Link
              href="/veli"
              prefetch={false}
              className="flex min-h-[128px] flex-col items-center justify-center gap-3 rounded-[26px] border-[3px] border-cizgi bg-kart px-6 py-5 font-baslik text-[28px] font-extrabold leading-none text-yesil-koyu shadow-[0_6px_0_var(--cizgi)] transition-transform duration-100 ease-out active:translate-y-1 active:shadow-[0_2px_0_var(--cizgi)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
            >
              <GirisIkonu tur="veli" className="h-10 w-10 shrink-0" />
              <span>Veli</span>
            </Link>
          </div>
        </section>

        <nav
          aria-label="Bilgi bağlantıları"
          className="flex flex-wrap items-center justify-center gap-6"
        >
          <Link
            href="/tanitim"
            className="inline-flex min-h-[44px] items-center rounded-[16px] px-3 font-arayuz text-[16px] font-bold text-metin-ikincil hover:text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            AdımAdım nedir?
          </Link>
          <Link
            href="/fiyatlar"
            className="inline-flex min-h-[44px] items-center rounded-[16px] px-3 font-arayuz text-[16px] font-bold text-metin-ikincil hover:text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Fiyatlar
          </Link>
        </nav>
      </main>
    </div>
  );
}
