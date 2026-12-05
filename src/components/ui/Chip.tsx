import type { ReactNode } from "react";

export type ChipRenk = "yesil" | "lila" | "mavi" | "sari";

export interface ChipProps {
  renk?: ChipRenk;
  children: ReactNode;
  className?: string;
}

const RENK_STIL: Record<ChipRenk, string> = {
  yesil: "bg-yesil-acik text-yesil-koyu",
  lila: "bg-lila-acik text-metin-ana",
  mavi: "bg-mavi-acik text-metin-ana",
  sari: "bg-sari-acik text-metin-ana",
};

export function Chip({ renk = "mavi", children, className = "" }: ChipProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-2 rounded-[20px] px-[18px] py-2 font-arayuz text-[18px] font-extrabold leading-none",
        RENK_STIL[renk],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
