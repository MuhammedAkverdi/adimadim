"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  sesAdi,
  sesTercihiAboneOl,
  sesTercihiOku,
  sesTercihiYaz,
  VARSAYILAN_SES_TERCIHI,
  type SesTercihi,
} from "./ayar";
import {
  durdur,
  okunanMetin,
  onYukle,
  sesDurumunaAboneOl,
  sesHazirMi,
  sesliOku,
} from "./istemci";

function bosAbone(): () => void {
  return () => {};
}

function guvenliDurumAboneOl(dinleyici: () => void): () => void {
  if (typeof sesDurumunaAboneOl !== "function") return () => {};
  return sesDurumunaAboneOl(dinleyici);
}

function guvenliOkunanMetin(): string | null {
  if (typeof okunanMetin !== "function") return null;
  return okunanMetin();
}

function guvenliSesHazirMi(): boolean {
  if (typeof sesHazirMi !== "function") return false;
  return sesHazirMi();
}

export function useSesTercihi(): [SesTercihi, (tercih: SesTercihi) => void] {
  const tercih = useSyncExternalStore(
    sesTercihiAboneOl,
    sesTercihiOku,
    () => VARSAYILAN_SES_TERCIHI,
  );

  const degistir = useCallback((yeni: SesTercihi) => {
    sesTercihiYaz(yeni);
  }, []);

  return [tercih, degistir];
}

export function useSesHazir(): boolean {
  return useSyncExternalStore(bosAbone, guvenliSesHazirMi, () => false);
}

export function useOkunanMetin(): string | null {
  return useSyncExternalStore(
    guvenliDurumAboneOl,
    guvenliOkunanMetin,
    () => null,
  );
}

export function tercihliSesliOku(metin: string): Promise<void> {
  return sesliOku(metin, { ses: sesAdi(sesTercihiOku()) });
}

export function tercihliOnYukle(metin: string): Promise<void> {
  if (typeof onYukle !== "function") return Promise.resolve();
  return onYukle(metin, { ses: sesAdi(sesTercihiOku()) });
}

export function sesliOkuVeyaDurdur(metin: string): void {
  const temiz = metin.trim();
  if (!temiz) return;
  if (guvenliOkunanMetin() === temiz) {
    durdur();
    return;
  }
  void tercihliSesliOku(temiz);
}
