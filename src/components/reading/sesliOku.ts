"use client";

import { durdur, sesHazirMi } from "@/lib/ses/istemci";
import {
  sesliOkuVeyaDurdur,
  tercihliOnYukle,
  useOkunanMetin,
  useSesHazir,
} from "@/lib/ses/useSes";

export function sesVarMi(): boolean {
  return sesHazirMi();
}

export function seslendir(metin: string): void {
  sesliOkuVeyaDurdur(metin);
}

export function sesiDurdur(): void {
  durdur();
}

export function onYukleMetin(metin: string): Promise<void> {
  return tercihliOnYukle(metin);
}

export function useSesliOkumaVar(): boolean {
  return useSesHazir();
}

export { useOkunanMetin };
