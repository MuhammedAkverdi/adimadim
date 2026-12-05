import Image from "next/image";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVaryant = "ana" | "ikincil" | "ipucu";

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  varyant?: ButtonVaryant;
  ikon?: string;
  ikonAlt?: string;
  children: ReactNode;
}

const VARYANT_STIL: Record<ButtonVaryant, string> = {
  ana: "bg-yesil text-metin-ters shadow-[0_6px_0_var(--yesil-koyu)] active:enabled:translate-y-1 active:enabled:shadow-[0_2px_0_var(--yesil-koyu)]",
  ikincil:
    "bg-kart text-yesil-koyu border-[3px] border-cizgi shadow-[0_6px_0_var(--cizgi)] active:enabled:translate-y-1 active:enabled:shadow-[0_2px_0_var(--cizgi)]",
  ipucu:
    "bg-sari text-metin-ana shadow-[0_6px_0_#E0A82E] active:enabled:translate-y-1 active:enabled:shadow-[0_2px_0_#E0A82E]",
};

const ROZET_STIL: Record<ButtonVaryant, string> = {
  ana: "bg-kart",
  ikincil: "bg-yesil-acik",
  ipucu: "bg-kart",
};

export function Button({
  varyant = "ana",
  ikon,
  ikonAlt = "",
  children,
  disabled = false,
  type = "button",
  className = "",
  ...rest
}: ButtonProps) {
  const padding = ikon ? "pl-4 pr-8" : "px-8";

  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        "inline-flex items-center justify-center gap-3.5 min-h-[76px] rounded-[30px] font-baslik font-extrabold text-[26px] leading-none select-none cursor-pointer transition-transform duration-100 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:opacity-50 disabled:cursor-not-allowed",
        padding,
        VARYANT_STIL[varyant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {ikon ? (
        <span
          className={[
            "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
            ROZET_STIL[varyant],
          ].join(" ")}
        >
          <Image
            src={ikon}
            alt={ikonAlt}
            width={28}
            height={28}
            unoptimized
            aria-hidden={ikonAlt === "" ? true : undefined}
            className="h-7 w-7 object-contain"
          />
        </span>
      ) : null}
      <span>{children}</span>
    </button>
  );
}
