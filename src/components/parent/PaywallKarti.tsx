"use client";

import Link from "next/link";
import { Card, Chip, Mascot } from "@/components/ui";
import { AILE_GUNLUK_LIMIT, UCRETSIZ_GUNLUK_LIMIT } from "@/lib/plan";

export interface PaywallKartiProps {
  onKapat?: () => void;
}

export function PaywallKarti({ onKapat }: PaywallKartiProps) {
  return (
    <Card
      role="alert"
      aria-label="Günlük ödev hakkı doldu"
      className="border-sari bg-sari-acik/45 px-6 py-6 sm:px-8 sm:py-7"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col items-start gap-4 sm:flex-row">
          <Mascot hal="dusunen" boyut={84} className="shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <Chip renk="sari">Günlük limit doldu</Chip>
            <h3 className="font-baslik text-[26px] font-extrabold leading-tight text-metin-ana">
              Bugünkü {UCRETSIZ_GUNLUK_LIMIT} ödev hakkın tamamlandı
            </h3>
            <p className="text-[16px] leading-relaxed text-metin-ikincil">
              Yarın yeniden yükleyebilir ya da Aile planına geçerek günde{" "}
              {AILE_GUNLUK_LIMIT} ödeve kadar devam edebilirsin.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
          <Link
            href="/fiyatlar"
            className="inline-flex min-h-[56px] items-center justify-center rounded-[24px] bg-yesil px-6 font-baslik text-[20px] font-extrabold text-metin-ters shadow-[0_5px_0_var(--yesil-koyu)] transition-transform duration-100 active:translate-y-1 active:shadow-[0_2px_0_var(--yesil-koyu)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Aile planlarını gör
          </Link>
          {onKapat ? (
            <button
              type="button"
              onClick={onKapat}
              className="inline-flex min-h-[56px] cursor-pointer items-center justify-center rounded-[24px] border-2 border-cizgi bg-kart px-5 font-arayuz text-[16px] font-bold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
            >
              Kapat
            </button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
