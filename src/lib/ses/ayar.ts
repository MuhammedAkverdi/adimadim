import type { IzinliSes } from "@/lib/ai/ses";

export type SesTercihi = "kadin" | "erkek";

export const SES_TERCIHI_ANAHTARI = "adimadim.ses";
export const SES_DEGISIM_OLAYI = "adimadim-ses-degisti";
export const VARSAYILAN_SES_TERCIHI: SesTercihi = "kadin";
export const SES_ORNEK_METIN =
  "Merhaba! Ben Adım. Birlikte adım adım çalışalım.";

export function sesTercihiDogrula(deger: unknown): SesTercihi {
  return deger === "erkek" ? "erkek" : "kadin";
}

export function sesTercihiOku(): SesTercihi {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return VARSAYILAN_SES_TERCIHI;
    }
    return sesTercihiDogrula(window.localStorage.getItem(SES_TERCIHI_ANAHTARI));
  } catch {
    return VARSAYILAN_SES_TERCIHI;
  }
}

export function sesTercihiYaz(tercih: SesTercihi): SesTercihi {
  const guvenli = sesTercihiDogrula(tercih);
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(SES_TERCIHI_ANAHTARI, guvenli);
    }
  } catch {
    // localStorage kapalıysa yalnız olay yayılır
  }

  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    try {
      const olay =
        typeof CustomEvent === "function"
          ? new CustomEvent<SesTercihi>(SES_DEGISIM_OLAYI, { detail: guvenli })
          : new Event(SES_DEGISIM_OLAYI);
      window.dispatchEvent(olay);
    } catch {
      // Yoksay
    }
  }

  return guvenli;
}

export function sesAdi(tercih: SesTercihi): IzinliSes {
  return tercih === "erkek" ? "Puck" : "Aoede";
}

export function sesTercihiAboneOl(dinleyici: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const depodanDinle = (olay: StorageEvent) => {
    if (olay.key === null || olay.key === SES_TERCIHI_ANAHTARI) {
      dinleyici();
    }
  };

  window.addEventListener(SES_DEGISIM_OLAYI, dinleyici);
  window.addEventListener("storage", depodanDinle);

  return () => {
    window.removeEventListener(SES_DEGISIM_OLAYI, dinleyici);
    window.removeEventListener("storage", depodanDinle);
  };
}
