import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  haftaAnahtari,
  kullanimOku,
  oturumHakkiVarMi,
  oturumKullan,
  PLAN_KULLANIM_STORAGE_KEY,
  PLAN_STORAGE_KEY,
  planOku,
  planOzetiOku,
  planYaz,
} from "@/lib/plan";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("haftaAnahtari (ISO 8601)", () => {
  it("2026-12-05 için 2026-W49 döndürür", () => {
    expect(haftaAnahtari(new Date(2026, 11, 5))).toBe("2026-W49");
  });

  it("yıl sınırı: 2026-12-31 ve 2027-01-01 aynı ISO hafta (2026-W53) olur", () => {
    expect(haftaAnahtari(new Date(2026, 11, 31))).toBe("2026-W53");
    expect(haftaAnahtari(new Date(2027, 0, 1))).toBe("2026-W53");
    expect(haftaAnahtari(new Date(2027, 0, 4))).toBe("2027-W01");
  });
});

describe("planOku / planYaz / oturumHakkiVarMi / oturumKullan", () => {
  it("ücretsiz planda 3 kullanımdan sonra oturumHakkiVarMi false olur", () => {
    const hafta = new Date(2026, 11, 5);
    expect(planOku()).toEqual({ tur: "ucretsiz" });
    expect(oturumHakkiVarMi(hafta)).toBe(true);

    oturumKullan(hafta);
    oturumKullan(hafta);
    expect(oturumHakkiVarMi(hafta)).toBe(true);

    oturumKullan(hafta);
    expect(oturumHakkiVarMi(hafta)).toBe(false);
    expect(planOzetiOku(hafta)).toMatchObject({
      tur: "ucretsiz",
      kullanilan: 3,
      limit: 3,
      kalan: 0,
    });
  });

  it("yeni haftada sayaç sıfırlanır ve oturumHakkiVarMi yeniden true olur", () => {
    const buHafta = new Date(2026, 11, 5); // 2026-W49
    const sonrakiHafta = new Date(2026, 11, 10); // 2026-W50

    oturumKullan(buHafta);
    oturumKullan(buHafta);
    oturumKullan(buHafta);
    expect(oturumHakkiVarMi(buHafta)).toBe(false);

    expect(oturumHakkiVarMi(sonrakiHafta)).toBe(true);
    expect(kullanimOku(sonrakiHafta)).toEqual({ hafta: "2026-W50", sayi: 0 });

    const yeni = oturumKullan(sonrakiHafta);
    expect(yeni).toEqual({ hafta: "2026-W50", sayi: 1 });
  });

  it("aile planlarında (aylık ve yıllık) 10 kullanımda bile oturumHakkiVarMi true kalır", () => {
    const hafta = new Date(2026, 11, 5);

    for (const tur of ["aile_aylik", "aile_yillik"] as const) {
      window.localStorage.clear();
      planYaz(tur);
      for (let i = 0; i < 10; i++) {
        oturumKullan(hafta);
      }
      expect(oturumHakkiVarMi(hafta)).toBe(true);
      expect(planOzetiOku(hafta)).toMatchObject({
        tur,
        kullanilan: 10,
        limit: null,
        kalan: null,
      });
    }
  });

  it("negatif: bozuk localStorage JSON varsa ücretsiz ve 0 kullanıma döner, çökmez", () => {
    const hafta = new Date(2026, 11, 5);
    window.localStorage.setItem(PLAN_STORAGE_KEY, "{bozuk-json");
    window.localStorage.setItem(PLAN_KULLANIM_STORAGE_KEY, "degil-json");

    expect(() => planOku()).not.toThrow();
    expect(planOku()).toEqual({ tur: "ucretsiz" });

    expect(() => kullanimOku(hafta)).not.toThrow();
    expect(kullanimOku(hafta)).toEqual({ hafta: "2026-W49", sayi: 0 });
    expect(oturumHakkiVarMi(hafta)).toBe(true);
  });

  it("negatif: geçersiz plan türü veya negatif sayaç değerinde varsayılana döner", () => {
    const hafta = new Date(2026, 11, 5);
    window.localStorage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({ tur: "kurumsal_uydurma" }),
    );
    window.localStorage.setItem(
      PLAN_KULLANIM_STORAGE_KEY,
      JSON.stringify({ hafta: "2026-W49", sayi: -5 }),
    );

    expect(planOku()).toEqual({ tur: "ucretsiz" });
    expect(kullanimOku(hafta)).toEqual({ hafta: "2026-W49", sayi: 0 });
  });

  it("negatif: localStorage.setItem hata fırlatırken planYaz ve oturumKullan çökmez", () => {
    const hafta = new Date(2026, 11, 5);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(() => planYaz("aile_aylik")).not.toThrow();
    expect(planYaz("aile_aylik")).toEqual({ tur: "aile_aylik" });

    expect(() => oturumKullan(hafta)).not.toThrow();
    expect(oturumKullan(hafta)).toEqual({ hafta: "2026-W49", sayi: 1 });
  });
});
