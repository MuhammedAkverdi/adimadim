import { describe, expect, it } from "vitest";
import matematikFixture from "../fixtures/matematik-bolme.json";
import turkceFixture from "../fixtures/turkce-okuma.json";
import { soruKurtar } from "@/lib/ai/parse";
import { odevDogrula } from "@/lib/schema";

function klonla<T>(veri: T): T {
  return JSON.parse(JSON.stringify(veri)) as T;
}

describe("Denetim — mikro_adimlar[].yonerge sızıntı denetimi", () => {
  it("iki demo fixture yeni yönerge denetimiyle hatasız geçer", () => {
    expect(odevDogrula(matematikFixture).ok).toBe(true);
    expect(odevDogrula(turkceFixture).ok).toBe(true);
  });

  it("yonerge sorunun nihai cevabını rakamla içerirse reddeder ve doğru hata yolunu verir", () => {
    const bozuk = klonla(matematikFixture);
    // 1. soru dogru_cevap = "9"
    bozuk.sorular[0].mikro_adimlar[0].yonerge =
      "Defterine 36 ÷ 4 yaz ve sonucun 9 olduğunu kontrol et.";

    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
    if (!sonuc.ok) {
      expect(
        sonuc.hatalar.some((h) =>
          h.startsWith("sorular.0.mikro_adimlar.0.yonerge:")
        )
      ).toBe(true);
    }
  });

  it("yonerge sorunun nihai cevabını yazıyla içerirse reddeder", () => {
    const bozuk = klonla(matematikFixture);
    // 1. soru dogru_cevap = "9"
    bozuk.sorular[0].mikro_adimlar[0].yonerge =
      "Dörder sayıp dokuz adım olduğunu defterine yaz.";

    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
    if (!sonuc.ok) {
      expect(
        sonuc.hatalar.some((h) =>
          h.startsWith("sorular.0.mikro_adimlar.0.yonerge:")
        )
      ).toBe(true);
    }
  });

  it("seçenekli soruda yonerge doğru seçenek metnini içerirse reddeder", () => {
    const bozuk = klonla(turkceFixture);
    // 6. soru: B -> "bahçe"
    bozuk.sorular[5].mikro_adimlar[0].yonerge =
      "Sözlükte bahçe kelimesinin yerini kontrol et.";

    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
    if (!sonuc.ok) {
      expect(
        sonuc.hatalar.some((h) =>
          h.startsWith("sorular.5.mikro_adimlar.0.yonerge:")
        )
      ).toBe(true);
    }
  });

  it("yonerge kendi adımının dogru_ara_deger değerini içerirse reddeder", () => {
    const bozuk = klonla(matematikFixture);
    // 1. soru 1. adım dogru_ara_deger = "20"
    bozuk.sorular[0].mikro_adimlar[0].yonerge =
      "Dörder ritmik saymada 5. adım olan 20 sayısını defterine yaz.";

    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
    if (!sonuc.ok) {
      expect(
        sonuc.hatalar.some((h) =>
          h.startsWith("sorular.0.mikro_adimlar.0.yonerge:")
        )
      ).toBe(true);
    }
  });

  it("yonerge başka bir adımın dogru_ara_deger değerini içerdiğinde kabul eder", () => {
    const gecerli = klonla(matematikFixture);
    // 1. soru 1. adım dogru_ara_deger = "20", 2. adım dogru_ara_deger = "9"
    // 2. adımın yönergesi 1. adımın ara değeri olan 20'yi kullanabilir
    gecerli.sorular[0].mikro_adimlar[1].yonerge =
      "20 sayısından 36'ya kadar dörder sayıp kaç adım attığını bul.";

    expect(odevDogrula(gecerli).ok).toBe(true);
  });

  it("yonerge sızıntısı olan tek soru soruKurtar ile ayıklanabilir", () => {
    const bozuk = klonla(matematikFixture);
    bozuk.sorular[0].mikro_adimlar[0].yonerge =
      "İşlemin sonucu 9 olduğu için defterine yaz.";

    const dogrulama = odevDogrula(bozuk);
    expect(dogrulama.ok).toBe(false);
    if (!dogrulama.ok) {
      const kurtarilan = soruKurtar(bozuk, dogrulama.hatalar);
      expect(kurtarilan).not.toBeNull();
      expect(kurtarilan?.atlanan).toBe(1);
      expect(kurtarilan?.odev.sorular).toHaveLength(
        matematikFixture.sorular.length - 1
      );
    }
  });
});
