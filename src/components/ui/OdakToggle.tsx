"use client";

import { ODAK_STORAGE_KEY, odakAyarla, useOdak } from "./useOdak";

export { ODAK_STORAGE_KEY };

export interface OdakToggleProps {
  className?: string;
  onChange?: (aktif: boolean) => void;
}

export function OdakToggle({ className = "", onChange }: OdakToggleProps) {
  const aktif = useOdak();

  function handleClick() {
    const sonraki = !aktif;
    odakAyarla(sonraki);
    onChange?.(sonraki);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={aktif}
      onClick={handleClick}
      className={[
        "inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[14px] border-2 px-2.5 py-1.5 font-arayuz text-[13px] font-extrabold leading-none text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lila/50 sm:gap-2.5 sm:rounded-[20px] sm:px-[18px] sm:py-2 sm:text-[18px]",
        aktif
          ? "min-h-[40px] border-lila bg-lila-acik sm:min-h-[56px] [@media(max-height:800px)]:sm:min-h-[46px]"
          : "min-h-[36px] border-transparent bg-lila-acik transition-colors duration-150 sm:min-h-[48px] [@media(max-height:800px)]:sm:min-h-[42px]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        aria-hidden="true"
        className={[
          "inline-block h-2.5 w-2.5 shrink-0 rounded-full sm:h-3.5 sm:w-3.5",
          aktif ? "bg-lila" : "bg-cizgi transition-colors duration-150",
        ].join(" ")}
      />
      <span>Odak modu</span>
    </button>
  );
}
