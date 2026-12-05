import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export interface TopBarProps {
  children?: ReactNode;
  className?: string;
}

export function TopBar({ children, className = "" }: TopBarProps) {
  return (
    <header
      className={[
        "mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Link
        href="/"
        prefetch={false}
        aria-label="AdımAdım ana sayfa"
        className="inline-flex items-center gap-3 rounded-[16px] no-underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
      >
        <Image
          src="/maskot/kaplumbaga-mutlu.svg"
          alt="AdımAdım logosu"
          width={54}
          height={42}
          unoptimized
          className="h-[42px] w-[54px] shrink-0 object-contain"
        />
        <span className="font-baslik text-[34px] font-extrabold leading-none text-yesil-koyu">
          AdımAdım
        </span>
      </Link>
      {children ? (
        <div className="flex flex-wrap items-center gap-4">{children}</div>
      ) : null}
    </header>
  );
}
