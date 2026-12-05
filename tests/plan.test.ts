import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AILE_GUNLUK_LIMIT,
  PLAN_BILGILERI,
  PLAN_KULLANIM_STORAGE_KEY,
  PLAN_STORAGE_KEY,
  planGunlukLimiti,
  planOku,
  planOzetiOku,
  planYaz,
  UCRETSIZ_GUNLUK_LIMIT,
} from "@/lib/plan";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("planOku / planYaz / planGunlukLimiti", () => {
  it("varsayılan plan ücretsizdir ve günlük limit 3'tür; aile planlarında 50'dir", () => {
    expect(planOku()).toEqual({ tur: "ucretsiz" });
    expect(planGunlukLimiti("ucretsiz")).toBe(UCRETSIZ_GUNLUK_LIMIT);
    expect(UCRETSIZ_GUNLUK_LIMIT).toBe(3);
    expect(planOzetiOku()).toEqual({ tur: "ucretsiz", gunlukLimit: 3 });

    for (const tur of ["aile_aylik", "aile_yillik"] as const) {
      planYaz(tur);
      expect(planOku()).toEqual({ tur });
      expect(planGunlukLimiti(tur)).toBe(AILE_GUNLUK_LIMIT);
      expect(AILE_GUNLUK_LIMIT).toBe(50);
      expect(planOzetiOku()).toEqual({ tur, gunlukLimit: 50 });
    }
  });

  it("plan metinleri yeni günlük sınır ifadelerini içerir; 'Haftada 3' veya 'Sınırsız' geçmez (negatif)", () => {
    const ucretsiz = PLAN_BILGILERI.find((p) => p.tur === "ucretsiz")!;
    const aileAylik = PLAN_BILGILERI.find((p) => p.tur === "aile_aylik")!;
    const aileYillik = PLAN_BILGILERI.find((p) => p.tur === "aile_yillik")!;

    expect(ucretsiz.ozellikler).toContain("Günde 3 ödev");
    expect(aileAylik.ozellikler).toContain("Günde 50 ödeve kadar");
    expect(aileYillik.ozellikler).toContain("Günde 50 ödeve kadar");

    const tumMetin = JSON.stringify(PLAN_BILGILERI);
    expect(tumMetin).not.toMatch(/Haftada 3/i);
    expect(tumMetin).not.toMatch(/Sınırsız/i);
  });

  it("negatif: bozuk localStorage JSON (adimadim.plan ve eski adimadim.plan.kullanim) varsa ücretsiz döner, çökmez", () => {
    window.localStorage.setItem(PLAN_STORAGE_KEY, "{bozuk-json");
    window.localStorage.setItem(PLAN_KULLANIM_STORAGE_KEY, "degil-json");

    expect(() => planOku()).not.toThrow();
    expect(planOku()).toEqual({ tur: "ucretsiz" });
    expect(() => planOzetiOku()).not.toThrow();
    expect(planOzetiOku()).toEqual({ tur: "ucretsiz", gunlukLimit: 3 });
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
});
