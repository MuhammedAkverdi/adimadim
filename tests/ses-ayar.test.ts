import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SES_DEGISIM_OLAYI,
  SES_TERCIHI_ANAHTARI,
  sesAdi,
  sesTercihiOku,
  sesTercihiYaz,
} from "@/lib/ses/ayar";

describe("ses ayarı", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("kayıt yokken varsayılan olarak kadin ve Aoede döndürür", () => {
    expect(sesTercihiOku()).toBe("kadin");
    expect(sesAdi(sesTercihiOku())).toBe("Aoede");
  });

  it("negatif: localStorage'da geçersiz değer varsa kadin ve Aoede döndürür", () => {
    window.localStorage.setItem(SES_TERCIHI_ANAHTARI, "robot");
    expect(sesTercihiOku()).toBe("kadin");
    expect(sesAdi(sesTercihiOku())).toBe("Aoede");

    window.localStorage.setItem(SES_TERCIHI_ANAHTARI, "");
    expect(sesTercihiOku()).toBe("kadin");
  });

  it("erkek seçilince localStorage'a erkek yazar, Puck döndürür ve olayı yayar", () => {
    const dinleyici = vi.fn();
    window.addEventListener(SES_DEGISIM_OLAYI, dinleyici);

    try {
      sesTercihiYaz("erkek");

      expect(window.localStorage.getItem(SES_TERCIHI_ANAHTARI)).toBe("erkek");
      expect(sesTercihiOku()).toBe("erkek");
      expect(sesAdi("erkek")).toBe("Puck");
      expect(dinleyici).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(SES_DEGISIM_OLAYI, dinleyici);
    }
  });

  it("negatif: sesTercihiYaz geçersiz değerde kadin olarak normalize eder", () => {
    const sonuc = sesTercihiYaz("gecersiz" as never);
    expect(sonuc).toBe("kadin");
    expect(window.localStorage.getItem(SES_TERCIHI_ANAHTARI)).toBe("kadin");
    expect(sesAdi(sonuc)).toBe("Aoede");
  });
});
