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
        "inline-flex cursor-pointer items-center gap-2.5 rounded-[20px] border-2 px-[18px] py-2 font-arayuz text-[18px] font-extrabold leading-none text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lila/50",
        aktif
          ? "min-h-[56px] border-lila bg-lila-acik"
          : "min-h-[48px] border-transparent bg-lila-acik transition-colors duration-150",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        aria-hidden="true"
        className={[
          "inline-block h-3.5 w-3.5 rounded-full",
          aktif ? "bg-lila" : "bg-cizgi transition-colors duration-150",
        ].join(" ")}
      />
      <span>Odak modu</span>
    </button>
  );
}
