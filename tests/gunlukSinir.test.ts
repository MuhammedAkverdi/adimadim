import { beforeEach, describe, expect, it } from "vitest";
import {
  GUNLUK_YUKLEME_LIMITI,
  GUNLUK_YUKLEME_STORAGE_KEY,
  gunlukSinirOzetiOku,
  gunlukYuklemeArtir,
  gunlukYuklemeHakkiVarMi,
  gunlukYuklemeOku,
  yerelTarihAnahtari,
} from "@/components/parent/gunlukSinir";
import { planYaz } from "@/lib/plan";

beforeEach(() => {
  window.localStorage.clear();
});

describe("gunlukSinir", () => {
  it("başlangıçta 0 kabul eder ve her artışta yerel tarihle localStorage'a yazar", () => {
    const bugun = new Date(2026, 11, 5, 20, 30);
    const tarih = yerelTarihAnahtari(bugun);
    expect(tarih).toBe("2026-12-05");

    expect(gunlukYuklemeOku(bugun)).toEqual({ tarih, sayi: 0 });
    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(true);

    gunlukYuklemeArtir(bugun);
    gunlukYuklemeArtir(bugun);
    expect(gunlukSinirOzetiOku(bugun)).toEqual({
      tarih,
      kullanilan: 2,
      limit: GUNLUK_YUKLEME_LIMITI,
      kalan: 1,
      doldu: false,
    });

    gunlukYuklemeArtir(bugun);
    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(false);
    expect(gunlukSinirOzetiOku(bugun)).toEqual({
      tarih,
      kullanilan: 3,
      limit: 3,
      kalan: 0,
      doldu: true,
    });
    expect(
      JSON.parse(window.localStorage.getItem(GUNLUK_YUKLEME_STORAGE_KEY)!),
    ).toEqual({ tarih, sayi: 3 });
  });

  it("ertesi gün tarih değişince sayaç 0'a sıfırlanır", () => {
    const bugun = new Date(2026, 11, 5, 23, 55);
    const yarin = new Date(2026, 11, 6, 0, 5);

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

  it("negatif: bozuk JSON veya geçersiz alanlar 0 kabul edilir", () => {
    const bugun = new Date(2026, 11, 5, 14, 0);
    const tarih = yerelTarihAnahtari(bugun);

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

  it("negatif: Aile planında da günde 3 ödev sınırı uygulanır", () => {
    const bugun = new Date(2026, 11, 5, 18, 0);
    planYaz("aile_aylik");

    gunlukYuklemeArtir(bugun);
    gunlukYuklemeArtir(bugun);
    gunlukYuklemeArtir(bugun);

    expect(gunlukYuklemeHakkiVarMi(bugun)).toBe(false);
    expect(gunlukSinirOzetiOku(bugun).doldu).toBe(true);
  });
});
