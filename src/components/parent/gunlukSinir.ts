import {
  AILE_GUNLUK_LIMIT,
  planAboneOl,
  planGunlukLimiti,
  planOku,
  type PlanTuru,
  UCRETSIZ_GUNLUK_LIMIT,
} from "@/lib/plan";

export { AILE_GUNLUK_LIMIT, UCRETSIZ_GUNLUK_LIMIT };

export const GUNLUK_YUKLEME_STORAGE_KEY = "adimadim.gunluk.yukleme";

export interface GunlukYuklemeKaydi {
  tarih: string;
  sayi: number;
}

export interface GunlukSinirOzeti {
  tarih: string;
  tur: PlanTuru;
  kullanilan: number;
  limit: number;
  kalan: number;
  doldu: boolean;
}

export function gunlukYuklemeLimiti(tur: PlanTuru = planOku().tur): number {
  return planGunlukLimiti(tur);
}

export function gunlukSinirMesaji(tur: PlanTuru): string {
  if (tur === "ucretsiz") {
    return `Bugünlük ${UCRETSIZ_GUNLUK_LIMIT} ödev hakkın doldu. Yarın yeniden yükleyebilir ya da Aile planına geçebilirsin.`;
  }
  return `Bugünlük ${AILE_GUNLUK_LIMIT} ödev sınırına ulaştın. Yarın devam edelim.`;
}

function depoAl(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Verilen tarih için yerel saatte YYYY-AA-GG anahtarını üretir.
 */
export function yerelTarihAnahtari(simdi: Date = new Date()): string {
  const tarih = Number.isNaN(simdi.getTime()) ? new Date() : simdi;
  const yil = String(tarih.getFullYear()).padStart(4, "0");
  const ay = String(tarih.getMonth() + 1).padStart(2, "0");
  const gun = String(tarih.getDate()).padStart(2, "0");
  return `${yil}-${ay}-${gun}`;
}

const gunlukDinleyicileri = new Set<() => void>();

function gunlukDegistiBildir(): void {
  gunlukDinleyicileri.forEach((cb) => cb());
}

export function gunlukSinirAboneOl(onStoreChange: () => void): () => void {
  gunlukDinleyicileri.add(onStoreChange);
  const planCikis = planAboneOl(onStoreChange);

  if (typeof window === "undefined") {
    return () => {
      gunlukDinleyicileri.delete(onStoreChange);
      planCikis();
    };
  }

  const storageHandler = (e: StorageEvent) => {
    if (e.key === null || e.key === GUNLUK_YUKLEME_STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", storageHandler);
  return () => {
    gunlukDinleyicileri.delete(onStoreChange);
    planCikis();
    window.removeEventListener("storage", storageHandler);
  };
}

export function gunlukYuklemeOku(
  simdi: Date = new Date(),
): GunlukYuklemeKaydi {
  const bugun = yerelTarihAnahtari(simdi);
  const depo = depoAl();
  if (!depo) return { tarih: bugun, sayi: 0 };

  try {
    const ham = depo.getItem(GUNLUK_YUKLEME_STORAGE_KEY);
    if (!ham) return { tarih: bugun, sayi: 0 };
    const veri: unknown = JSON.parse(ham);
    if (
      typeof veri === "object" &&
      veri !== null &&
      "tarih" in veri &&
      "sayi" in veri
    ) {
      const { tarih, sayi } = veri as { tarih: unknown; sayi: unknown };
      if (
        tarih === bugun &&
        typeof sayi === "number" &&
        Number.isInteger(sayi) &&
        sayi >= 0
      ) {
        return { tarih: bugun, sayi };
      }
    }
    return { tarih: bugun, sayi: 0 };
  } catch {
    return { tarih: bugun, sayi: 0 };
  }
}

export function gunlukYuklemeHakkiVarMi(simdi: Date = new Date()): boolean {
  return gunlukYuklemeOku(simdi).sayi < gunlukYuklemeLimiti();
}

export function gunlukYuklemeArtir(
  simdi: Date = new Date(),
): GunlukYuklemeKaydi {
  const mevcut = gunlukYuklemeOku(simdi);
  const yeniKayit: GunlukYuklemeKaydi = {
    tarih: mevcut.tarih,
    sayi: mevcut.sayi + 1,
  };
  const depo = depoAl();
  if (depo) {
    try {
      depo.setItem(GUNLUK_YUKLEME_STORAGE_KEY, JSON.stringify(yeniKayit));
    } catch {
      // localStorage yazılamıyorsa çökme yok
    }
  }
  gunlukDegistiBildir();
  return yeniKayit;
}

export function gunlukSinirOzetiOku(
  simdi: Date = new Date(),
): GunlukSinirOzeti {
  const { tur } = planOku();
  const limit = planGunlukLimiti(tur);
  const kayit = gunlukYuklemeOku(simdi);
  const kalan = Math.max(0, limit - kayit.sayi);
  return {
    tarih: kayit.tarih,
    tur,
    kullanilan: kayit.sayi,
    limit,
    kalan,
    doldu: kalan === 0,
  };
}

export const VARSAYILAN_GUNLUK_OZET: GunlukSinirOzeti = {
  tarih: "",
  tur: "ucretsiz",
  kullanilan: 0,
  limit: UCRETSIZ_GUNLUK_LIMIT,
  kalan: UCRETSIZ_GUNLUK_LIMIT,
  doldu: false,
};

let sonOzetImza = "";
let sonOzetDeger: GunlukSinirOzeti = VARSAYILAN_GUNLUK_OZET;

export function gunlukSinirOzetiAnlik(): GunlukSinirOzeti {
  const guncel = gunlukSinirOzetiOku();
  const imza = `${guncel.tarih}|${guncel.tur}|${guncel.kullanilan}|${guncel.limit}`;
  if (imza !== sonOzetImza) {
    sonOzetImza = imza;
    sonOzetDeger = guncel;
  }
  return sonOzetDeger;
}
