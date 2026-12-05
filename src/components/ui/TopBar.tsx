import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export interface TopBarProps {
  children?: ReactNode;
  className?: string;
  kompakt?: boolean;
}

export function TopBar({
  children,
  className = "",
  kompakt = false,
}: TopBarProps) {
  return (
    <header
      data-kompakt={kompakt ? "true" : "false"}
      className={[
        "mx-auto flex w-full max-w-[1360px] flex-nowrap items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6",
        kompakt
          ? "h-[52px] py-1.5 sm:h-[60px] sm:py-2"
          : "py-2 sm:py-4 [@media(max-height:800px)]:py-2",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Link
        href="/"
        prefetch={false}
        aria-label="AdımAdım ana sayfa"
        className="inline-flex min-w-0 shrink-0 items-center gap-1.5 rounded-[16px] no-underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 sm:gap-2.5"
      >
        <Image
          src="/maskot/kaplumbaga-mutlu.svg"
          alt="AdımAdım logosu"
          width={54}
          height={42}
          unoptimized
          className={
            kompakt
              ? "h-7 w-9 shrink-0 object-contain sm:h-9 sm:w-[46px]"
              : "h-7 w-9 shrink-0 object-contain sm:h-[42px] sm:w-[54px] [@media(max-height:800px)]:h-8 [@media(max-height:800px)]:w-10"
          }
        />
        <span
          className={
            kompakt
              ? "font-baslik text-[18px] font-extrabold leading-none text-yesil-koyu sm:text-[26px]"
              : "font-baslik text-[18px] font-extrabold leading-none text-yesil-koyu sm:text-[34px] [@media(max-height:800px)]:sm:text-[28px]"
          }
        >
          AdımAdım
        </span>
      </Link>
      {children ? (
        <div className="flex shrink-0 flex-nowrap items-center gap-1.5 sm:gap-3">
          {children}
        </div>
      ) : null}
    </header>
  );
}
