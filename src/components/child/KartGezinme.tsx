"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { GezinmeIkonu } from "@/components/ui";

export interface KartGezinmeProps {
  geriMumkun: boolean;
  ileriMumkun: boolean;
  onGeri: () => void;
  onIleri: () => void;
  orta?: ReactNode;
  className?: string;
}

const DUGME_STIL =
  "inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center gap-1 sm:gap-1.5 rounded-[14px] sm:rounded-[16px] border-2 border-cizgi bg-kart px-2.5 sm:px-3.5 font-baslik text-[13px] sm:text-[15px] font-extrabold leading-none text-yesil-koyu whitespace-nowrap select-none cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:opacity-45 disabled:cursor-not-allowed sm:min-h-[40px] sm:min-w-[40px]";

export function KartGezinme({
  geriMumkun,
  ileriMumkun,
  onGeri,
  onIleri,
  orta,
  className = "",
}: KartGezinmeProps) {
  return (
    <nav
      aria-label="Kart gezinme"
      className={[
        orta
          ? "grid w-full min-w-0 grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1.5 lg:flex lg:flex-nowrap lg:items-center lg:justify-between lg:gap-2.5"
          : "flex w-full min-w-0 items-center justify-between gap-2",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Link
        href="/cocuk"
        aria-label="Ana sayfaya dön"
        className={[DUGME_STIL, orta ? "order-1 justify-self-start" : ""]
          .filter(Boolean)
          .join(" ")}
      >
        <GezinmeIkonu tur="ana-sayfa" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
        <span>Ana sayfa</span>
      </Link>

      {orta ? (
        <div
          data-testid="ust-adim-alani"
          className="order-3 col-span-2 flex w-full min-w-0 justify-center lg:order-2 lg:w-auto lg:flex-1"
        >
          {orta}
        </div>
      ) : null}

      <div
        className={[
          "flex min-w-0 shrink-0 items-center gap-1.5",
          orta ? "order-2 justify-self-end lg:order-3" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <button
          type="button"
          aria-label="Önceki kart"
          disabled={!geriMumkun}
          onClick={onGeri}
          className={DUGME_STIL}
        >
          <GezinmeIkonu tur="geri" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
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
          <GezinmeIkonu tur="ileri" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
        </button>
      </div>
    </nav>
  );
}
