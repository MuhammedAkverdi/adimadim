import { AKTIF_OTURUM_ANAHTARI, aktifOturum } from "@/lib/session/oturum";
import type { Odev, OturumOlayi } from "@/lib/types";

export interface OturumMeta {
  odevImzasi?: string;
  soruIndeks?: number;
}

export interface DevamDurumu {
  oturumId: string | null;
  soruIndeks: number;
  cozulenler: number[];
}

export function odevImzasiOlustur(odev: Odev, demoModu: boolean): string {
  const soruIdleri = odev.sorular.map((s) => s.id).join(",");
  return `${demoModu ? "demo" : "gercek"}:${odev.ders}:${odev.baslik}:${odev.sorular.length}:${soruIdleri}`;
}

export function oturumMetaOku(): OturumMeta | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const ham = window.localStorage.getItem(AKTIF_OTURUM_ANAHTARI);
    if (!ham) return null;
    const veri: unknown = JSON.parse(ham);
    if (!veri || typeof veri !== "object" || Array.isArray(veri)) return null;
    const kayit = veri as Record<string, unknown>;
    return {
      odevImzasi:
        typeof kayit.odevImzasi === "string" ? kayit.odevImzasi : undefined,
      soruIndeks:
        typeof kayit.soruIndeks === "number" ? kayit.soruIndeks : undefined,
    };
  } catch {
    return null;
  }
}

export function oturumMetaYaz(odevImzasi: string, soruIndeks?: number): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    const ham = window.localStorage.getItem(AKTIF_OTURUM_ANAHTARI);
    if (!ham) return;
    const veri: unknown = JSON.parse(ham);
    if (!veri || typeof veri !== "object" || Array.isArray(veri)) return;
    const guncel: Record<string, unknown> = {
      ...(veri as Record<string, unknown>),
      odevImzasi,
    };
    if (soruIndeks !== undefined) {
      guncel.soruIndeks = soruIndeks;
    }
    window.localStorage.setItem(AKTIF_OTURUM_ANAHTARI, JSON.stringify(guncel));
  } catch {
    // Depo yazılamıyorsa sessizce geç
  }
}

export function devamDurumuOku(odev: Odev, demoModu: boolean): DevamDurumu {
  if (typeof window === "undefined") {
    return { oturumId: null, soruIndeks: 0, cozulenler: [] };
  }
  const aktif = aktifOturum();
  if (!aktif || aktif.ders !== odev.ders) {
    return { oturumId: null, soruIndeks: 0, cozulenler: [] };
  }
  if (aktif.olaylar.some((o) => o.tip === "oturum_bitti")) {
    return { oturumId: null, soruIndeks: 0, cozulenler: [] };
  }

  const imza = odevImzasiOlustur(odev, demoModu);
  const meta = oturumMetaOku();
  const soruIndeksHaritasi = new Map(odev.sorular.map((s, i) => [s.id, i]));

  let eslesti = false;
  if (meta?.odevImzasi !== undefined) {
    eslesti = meta.odevImzasi === imza;
  } else {
    const soruOlaylari = aktif.olaylar.filter(
      (o): o is Extract<OturumOlayi, { soru_id: string }> => "soru_id" in o,
    );
    eslesti =
      soruOlaylari.length > 0 &&
      soruOlaylari.every((o) => soruIndeksHaritasi.has(o.soru_id));
  }

  if (!eslesti) {
    return { oturumId: null, soruIndeks: 0, cozulenler: [] };
  }

  const cozulenKume = new Set<number>();
  for (const olay of aktif.olaylar) {
    if (
      (olay.tip === "cevap_verildi" && olay.dogru) ||
      olay.tip === "kendin_isaretledi"
    ) {
      const idx = soruIndeksHaritasi.get(olay.soru_id);
      if (idx !== undefined) {
        cozulenKume.add(idx);
      }
    }
  }
  const cozulenler = Array.from(cozulenKume).sort((a, b) => a - b);

  if (
    meta?.soruIndeks !== undefined &&
    Number.isInteger(meta.soruIndeks) &&
    meta.soruIndeks >= 0 &&
    meta.soruIndeks < odev.sorular.length
  ) {
    return { oturumId: aktif.id, soruIndeks: meta.soruIndeks, cozulenler };
  }

  let sonKartBasladi: number | null = null;
  let sonSoruIndeks = 0;
  for (const olay of aktif.olaylar) {
    if ("soru_id" in olay) {
      const idx = soruIndeksHaritasi.get(olay.soru_id);
      if (idx !== undefined) {
        sonSoruIndeks = idx;
        if (olay.tip === "kart_basladi") {
          sonKartBasladi = idx;
        }
      }
    }
  }
  return {
    oturumId: aktif.id,
    soruIndeks: sonKartBasladi ?? sonSoruIndeks,
    cozulenler,
  };
}

export function aktifOturumKartBasladiMi(
  odev: Odev,
  oturumId: string | null,
): boolean {
  if (!oturumId) return false;
  const aktif = aktifOturum();
  if (!aktif || aktif.id !== oturumId) return false;
  const soruIdleri = new Set(odev.sorular.map((s) => s.id));
  return aktif.olaylar.some(
    (o) => o.tip === "kart_basladi" && soruIdleri.has(o.soru_id),
  );
}
