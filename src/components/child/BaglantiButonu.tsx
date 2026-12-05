import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export interface BaglantiButonuProps {
  href: string;
  varyant?: "ana" | "ikincil";
  ikon?: string;
  prefetch?: boolean;
  children: ReactNode;
}

const VARYANT_STIL = {
  ana: "bg-yesil text-metin-ters shadow-[0_6px_0_var(--yesil-koyu)] active:shadow-[0_2px_0_var(--yesil-koyu)]",
  ikincil:
    "border-[3px] border-cizgi bg-kart text-yesil-koyu shadow-[0_6px_0_var(--cizgi)] active:shadow-[0_2px_0_var(--cizgi)]",
};

/** Buton görünümlü bağlantı (bağlantı içine buton koymamak için). */
export function BaglantiButonu({ href, varyant = "ana", ikon, prefetch, children }: BaglantiButonuProps) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      className={[
        "inline-flex min-h-[76px] items-center justify-center gap-3.5 rounded-[30px] py-3 font-baslik text-[26px] font-extrabold leading-tight transition-transform duration-100 active:translate-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
        ikon ? "pl-4 pr-8" : "px-8",
        VARYANT_STIL[varyant],
      ].join(" ")}
    >
      {ikon ? (
        <span
          className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${varyant === "ana" ? "bg-kart" : "bg-yesil-acik"}`}
        >
          <Image src={ikon} alt="" width={28} height={28} unoptimized aria-hidden="true" />
        </span>
      ) : null}
      <span>{children}</span>
    </Link>
  );
}
