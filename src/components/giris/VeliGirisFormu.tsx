"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { Button, Mascot } from "@/components/ui";

/** Açık yönlendirmeyi engeller: yalnız /veli veya /ozet yollarına izin verir. */
export function guvenliSonraYolu(sonra: string | null | undefined): string {
  if (!sonra) return "/veli";
  if (sonra.startsWith("//") || sonra.includes("\\")) return "/veli";
  if (
    sonra === "/veli" ||
    sonra.startsWith("/veli/") ||
    sonra.startsWith("/veli?") ||
    sonra === "/ozet" ||
    sonra.startsWith("/ozet/") ||
    sonra.startsWith("/ozet?")
  ) {
    return sonra;
  }
  return "/veli";
}

export function VeliGirisFormu() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const kullaniciId = useId();
  const sifreId = useId();

  const [kullanici, setKullanici] = useState("");
  const [sifre, setSifre] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hataMesaji, setHataMesaji] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (gonderiliyor) return;

    setGonderiliyor(true);
    setHataMesaji(null);

    try {
      const yanit = await fetch("/api/veli-giris", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kullanici, sifre }),
      });

      if (!yanit.ok) {
        setHataMesaji("Kullanıcı adı veya şifre hatalı.");
        return;
      }

      const hedef = guvenliSonraYolu(searchParams.get("sonra"));
      router.replace(hedef);
    } catch {
      setHataMesaji("Bağlantı kurulamadı. Lütfen tekrar dene.");
    } finally {
      setGonderiliyor(false);
    }
  }

  return (
    <div className="flex w-full max-w-[480px] flex-col items-center gap-5">
      <div className="w-full rounded-[32px] border-[3px] border-cizgi bg-kart px-7 py-8 shadow-[0_12px_32px_rgba(43,42,76,0.08)] sm:px-10 sm:py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[16px] px-2 font-arayuz text-[16px] font-extrabold text-metin-ikincil hover:text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            ← Geri
          </Link>
          <Mascot hal="mutlu" boyut={68} />
        </div>

        <h1 className="font-baslik text-[34px] font-extrabold leading-tight text-metin-ana">
          Veli girişi
        </h1>
        <p className="mt-1 text-[16px] font-semibold text-metin-ikincil">
          Veli paneline geçmek için demo giriş bilgilerini gir.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-2">
            <label
              htmlFor={kullaniciId}
              className="font-arayuz text-[16px] font-extrabold text-metin-ana"
            >
              Kullanıcı adı
            </label>
            <input
              id={kullaniciId}
              name="kullanici"
              type="text"
              autoComplete="username"
              value={kullanici}
              onChange={(e) => setKullanici(e.target.value)}
              className="min-h-[52px] w-full rounded-[18px] border-2 border-cizgi bg-zemin/40 px-4 py-3 font-arayuz text-[18px] font-bold text-metin-ana focus:border-yesil focus:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor={sifreId}
              className="font-arayuz text-[16px] font-extrabold text-metin-ana"
            >
              Şifre
            </label>
            <input
              id={sifreId}
              name="sifre"
              type="password"
              autoComplete="current-password"
              value={sifre}
              onChange={(e) => setSifre(e.target.value)}
              className="min-h-[52px] w-full rounded-[18px] border-2 border-cizgi bg-zemin/40 px-4 py-3 font-arayuz text-[18px] font-bold text-metin-ana focus:border-yesil focus:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
            />
          </div>

          {hataMesaji ? (
            <p
              role="alert"
              className="rounded-[20px] border-2 border-sari bg-sari-acik px-4 py-3 text-[15px] font-bold text-metin-ana"
            >
              {hataMesaji}
            </p>
          ) : null}

          <Button
            type="submit"
            varyant="ana"
            disabled={gonderiliyor}
            className="mt-1 min-h-[64px] w-full text-[22px]"
          >
            Giriş yap
          </Button>
        </form>

        <p className="mt-5 text-center text-[14px] font-semibold text-metin-ikincil">
          Demo: kullanıcı adı ve şifre admin
        </p>
      </div>
    </div>
  );
}
