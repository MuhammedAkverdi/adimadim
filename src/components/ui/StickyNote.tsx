import Image from "next/image";
import type { ReactNode } from "react";

export interface StickyNoteProps {
  children: ReactNode;
  className?: string;
}

export function StickyNote({ children, className = "" }: StickyNoteProps) {
  return (
    <div
      className={[
        "flex items-center gap-3 rounded-[18px] border-2 border-sari bg-sari-acik px-5 py-3.5 font-arayuz text-[18px] font-bold text-metin-ana",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Image
        src="/ikon/kalem.svg"
        alt=""
        width={24}
        height={24}
        unoptimized
        aria-hidden="true"
        className="h-6 w-6 shrink-0 object-contain"
      />
      <div>{children}</div>
    </div>
  );
}
