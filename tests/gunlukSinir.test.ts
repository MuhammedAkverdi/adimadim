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
  it("ücretsiz planda başlangıçta 0 kabul eder, 1'de dolar ve yerel tarihle localStorage'a yazar", () => {
    const bugun = new Date(2026, 11, 5, 20, 30);
    const tarih = yerelTarihAnahtari(bugun);
    expect(tarih).toBe("2026-12-05");

    expect(gunlukYuklemeOku(bugun)).toEqual({ tarih, sayi: 0 });
    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(true);
    expect(gunlukSinirOzetiOku(bugun)).toEqual({
      tarih,
      tur: "ucretsiz",
      kullanilan: 0,
      limit: UCRETSIZ_GUNLUK_LIMIT,
      kalan: 1,
      doldu: false,
    });

    gunlukYuklemeArtir(bugun);
    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(false);
    expect(gunlukSinirOzetiOku(bugun)).toEqual({
      tarih,
      tur: "ucretsiz",
      kullanilan: 1,
      limit: 1,
      kalan: 0,
      doldu: true,
    });
    expect(
      JSON.parse(window.localStorage.getItem(GUNLUK_YUKLEME_STORAGE_KEY)!),
    ).toEqual({ tarih, sayi: 1 });
    expect(gunlukSinirMesaji("ucretsiz")).toBe(
      "Bugünlük 1 ödev hakkın doldu. Yarın yeniden yükleyebilir ya da Aile planına geçebilirsin.",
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
    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(false);

    expect(gunlukYuklemeOku(yarin)).toEqual({
      tarih: "2026-12-06",
      sayi: 0,
    });
    expect(gunlukYuklemeHakkiVarMi(yarin)).toBe(true);
    expect(gunlukSinirOzetiOku(yarin).kalan).toBe(1);
  });

  it("Aile planlarında (aylık/yıllık) 1 sonrası devam eder, 14'te kalan 1 olur ve 15'te durur (16. engellenir)", () => {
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
        kalan: 12,
        doldu: false,
      });

      window.localStorage.setItem(
        GUNLUK_YUKLEME_STORAGE_KEY,
        JSON.stringify({ tarih, sayi: 14 }),
      );
      expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(true);
      expect(gunlukSinirOzetiOku(bugun)).toEqual({
        tarih,
        tur,
        kullanilan: 14,
        limit: 15,
        kalan: 1,
        doldu: false,
      });

      gunlukYuklemeArtir(bugun);
      expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(false);
      expect(gunlukSinirOzetiOku(bugun)).toEqual({
        tarih,
        tur,
        kullanilan: 15,
        limit: 15,
        kalan: 0,
        doldu: true,
      });
      expect(gunlukSinirMesaji(tur)).toBe(
        "Bugünlük 15 ödev sınırına ulaştın. Yarın devam edelim.",
      );
    }
  });

  it("negatif: ücretsiz kullanıcı bugün 3 kayıtlıyken kalan 0 döner, eksi sayı gösterilmez", () => {
    const bugun = new Date(2026, 11, 5, 19, 0);
    const tarih = yerelTarihAnahtari(bugun);
    window.localStorage.setItem(
      GUNLUK_YUKLEME_STORAGE_KEY,
      JSON.stringify({ tarih, sayi: 3 }),
    );

    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(false);
    const ozet = gunlukSinirOzetiOku(bugun);
    expect(ozet).toEqual({
      tarih,
      tur: "ucretsiz",
      kullanilan: 3,
      limit: 1,
      kalan: 0,
      doldu: true,
    });
    expect(ozet.kalan).toBeGreaterThanOrEqual(0);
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
