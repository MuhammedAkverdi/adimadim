"use client";

import { useSyncExternalStore } from "react";

function aboneYok(): () => void {
  return () => {};
}

export function sesVarMi(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.speechSynthesis) &&
    typeof window.speechSynthesis.speak === "function" &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

export function seslendir(metin: string): void {
  try {
    if (!sesVarMi()) return;
    if (typeof window.speechSynthesis.cancel === "function") {
      window.speechSynthesis.cancel();
    }
    const soz = new window.SpeechSynthesisUtterance(metin);
    soz.lang = "tr-TR";
    soz.rate = 0.9;
    window.speechSynthesis.speak(soz);
  } catch {
    // Tarayıcı ses sentezi desteklemiyorsa veya hata verirse sessizce geç
  }
}

export function sesiDurdur(): void {
  try {
    if (
      typeof window !== "undefined" &&
      Boolean(window.speechSynthesis) &&
      typeof window.speechSynthesis.cancel === "function"
    ) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Sessizce geç
  }
}

export function useSesliOkumaVar(): boolean {
  return useSyncExternalStore(aboneYok, sesVarMi, () => false);
}
