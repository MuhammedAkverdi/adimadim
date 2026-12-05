"use client";

import Link from "next/link";
import { GezinmeIkonu } from "@/components/ui";

export interface KartGezinmeProps {
  geriMumkun: boolean;
  ileriMumkun: boolean;
  onGeri: () => void;
  onIleri: () => void;
  className?: string;
}

const DUGME_STIL =
  "inline-flex min-h-[56px] min-w-[56px] shrink-0 items-center justify-center gap-1.5 sm:gap-2 rounded-[22px] border-[3px] border-cizgi bg-kart px-2.5 sm:px-5 font-baslik text-[15px] sm:text-[19px] font-extrabold leading-none text-yesil-koyu whitespace-nowrap select-none cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:opacity-45 disabled:cursor-not-allowed";

export function KartGezinme({
  geriMumkun,
  ileriMumkun,
  onGeri,
  onIleri,
  className = "",
}: KartGezinmeProps) {
  return (
    <nav
      aria-label="Kart gezinme"
      className={[
        "flex w-full min-w-0 items-center justify-between gap-2",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Link
        href="/cocuk"
        aria-label="Ana sayfaya dön"
        className={DUGME_STIL}
      >
        <GezinmeIkonu tur="ana-sayfa" className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" />
        <span>Ana sayfa</span>
      </Link>

      <div className="flex min-w-0 shrink-0 items-center gap-2">
        <button
          type="button"
          aria-label="Önceki kart"
          disabled={!geriMumkun}
          onClick={onGeri}
          className={DUGME_STIL}
        >
          <GezinmeIkonu tur="geri" className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" />
          <span>Geri</span>
        </button>

        <button
          type="button"
          aria-label="Sonraki kart"
          disabled={!ileriMumkun}
          onClick={onIleri}
          className={DUGME_STIL}
        >
          <span>İleri</span>
          <GezinmeIkonu tur="ileri" className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" />
        </button>
      </div>
    </nav>
  );
}
