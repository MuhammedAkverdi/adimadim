"use client";

import { motion, useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";

export interface StarBurstProps {
  aktif?: boolean;
  className?: string;
}

const YILDIZLAR = [
  { id: 1, x: -72, y: -58, olcek: 1.0, renk: "var(--sari)" },
  { id: 2, x: -24, y: -82, olcek: 0.85, renk: "var(--yesil)" },
  { id: 3, x: 32, y: -78, olcek: 1.1, renk: "var(--sari)" },
  { id: 4, x: 76, y: -46, olcek: 0.9, renk: "var(--mavi)" },
  { id: 5, x: 82, y: 18, olcek: 0.8, renk: "var(--sari)" },
  { id: 6, x: -80, y: 12, olcek: 0.9, renk: "var(--lila)" },
  { id: 7, x: 0, y: -92, olcek: 0.95, renk: "var(--sari)" },
];

function odakSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.mod === "odak";
}

function odakServerSnapshot(): boolean {
  return false;
}

function odakAboneOl(onStoreChange: () => void): () => void {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {};
  }

  const gozlemci = new MutationObserver(() => {
    onStoreChange();
  });

  gozlemci.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-mod"],
  });

  return () => {
    gozlemci.disconnect();
  };
}

export function StarBurst({ aktif = true, className = "" }: StarBurstProps) {
  const azaltilmisHareket = useReducedMotion();
  const odakModu = useSyncExternalStore(
    odakAboneOl,
    odakSnapshot,
    odakServerSnapshot,
  );

  if (!aktif || azaltilmisHareket || odakModu) {
    return null;
  }

  return (
    <div
      data-testid="star-burst"
      aria-hidden="true"
      className={[
        "pointer-events-none relative inline-flex h-0 w-0 items-center justify-center overflow-visible",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {YILDIZLAR.map((yildiz) => (
        <motion.svg
          key={yildiz.id}
          width={28}
          height={28}
          viewBox="0 0 32 32"
          fill="none"
          initial={{ x: 0, y: 0, scale: 0.2, opacity: 1 }}
          animate={{
            x: yildiz.x,
            y: yildiz.y,
            scale: yildiz.olcek,
            opacity: 0,
          }}
          transition={{ duration: 0.75, ease: "easeOut" }}
          className="absolute"
        >
          <path
            d="M16 4L19.6 11.47L27.73 12.67L21.87 18.4L23.2 26.53L16 22.67L8.8 26.53L10.13 18.4L4.27 12.67L12.4 11.47L16 4Z"
            fill={yildiz.renk}
          />
        </motion.svg>
      ))}
    </div>
  );
}
