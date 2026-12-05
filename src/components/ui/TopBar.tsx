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
        "relative z-10 mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-2 px-3 sm:flex-nowrap sm:gap-4 sm:px-6",
        kompakt
          ? "py-1.5 sm:py-2"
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
          width={64}
          height={50}
          unoptimized
          className="h-[38px] w-[48px] shrink-0 object-contain sm:h-[50px] sm:w-[64px]"
        />
        <span className="font-baslik text-[28px] font-extrabold leading-none text-yesil-koyu sm:text-[40px]">
          AdımAdım
        </span>
      </Link>
      {children ? (
        <div className="ml-auto flex max-w-full shrink-0 flex-wrap items-center justify-end gap-1.5 sm:max-w-none sm:flex-nowrap sm:gap-3">
          {children}
        </div>
      ) : null}
    </header>
  );
}
