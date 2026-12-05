import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ children, className = "", ...rest }: CardProps) {
  return (
    <div
      className={[
        "bg-kart rounded-[44px] border-[3px] border-cizgi shadow-[0_10px_0_var(--cizgi)] px-7 py-8 sm:px-14 sm:py-10",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </div>
  );
}
