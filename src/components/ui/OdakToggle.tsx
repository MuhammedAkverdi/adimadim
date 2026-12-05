"use client";

import { useEffect, useSyncExternalStore } from "react";

export const ODAK_STORAGE_KEY = "adimadim.odak";

export interface OdakToggleProps {
  className?: string;
  onChange?: (aktif: boolean) => void;
}

const dinleyiciler = new Set<() => void>();

function bildirimGonder() {
  dinleyiciler.forEach((cb) => cb());
}

function odakSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.mod === "odak";
}

function odakServerSnapshot(): boolean {
  return false;
}

function odakAboneOl(onStoreChange: () => void): () => void {
  dinleyiciler.add(onStoreChange);

  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {
      dinleyiciler.delete(onStoreChange);
    };
  }

  const gozlemci = new MutationObserver(() => {
    onStoreChange();
  });

  gozlemci.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-mod"],
  });

  return () => {
    dinleyiciler.delete(onStoreChange);
    gozlemci.disconnect();
  };
}

function depodanOku(): boolean {
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    return window.localStorage.getItem(ODAK_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function depoyaYaz(aktif: boolean): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(ODAK_STORAGE_KEY, String(aktif));
  } catch {
    // localStorage kapalı veya hata verirse yalnız bellekte/DOM'da çalışır
  }
}

export function OdakToggle({ className = "", onChange }: OdakToggleProps) {
  const aktif = useSyncExternalStore(
    odakAboneOl,
    odakSnapshot,
    odakServerSnapshot,
  );

  useEffect(() => {
    if (depodanOku() && document.documentElement.dataset.mod !== "odak") {
      document.documentElement.dataset.mod = "odak";
      bildirimGonder();
    }
  }, []);

  function handleClick() {
    const sonraki = !aktif;
    if (sonraki) {
      document.documentElement.dataset.mod = "odak";
    } else {
      delete document.documentElement.dataset.mod;
    }
    depoyaYaz(sonraki);
    bildirimGonder();
    onChange?.(sonraki);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={aktif}
      onClick={handleClick}
      className={[
        "inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-[20px] border-2 px-[18px] py-2 font-arayuz text-[18px] font-extrabold leading-none text-metin-ana transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lila/50",
        aktif ? "border-lila bg-lila-acik" : "border-transparent bg-lila-acik",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        aria-hidden="true"
        className={[
          "inline-block h-3.5 w-3.5 rounded-full transition-colors duration-150",
          aktif ? "bg-lila" : "bg-cizgi",
        ].join(" ")}
      />
      <span>Odak modu</span>
    </button>
  );
}
