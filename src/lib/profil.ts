"use client";

import { useCallback, useSyncExternalStore } from "react";
import { z } from "zod";

export const PROFIL_ANAHTARI = "adimadim.profil";
export const PROFIL_DEGISIM_OLAYI = "adimadim-profil-degisti";

export const AVATAR_SECENEKLERI = [
  "mutlu",
  "dusunen",
  "sefkatli",
  "sevincli",
] as const;

export const SINIF_SECENEKLERI = [1, 2, 3, 4] as const;

export type AvatarId = (typeof AVATAR_SECENEKLERI)[number];
export type SinifDuzeyi = (typeof SINIF_SECENEKLERI)[number];

export const profilSemasi = z.object({
  ad: z.string().trim().max(20),
  sinif: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  avatar: z.enum(AVATAR_SECENEKLERI),
});

export type Profil = z.infer<typeof profilSemasi>;

export const VARSAYILAN_PROFIL: Profil = {
  ad: "",
  sinif: 3,
  avatar: "mutlu",
};

let sonHam: string | null | undefined = undefined;
let sonProfil: Profil = VARSAYILAN_PROFIL;

export function profilDogrula(deger: unknown): Profil {
  const sonuc = profilSemasi.safeParse(deger);
  return sonuc.success ? sonuc.data : VARSAYILAN_PROFIL;
}

export function profilOku(): Profil {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return VARSAYILAN_PROFIL;
    }
    const ham = window.localStorage.getItem(PROFIL_ANAHTARI);
    if (ham === sonHam) {
      return sonProfil;
    }
    sonHam = ham;
    if (ham === null) {
      sonProfil = VARSAYILAN_PROFIL;
      return sonProfil;
    }
    const cozulmus: unknown = JSON.parse(ham);
    sonProfil = profilDogrula(cozulmus);
    return sonProfil;
  } catch {
    sonHam = undefined;
    sonProfil = VARSAYILAN_PROFIL;
    return VARSAYILAN_PROFIL;
  }
}

function profilDegisimOlayiYay(profil: Profil): void {
  if (
    typeof window !== "undefined" &&
    typeof window.dispatchEvent === "function"
  ) {
    try {
      const olay =
        typeof CustomEvent === "function"
          ? new CustomEvent<Profil>(PROFIL_DEGISIM_OLAYI, { detail: profil })
          : new Event(PROFIL_DEGISIM_OLAYI);
      window.dispatchEvent(olay);
    } catch {
      // Yoksay
    }
  }
}

export function profilYaz(deger: unknown): { ok: true; profil: Profil } | { ok: false; profil: Profil } {
  const sonuc = profilSemasi.safeParse(deger);
  if (!sonuc.success) {
    return { ok: false, profil: profilOku() };
  }

  const guvenli = sonuc.data;
  const ham = JSON.stringify(guvenli);
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(PROFIL_ANAHTARI, ham);
    }
  } catch {
    // localStorage kapalıysa yalnız bellekte ve olayda güncellenir
  }

  sonHam = ham;
  sonProfil = guvenli;
  profilDegisimOlayiYay(guvenli);
  return { ok: true, profil: guvenli };
}

export function profilGuncelle(parca: Partial<Profil>): Profil {
  const mevcut = profilOku();
  const sonuc = profilYaz({ ...mevcut, ...parca });
  return sonuc.profil;
}

export function profilAboneOl(dinleyici: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const depodanDinle = (olay: StorageEvent) => {
    if (olay.key === null || olay.key === PROFIL_ANAHTARI) {
      sonHam = undefined;
      dinleyici();
    }
  };

  window.addEventListener(PROFIL_DEGISIM_OLAYI, dinleyici);
  window.addEventListener("storage", depodanDinle);

  return () => {
    window.removeEventListener(PROFIL_DEGISIM_OLAYI, dinleyici);
    window.removeEventListener("storage", depodanDinle);
  };
}

export function cihazVerileriniSil(): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const silinecekler: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const anahtar = window.localStorage.key(i);
        if (anahtar && anahtar.startsWith("adimadim.")) {
          silinecekler.push(anahtar);
        }
      }
      for (const anahtar of silinecekler) {
        window.localStorage.removeItem(anahtar);
      }
    }
  } catch {
    // localStorage kapalıysa çökme yok
  }

  sonHam = undefined;
  sonProfil = VARSAYILAN_PROFIL;

  if (typeof document !== "undefined") {
    delete document.documentElement.dataset.mod;
  }

  profilDegisimOlayiYay(VARSAYILAN_PROFIL);
}

export function useProfil(): [Profil, (parca: Partial<Profil>) => void] {
  const profil = useSyncExternalStore(
    profilAboneOl,
    profilOku,
    () => VARSAYILAN_PROFIL,
  );

  const guncelle = useCallback((parca: Partial<Profil>) => {
    profilGuncelle(parca);
  }, []);

  return [profil, guncelle];
}
