"use client";

import { useSyncExternalStore } from "react";
import { erimeDurumu } from "./dondurma";

export interface TimerProps {
  kalanSn: number;
  toplamSn: number;
  className?: string;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const DAMLALAR = [
  {
    id: "sol-ust",
    d: "M9.5 21.5C9.5 21.5 7.7 24 7.7 25.2C7.7 26.2 8.5 27 9.5 27C10.5 27 11.3 26.2 11.3 25.2C11.3 24 9.5 21.5 9.5 21.5Z",
  },
  {
    id: "sag-ust",
    d: "M24.5 22.5C24.5 22.5 22.9 24.8 22.9 25.9C22.9 26.8 23.6 27.5 24.5 27.5C25.4 27.5 26.1 26.8 26.1 25.9C26.1 24.8 24.5 22.5 24.5 22.5Z",
  },
  {
    id: "sol-alt",
    d: "M12.2 28.5C12.2 28.5 10.8 30.5 10.8 31.4C10.8 32.2 11.4 32.8 12.2 32.8C13 32.8 13.6 32.2 13.6 31.4C13.6 30.5 12.2 28.5 12.2 28.5Z",
  },
] as const;

function sureyiBicimle(saniye: number): string {
  const guvenli = Math.max(0, Math.floor(saniye));
  const dakika = Math.floor(guvenli / 60);
  const kalan = guvenli % 60;
  return `${dakika}:${String(kalan).padStart(2, "0")}`;
}

function odakSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.mod === "odak";
}

function odakServerSnapshot(): boolean {
  return false;
}

function odakAboneOl(onStoreChange: () => void): () => void {
  if (
    typeof document === "undefined" ||
    typeof MutationObserver === "undefined"
  ) {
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

function reducedMotionSnapshot(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  return Boolean(window.matchMedia(REDUCED_MOTION_QUERY).matches);
}

function reducedMotionServerSnapshot(): boolean {
  return false;
}

function reducedMotionAboneOl(onStoreChange: () => void): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }

  const mql = window.matchMedia(REDUCED_MOTION_QUERY);
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", onStoreChange);
    return () => mql.removeEventListener("change", onStoreChange);
  }
  if (typeof mql.addListener === "function") {
    mql.addListener(onStoreChange);
    return () => mql.removeListener(onStoreChange);
  }
  return () => {};
}

export function Timer({ kalanSn, toplamSn, className = "" }: TimerProps) {
  const odakModu = useSyncExternalStore(
    odakAboneOl,
    odakSnapshot,
    odakServerSnapshot,
  );
  const azaltilmisHareket = useSyncExternalStore(
    reducedMotionAboneOl,
    reducedMotionSnapshot,
    reducedMotionServerSnapshot,
  );

  const gecersiz =
    !Number.isFinite(kalanSn) ||
    !Number.isFinite(toplamSn) ||
    toplamSn <= 0 ||
    kalanSn <= 0;

  const guvenliKalan = gecersiz ? 0 : kalanSn;
  const oran = gecersiz ? 0 : Math.max(0, Math.min(1, guvenliKalan / toplamSn));
  const yuzde = Math.round(oran * 100);
  const bicimliSure = sureyiBicimle(guvenliKalan);

  const animasyonsuz = azaltilmisHareket || odakModu;
  const durum = erimeDurumu(oran, { sabit: animasyonsuz });

  return (
    <div
      role="timer"
      aria-label={`Kalan süre ${bicimliSure}`}
      className={[
        "inline-flex shrink-0 items-center gap-1.5 rounded-[16px] border-2 border-cizgi bg-kart px-2.5 py-1 sm:gap-3.5 sm:rounded-[28px] sm:px-4 sm:py-2 [@media(max-height:800px)]:sm:py-1.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <svg
        data-testid="dondurma-svg"
        data-asama={durum.asama}
        data-seviye={String(durum.seviye)}
        data-animasyonsuz={animasyonsuz ? "true" : "false"}
        width={28}
        height={38}
        viewBox="0 0 34 46"
        fill="none"
        aria-hidden="true"
        focusable="false"
        className="hidden h-[38px] w-7 shrink-0 sm:block [@media(max-height:800px)]:sm:h-[30px] [@media(max-height:800px)]:sm:w-[22px]"
      >
        <path d="M8 20L17 44L26 20H8Z" fill="#F4B266" />
        <path
          d="M11 25H23M13 31H21"
          stroke="#D98E3A"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {durum.birikinti && (
          <g data-testid="dondurma-birikinti">
            <ellipse
              cx="17"
              cy="20.5"
              rx={durum.oran === 0 ? 9.5 : 9}
              ry={durum.oran === 0 ? 2.2 : 2.8}
              fill="#FF9EB5"
            />
            <ellipse
              cx="14.5"
              cy="20"
              rx="2.6"
              ry="0.9"
              fill="#FFFFFF"
              fillOpacity="0.6"
            />
          </g>
        )}

        {durum.oran > 0 && (
          <g
            data-testid="dondurma-top"
            style={{
              transform: `scale(${durum.olcekX}, ${durum.olcekY})`,
              transformOrigin: "17px 21px",
              ...(animasyonsuz ? {} : { transition: "transform 1s linear" }),
            }}
          >
            <path
              d="M17 25C23.0751 25 28 20.0751 28 14C28 7.92487 23.0751 3 17 3C10.9249 3 6 7.92487 6 14C6 20.0751 10.9249 25 17 25Z"
              fill="#FF9EB5"
            />
            <path
              d="M6 15H28V18C26.3333 22 24.6667 22 23 18C21.3333 22.6667 19.5 22.6667 17.5 18C15.8333 21.3333 14.1667 21.3333 12.5 18C10.8333 22 8.66667 22 6 18V15Z"
              fill="#FF9EB5"
            />
            <path
              d="M13 12.6C14.4359 12.6 15.6 11.4358 15.6 10C15.6 8.56396 14.4359 7.4 13 7.4C11.5641 7.4 10.4 8.56396 10.4 10C10.4 11.4358 11.5641 12.6 13 12.6Z"
              fill="#FFFFFF"
              fillOpacity="0.75"
            />
          </g>
        )}

        {DAMLALAR.slice(0, durum.damlaSayisi).map((damla) => (
          <path
            key={damla.id}
            data-testid="dondurma-damla"
            d={damla.d}
            fill="#FF9EB5"
          />
        ))}
      </svg>

      <div className="flex flex-col gap-1 sm:gap-1.5">
        <span className="hidden font-arayuz text-[13px] font-bold leading-none text-metin-ikincil sm:block">
          Kalan süre
        </span>
        <div
          className="h-1.5 w-11 overflow-hidden rounded-full bg-mercan-acik sm:h-3 sm:w-[150px]"
          aria-hidden="true"
        >
          <div
            data-testid="timer-bar"
            className={[
              "h-full rounded-full bg-mercan",
              animasyonsuz ? "" : "transition-[width] duration-300 ease-linear",
            ]
              .filter(Boolean)
              .join(" ")}
            style={{ width: `${yuzde}%` }}
          />
        </div>
      </div>

      <span className="font-baslik text-[15px] font-extrabold leading-none text-metin-ana tabular-nums sm:text-[26px] [@media(max-height:800px)]:sm:text-[22px]">
        {bicimliSure}
      </span>
    </div>
  );
}
