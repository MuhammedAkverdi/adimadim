import type { ReactNode } from "react";

export interface SpeechBubbleProps {
  seviye: number;
  children: ReactNode;
  className?: string;
}

export function SpeechBubble({
  seviye,
  children,
  className = "",
}: SpeechBubbleProps) {
  const guvenliSeviye = Math.min(
    Math.max(Math.round(Number.isFinite(seviye) ? seviye : 1), 1),
    3,
  );

  return (
    <div
      className={[
        "rounded-[40px] border-4 border-sari bg-kart p-7 sm:p-10",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mb-5 flex items-center gap-3.5">
        <span className="inline-flex items-center rounded-[20px] bg-sari px-4 py-1.5 font-arayuz text-[16px] font-extrabold leading-none text-metin-ana">
          {`İpucu ${guvenliSeviye} / 3`}
        </span>
        <div
          className="inline-flex items-center gap-2"
          aria-hidden="true"
        >
          {[1, 2, 3].map((nokta) => (
            <span
              key={nokta}
              data-testid="hint-dot"
              data-filled={nokta <= guvenliSeviye ? "true" : "false"}
              className={[
                "h-3 w-3 rounded-full",
                nokta <= guvenliSeviye ? "bg-sari" : "bg-cizgi",
              ].join(" ")}
            />
          ))}
        </div>
      </div>
      <div className="text-metin-ana">{children}</div>
    </div>
  );
}
