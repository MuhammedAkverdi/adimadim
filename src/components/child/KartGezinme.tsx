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
  "inline-flex h-[48px] min-h-[48px] sm:h-[52px] sm:min-h-[52px] shrink-0 items-center justify-center gap-1 sm:gap-2 rounded-[22px] border-2 border-cizgi bg-kart px-3 sm:px-5 font-baslik text-[16px] sm:text-[19px] font-extrabold leading-none text-yesil-koyu whitespace-nowrap select-none cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:opacity-45 disabled:cursor-not-allowed";

const IKON_STIL = "h-[22px] w-[22px] shrink-0";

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
          ? "grid w-full min-w-0 grid-cols-[auto_1fr] items-center gap-x-1.5 gap-y-1.5 sm:gap-x-2 lg:flex lg:flex-nowrap lg:items-center lg:justify-between lg:gap-2.5"
          : "flex w-full min-w-0 items-center justify-between gap-1.5 sm:gap-2",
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
        <GezinmeIkonu tur="ana-sayfa" className={IKON_STIL} />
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
          "flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5",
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
          <GezinmeIkonu tur="geri" className={IKON_STIL} />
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
          <GezinmeIkonu tur="ileri" className={IKON_STIL} />
        </button>
      </div>
    </nav>
  );
}
