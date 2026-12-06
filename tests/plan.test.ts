import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AILE_GUNLUK_LIMIT,
  PLAN_BILGILERI,
  PLAN_KULLANIM_STORAGE_KEY,
  PLAN_STORAGE_KEY,
  planEtiketi,
  planGunlukLimiti,
  planOku,
  planOzetiOku,
  planYaz,
  UCRETSIZ_GUNLUK_LIMIT,
} from "@/lib/plan";

function dosyalariTopla(dizin: string): string[] {
  const sonuc: string[] = [];
  for (const girdi of readdirSync(dizin, { withFileTypes: true })) {
    const tamYol = join(dizin, girdi.name);
    if (girdi.isDirectory()) {
      sonuc.push(...dosyalariTopla(tamYol));
    } else if (girdi.isFile()) {
      sonuc.push(tamYol);
    }
  }
  return sonuc;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("planOku / planYaz / planGunlukLimiti", () => {
  it("varsayılan plan ücretsizdir ve günlük limit 1'dir; aile planlarında 15'tir", () => {
    expect(planOku()).toEqual({ tur: "ucretsiz" });
    expect(planGunlukLimiti("ucretsiz")).toBe(UCRETSIZ_GUNLUK_LIMIT);
    expect(UCRETSIZ_GUNLUK_LIMIT).toBe(1);
    expect(planOzetiOku()).toEqual({ tur: "ucretsiz", gunlukLimit: 1 });

    for (const tur of ["aile_aylik", "aile_yillik"] as const) {
      planYaz(tur);
      expect(planOku()).toEqual({ tur });
      expect(planGunlukLimiti(tur)).toBe(AILE_GUNLUK_LIMIT);
      expect(AILE_GUNLUK_LIMIT).toBe(15);
      expect(planOzetiOku()).toEqual({ tur, gunlukLimit: 15 });
    }
  });

  it("plan metinleri yeni günlük sınır ifadelerini içerir; '3 ödev', '50', 'Haftada 3' veya 'Sınırsız' geçmez (negatif)", () => {
    const ucretsiz = PLAN_BILGILERI.find((p) => p.tur === "ucretsiz")!;
    const aileAylik = PLAN_BILGILERI.find((p) => p.tur === "aile_aylik")!;
    const aileYillik = PLAN_BILGILERI.find((p) => p.tur === "aile_yillik")!;

    expect(ucretsiz.ozellikler).toContain("Günde 1 ödev");
    expect(aileAylik.ozellikler).toContain("Günde 15 ödeve kadar");
    expect(aileYillik.ozellikler).toContain("Günde 15 ödeve kadar");

    const tumMetin = JSON.stringify(PLAN_BILGILERI);
    expect(tumMetin).not.toMatch(/3 ödev/i);
    expect(tumMetin).not.toMatch(/\b50\b/);
    expect(tumMetin).not.toMatch(/Haftada 3/i);
    expect(tumMetin).not.toMatch(/Sınırsız/i);
  });

  it("negatif: bozuk localStorage JSON (adimadim.plan ve eski adimadim.plan.kullanim) varsa ücretsiz döner, çökmez", () => {
    window.localStorage.setItem(PLAN_STORAGE_KEY, "{bozuk-json");
    window.localStorage.setItem(PLAN_KULLANIM_STORAGE_KEY, "degil-json");

    expect(() => planOku()).not.toThrow();
    expect(planOku()).toEqual({ tur: "ucretsiz" });
    expect(() => planOzetiOku()).not.toThrow();
    expect(planOzetiOku()).toEqual({ tur: "ucretsiz", gunlukLimit: 1 });
  });

  it("negatif: geçersiz plan türünde varsayılan ücretsiz plana döner", () => {
    window.localStorage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({ tur: "kurumsal_uydurma" }),
    );

    expect(planOku()).toEqual({ tur: "ucretsiz" });
  });

  it("negatif: localStorage.setItem hata fırlatırken planYaz çökmez", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(() => planYaz("aile_aylik")).not.toThrow();
    expect(planYaz("aile_aylik")).toEqual({ tur: "aile_aylik" });
  });

  it("güncel fiyat etiketleri (299 TL / ay, 2.590 TL / yıl) ve 998 TL avantaj metni doğru tanımlıdır", () => {
    const aileAylik = PLAN_BILGILERI.find((p) => p.tur === "aile_aylik")!;
    const aileYillik = PLAN_BILGILERI.find((p) => p.tur === "aile_yillik")!;

    expect(aileAylik.fiyatEtiketi).toBe("299 TL / ay");
    expect(aileYillik.fiyatEtiketi).toBe("2.590 TL / yıl");
    expect(aileYillik.rozet).toBe("%28 tasarruf");
    expect(aileYillik.ozellikler).toContain("Aylık plana göre 998 TL avantaj");

    expect(planEtiketi("aile_aylik")).toBe("Aile Planı · 299 TL/ay");
    expect(planEtiketi("aile_yillik")).toBe("Aile Yıllık · 2.590 TL/yıl");
    expect(planEtiketi("ucretsiz")).toBe("Ücretsiz Plan");
  });

  it("negatif: src altında eski fiyatlar (149 TL, 1.290 TL, 498 TL) hiç geçmez", () => {
    const srcKoku = resolve(process.cwd(), "src");
    const dosyalar = dosyalariTopla(srcKoku);
    expect(dosyalar.length).toBeGreaterThan(0);

    for (const dosya of dosyalar) {
      const icerik = readFileSync(dosya, "utf8");
      expect(icerik, `${dosya} içinde 149 TL geçmemeli`).not.toContain("149 TL");
      expect(icerik, `${dosya} içinde 1.290 TL geçmemeli`).not.toContain(
        "1.290 TL",
      );
      expect(icerik, `${dosya} içinde 498 TL geçmemeli`).not.toContain("498 TL");
    }
  });
});
