export const PLAN_STORAGE_KEY = "adimadim.plan";
export const PLAN_KULLANIM_STORAGE_KEY = "adimadim.plan.kullanim";
export const UCRETSIZ_HAFTALIK_LIMIT = 3;

export type PlanTuru = "ucretsiz" | "aile_aylik" | "aile_yillik";

export interface PlanKaydi {
  tur: PlanTuru;
}

export interface PlanKullanim {
  hafta: string;
  sayi: number;
}

export interface PlanOzeti {
  tur: PlanTuru;
  hafta: string;
  kullanilan: number;
  limit: number | null;
  kalan: number | null;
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
      "Haftada 3 ödev oturumu",
      "Matematik ve Türkçe tek kart akışı",
      "3 kademeli Sokratik ipuçları",
      "Odak modu ve cihazda gizlilik",
    ],
  },
  {
    tur: "aile_aylik",
    ad: "Aile",
    fiyatEtiketi: "149 TL / ay",
    aciklama: "Her akşam sakin ödev rutini için sınırsız kullanım.",
    rozet: "Önerilen",
    ozellikler: [
      "Sınırsız haftalık ödev oturumu",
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
      "Sınırsız haftalık ödev oturumu",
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
 * Verilen tarih için ISO 8601 hafta anahtarını üretir (ör. "2026-W49").
 */
export function haftaAnahtari(simdi: Date = new Date()): string {
  const tarih = Number.isNaN(simdi.getTime()) ? new Date() : simdi;
  const utc = new Date(
    Date.UTC(tarih.getFullYear(), tarih.getMonth(), tarih.getDate()),
  );
  const gun = utc.getUTCDay() || 7; // Pazartesi=1 .. Pazar=7
  utc.setUTCDate(utc.getUTCDate() + 4 - gun);
  const isoYil = utc.getUTCFullYear();
  const yilBasi = new Date(Date.UTC(isoYil, 0, 1));
  const haftaNo = Math.ceil(
    ((utc.getTime() - yilBasi.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${isoYil}-W${String(haftaNo).padStart(2, "0")}`;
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
    if (
      e.key === null ||
      e.key === PLAN_STORAGE_KEY ||
      e.key === PLAN_KULLANIM_STORAGE_KEY
    ) {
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
  hafta: "",
  kullanilan: 0,
  limit: UCRETSIZ_HAFTALIK_LIMIT,
  kalan: UCRETSIZ_HAFTALIK_LIMIT,
};

let sonOzetImza = "";
let sonOzetDeger: PlanOzeti = VARSAYILAN_PLAN_OZETI;

export function planOzetiAnlik(): PlanOzeti {
  const guncel = planOzetiOku();
  const imza = `${guncel.tur}|${guncel.hafta}|${guncel.kullanilan}|${guncel.limit ?? "sinirsiz"}`;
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

export function kullanimOku(simdi: Date = new Date()): PlanKullanim {
  const buHafta = haftaAnahtari(simdi);
  const depo = depoAl();
  if (!depo) return { hafta: buHafta, sayi: 0 };

  try {
    const ham = depo.getItem(PLAN_KULLANIM_STORAGE_KEY);
    if (!ham) return { hafta: buHafta, sayi: 0 };
    const veri: unknown = JSON.parse(ham);
    if (
      typeof veri === "object" &&
      veri !== null &&
      "hafta" in veri &&
      "sayi" in veri
    ) {
      const { hafta, sayi } = veri as { hafta: unknown; sayi: unknown };
      if (
        hafta === buHafta &&
        typeof sayi === "number" &&
        Number.isInteger(sayi) &&
        sayi >= 0
      ) {
        return { hafta: buHafta, sayi };
      }
    }
    return { hafta: buHafta, sayi: 0 };
  } catch {
    return { hafta: buHafta, sayi: 0 };
  }
}

export function oturumHakkiVarMi(simdi: Date = new Date()): boolean {
  const { tur } = planOku();
  if (tur === "aile_aylik" || tur === "aile_yillik") {
    return true;
  }
  const kullanim = kullanimOku(simdi);
  return kullanim.sayi < UCRETSIZ_HAFTALIK_LIMIT;
}

export function oturumKullan(simdi: Date = new Date()): PlanKullanim {
  const mevcut = kullanimOku(simdi);
  const yeniKayit: PlanKullanim = {
    hafta: mevcut.hafta,
    sayi: mevcut.sayi + 1,
  };
  const depo = depoAl();
  if (depo) {
    try {
      depo.setItem(PLAN_KULLANIM_STORAGE_KEY, JSON.stringify(yeniKayit));
    } catch {
      // localStorage yazılamıyorsa çökme yok
    }
  }
  planDegistiBildir();
  return yeniKayit;
}

export function planOzetiOku(simdi: Date = new Date()): PlanOzeti {
  const { tur } = planOku();
  const kullanim = kullanimOku(simdi);
  if (tur === "ucretsiz") {
    return {
      tur,
      hafta: kullanim.hafta,
      kullanilan: kullanim.sayi,
      limit: UCRETSIZ_HAFTALIK_LIMIT,
      kalan: Math.max(0, UCRETSIZ_HAFTALIK_LIMIT - kullanim.sayi),
    };
  }
  return {
    tur,
    hafta: kullanim.hafta,
    kullanilan: kullanim.sayi,
    limit: null,
    kalan: null,
  };
}

export function planEtiketi(tur: PlanTuru): string {
  if (tur === "aile_aylik") return "Aile Planı · 149 TL/ay";
  if (tur === "aile_yillik") return "Aile Yıllık · 1.290 TL/yıl";
  return "Ücretsiz Plan";
}
