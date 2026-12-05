import { beforeEach, describe, expect, it } from "vitest";
import {
  AILE_GUNLUK_LIMIT,
  GUNLUK_YUKLEME_STORAGE_KEY,
  gunlukSinirMesaji,
  gunlukSinirOzetiOku,
  gunlukYuklemeArtir,
  gunlukYuklemeHakkiVarMi,
  gunlukYuklemeOku,
  UCRETSIZ_GUNLUK_LIMIT,
  yerelTarihAnahtari,
} from "@/components/parent/gunlukSinir";
import { PLAN_KULLANIM_STORAGE_KEY, planYaz } from "@/lib/plan";

beforeEach(() => {
  window.localStorage.clear();
});

describe("gunlukSinir", () => {
  it("ücretsiz planda başlangıçta 0 kabul eder, 3'te dolar ve yerel tarihle localStorage'a yazar", () => {
    const bugun = new Date(2026, 11, 5, 20, 30);
    const tarih = yerelTarihAnahtari(bugun);
    expect(tarih).toBe("2026-12-05");

    expect(gunlukYuklemeOku(bugun)).toEqual({ tarih, sayi: 0 });
    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(true);

    gunlukYuklemeArtir(bugun);
    gunlukYuklemeArtir(bugun);
    expect(gunlukSinirOzetiOku(bugun)).toEqual({
      tarih,
      tur: "ucretsiz",
      kullanilan: 2,
      limit: UCRETSIZ_GUNLUK_LIMIT,
      kalan: 1,
      doldu: false,
    });

    gunlukYuklemeArtir(bugun);
    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(false);
    expect(gunlukSinirOzetiOku(bugun)).toEqual({
      tarih,
      tur: "ucretsiz",
      kullanilan: 3,
      limit: 3,
      kalan: 0,
      doldu: true,
    });
    expect(
      JSON.parse(window.localStorage.getItem(GUNLUK_YUKLEME_STORAGE_KEY)!),
    ).toEqual({ tarih, sayi: 3 });
    expect(gunlukSinirMesaji("ucretsiz")).toBe(
      "Bugünlük 3 ödev hakkın doldu. Yarın yeniden yükleyebilir ya da Aile planına geçebilirsin.",
    );
  });

  it("ertesi gün tarih değişince sayaç 0'a sıfırlanır ve eski haftalık kota engellemez", () => {
    const bugun = new Date(2026, 11, 5, 23, 55);
    const yarin = new Date(2026, 11, 6, 0, 5);

    window.localStorage.setItem(
      PLAN_KULLANIM_STORAGE_KEY,
      JSON.stringify({ hafta: "2026-W49", sayi: 3 }),
    );
    gunlukYuklemeArtir(bugun);
    gunlukYuklemeArtir(bugun);
    gunlukYuklemeArtir(bugun);
    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(false);

    expect(gunlukYuklemeOku(yarin)).toEqual({
      tarih: "2026-12-06",
      sayi: 0,
    });
    expect(gunlukYuklemeHakkiVarMi(yarin)).toBe(true);
    expect(gunlukSinirOzetiOku(yarin).kalan).toBe(3);
  });

  it("Aile planlarında (aylık/yıllık) 3 sonrası devam eder ve 50'de durur", () => {
    const bugun = new Date(2026, 11, 5, 18, 0);
    const tarih = yerelTarihAnahtari(bugun);

    for (const tur of ["aile_aylik", "aile_yillik"] as const) {
      window.localStorage.clear();
      planYaz(tur);

      gunlukYuklemeArtir(bugun);
      gunlukYuklemeArtir(bugun);
      gunlukYuklemeArtir(bugun);
      expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(true);
      expect(gunlukSinirOzetiOku(bugun)).toEqual({
        tarih,
        tur,
        kullanilan: 3,
        limit: AILE_GUNLUK_LIMIT,
        kalan: 47,
        doldu: false,
      });

      window.localStorage.setItem(
        GUNLUK_YUKLEME_STORAGE_KEY,
        JSON.stringify({ tarih, sayi: 49 }),
      );
      expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(true);
      gunlukYuklemeArtir(bugun);
      expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(false);
      expect(gunlukSinirOzetiOku(bugun)).toEqual({
        tarih,
        tur,
        kullanilan: 50,
        limit: 50,
        kalan: 0,
        doldu: true,
      });
      expect(gunlukSinirMesaji(tur)).toBe(
        "Bugünlük 50 ödev sınırına ulaştın. Yarın devam edelim.",
      );
    }
  });

  it("negatif: bozuk JSON veya geçersiz alanlar 0 kabul edilir ve çökmez", () => {
    const bugun = new Date(2026, 11, 5, 14, 0);
    const tarih = yerelTarihAnahtari(bugun);
    window.localStorage.setItem(PLAN_KULLANIM_STORAGE_KEY, "{bozuk-eski-kota");

    const bozukDegerler = [
      "{bozuk-json",
      "null",
      "42",
      JSON.stringify({ tarih, sayi: -1 }),
      JSON.stringify({ tarih, sayi: 1.5 }),
      JSON.stringify({ tarih, sayi: "2" }),
      JSON.stringify({ tarih }),
    ];

    for (const bozuk of bozukDegerler) {
      window.localStorage.setItem(GUNLUK_YUKLEME_STORAGE_KEY, bozuk);
      expect(gunlukYuklemeOku(bugun)).toEqual({ tarih, sayi: 0 });
      expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(true);
    }
  });
});
