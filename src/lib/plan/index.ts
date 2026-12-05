export const PLAN_STORAGE_KEY = "adimadim.plan";
export const PLAN_KULLANIM_STORAGE_KEY = "adimadim.plan.kullanim";
export const UCRETSIZ_GUNLUK_LIMIT = 1;
export const AILE_GUNLUK_LIMIT = 15;

export type PlanTuru = "ucretsiz" | "aile_aylik" | "aile_yillik";

export interface PlanKaydi {
  tur: PlanTuru;
}

export interface PlanOzeti {
  tur: PlanTuru;
  gunlukLimit: number;
}

export interface PlanBilgisi {
  tur: PlanTuru;
  ad: string;
  fiyatEtiketi: string;
  aciklama: string;
  rozet?: string;
  ozellikler: readonly string[];
}

export const PLAN_BILGILERI: readonly PlanBilgisi[] = [
  {
    tur: "ucretsiz",
    ad: "Ücretsiz",
    fiyatEtiketi: "0 TL",
    aciklama: "AdımAdım'ı evde denemek için temel plan.",
    ozellikler: [
      `Günde ${UCRETSIZ_GUNLUK_LIMIT} ödev`,
      "Matematik ve Türkçe tek kart akışı",
      "3 kademeli Sokratik ipuçları",
      "Odak modu ve cihazda gizlilik",
    ],
  },
  {
    tur: "aile_aylik",
    ad: "Aile",
    fiyatEtiketi: "149 TL / ay",
    aciklama: `Her akşam sakin ödev rutini için günde ${AILE_GUNLUK_LIMIT} ödeve kadar.`,
    rozet: "Önerilen",
    ozellikler: [
      `Günde ${AILE_GUNLUK_LIMIT} ödeve kadar`,
      "Matematik ve Türkçe tek kart akışı",
      "Akşam veli özeti ve çalışma ipuçları",
      "Odak modu ve cihazda gizlilik",
    ],
  },
  {
    tur: "aile_yillik",
    ad: "Aile Yıllık",
    fiyatEtiketi: "1.290 TL / yıl",
    aciklama: "Tüm okul yılı boyunca kesintisiz ve avantajlı plan.",
    rozet: "%28 tasarruf",
    ozellikler: [
      `Günde ${AILE_GUNLUK_LIMIT} ödeve kadar`,
      "Aylık plana göre 498 TL avantaj",
      "Akşam veli özeti ve çalışma ipuçları",
      "Odak modu ve cihazda gizlilik",
    ],
  },
] as const;

const GECERLI_PLAN_TURLERI: ReadonlySet<string> = new Set<PlanTuru>([
  "ucretsiz",
  "aile_aylik",
  "aile_yillik",
]);

function gecerliPlanTuruMu(deger: unknown): deger is PlanTuru {
  return typeof deger === "string" && GECERLI_PLAN_TURLERI.has(deger);
}

export function planGunlukLimiti(tur: PlanTuru): number {
  return tur === "ucretsiz" ? UCRETSIZ_GUNLUK_LIMIT : AILE_GUNLUK_LIMIT;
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

export function planOku(): PlanKaydi {
  const depo = depoAl();
  if (!depo) return { tur: "ucretsiz" };

  try {
    const ham = depo.getItem(PLAN_STORAGE_KEY);
    if (!ham) return { tur: "ucretsiz" };
    const veri: unknown = JSON.parse(ham);
    if (
      typeof veri === "object" &&
      veri !== null &&
      "tur" in veri &&
      gecerliPlanTuruMu((veri as { tur: unknown }).tur)
    ) {
      return { tur: (veri as { tur: PlanTuru }).tur };
    }
    return { tur: "ucretsiz" };
  } catch {
    return { tur: "ucretsiz" };
  }
}

const planDinleyicileri = new Set<() => void>();

function planDegistiBildir(): void {
  planDinleyicileri.forEach((cb) => cb());
}

export function planAboneOl(onStoreChange: () => void): () => void {
  planDinleyicileri.add(onStoreChange);

  if (typeof window === "undefined") {
    return () => {
      planDinleyicileri.delete(onStoreChange);
    };
  }

  const storageHandler = (e: StorageEvent) => {
    if (e.key === null || e.key === PLAN_STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", storageHandler);
  return () => {
    planDinleyicileri.delete(onStoreChange);
    window.removeEventListener("storage", storageHandler);
  };
}

export const VARSAYILAN_PLAN_OZETI: PlanOzeti = {
  tur: "ucretsiz",
  gunlukLimit: UCRETSIZ_GUNLUK_LIMIT,
};

let sonOzetImza = "";
let sonOzetDeger: PlanOzeti = VARSAYILAN_PLAN_OZETI;

export function planOzetiAnlik(): PlanOzeti {
  const guncel = planOzetiOku();
  const imza = `${guncel.tur}|${guncel.gunlukLimit}`;
  if (imza !== sonOzetImza) {
    sonOzetImza = imza;
    sonOzetDeger = guncel;
  }
  return sonOzetDeger;
}

export function planYaz(tur: PlanTuru): PlanKaydi {
  const guvenliTur: PlanTuru = gecerliPlanTuruMu(tur) ? tur : "ucretsiz";
  const kayit: PlanKaydi = { tur: guvenliTur };
  const depo = depoAl();
  if (!depo) return kayit;

  try {
    depo.setItem(PLAN_STORAGE_KEY, JSON.stringify(kayit));
  } catch {
    // localStorage yazılamıyorsa çökme yok
  }
  planDegistiBildir();
  return kayit;
}

export function planOzetiOku(): PlanOzeti {
  const { tur } = planOku();
  return {
    tur,
    gunlukLimit: planGunlukLimiti(tur),
  };
}

export function planEtiketi(tur: PlanTuru): string {
  if (tur === "aile_aylik") return "Aile Planı · 149 TL/ay";
  if (tur === "aile_yillik") return "Aile Yıllık · 1.290 TL/yıl";
  return "Ücretsiz Plan";
}
