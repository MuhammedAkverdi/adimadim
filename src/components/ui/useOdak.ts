"use client";

import { useEffect, useSyncExternalStore } from "react";

export const ODAK_STORAGE_KEY = "adimadim.odak";

const dinleyiciler = new Set<() => void>();

function bildirimGonder(): void {
  dinleyiciler.forEach((cb) => cb());
}

function odakSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.mod === "odak";
}

function odakServerSnapshot(): boolean {
  return false;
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

function odakAboneOl(onStoreChange: () => void): () => void {
  dinleyiciler.add(onStoreChange);

  let gozlemci: MutationObserver | null = null;
  if (
    typeof document !== "undefined" &&
    typeof MutationObserver !== "undefined"
  ) {
    gozlemci = new MutationObserver(() => {
      onStoreChange();
    });
    gozlemci.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-mod"],
    });
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== ODAK_STORAGE_KEY) return;
    if (typeof document !== "undefined") {
      if (event.newValue === "true") {
        document.documentElement.dataset.mod = "odak";
      } else {
        delete document.documentElement.dataset.mod;
      }
    }
    onStoreChange();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    dinleyiciler.delete(onStoreChange);
    gozlemci?.disconnect();
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function odakAyarla(aktif: boolean): void {
  if (typeof document !== "undefined") {
    if (aktif) {
      document.documentElement.dataset.mod = "odak";
    } else {
      delete document.documentElement.dataset.mod;
    }
  }
  depoyaYaz(aktif);
  bildirimGonder();
}

export function useOdak(): boolean {
  const aktif = useSyncExternalStore(
    odakAboneOl,
    odakSnapshot,
    odakServerSnapshot,
  );

  useEffect(() => {
    if (
      typeof document !== "undefined" &&
      depodanOku() &&
      document.documentElement.dataset.mod !== "odak"
    ) {
      document.documentElement.dataset.mod = "odak";
      bildirimGonder();
    }
  }, []);

  return aktif;
}
