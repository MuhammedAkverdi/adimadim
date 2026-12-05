import { describe, expect, it } from "vitest";
import {
  cevabiIceriyorMu,
  normalizeTr,
  sayiyiYaziyaCevir,
} from "@/lib/metin";

describe("normalizeTr", () => {
  it("Türkçe I→ı ve İ→i dönüşümünü doğru yapar", () => {
    expect(normalizeTr("IŞIK İSTANBUL ÇAĞRI ÖYKÜ ÜZÜM")).toBe(
      "ışık istanbul çağrı öykü üzüm"
    );
  });

  it("noktalama işaretlerini ve fazla boşlukları temizler", () => {
    expect(normalizeTr("  ke-le-bek,   merhaba!  ")).toBe(
      "ke le bek merhaba"
    );
  });
});

describe("sayiyiYaziyaCevir", () => {
  it("0 ile 1000 arasındaki temel ve bileşik sayıları Türkçe yazıya çevirir", () => {
    expect(sayiyiYaziyaCevir(0)).toBe("sıfır");
    expect(sayiyiYaziyaCevir(4)).toBe("dört");
    expect(sayiyiYaziyaCevir(12)).toBe("on iki");
    expect(sayiyiYaziyaCevir(100)).toBe("yüz");
    expect(sayiyiYaziyaCevir(105)).toBe("yüz beş");
    expect(sayiyiYaziyaCevir(348)).toBe("üç yüz kırk sekiz");
    expect(sayiyiYaziyaCevir(1000)).toBe("bin");
  });

  it("negatif sayılarda hata fırlatır", () => {
    expect(() => sayiyiYaziyaCevir(-1)).toThrow();
  });

  it("1000'den büyük veya tam sayı olmayan değerlerde hata fırlatır", () => {
    expect(() => sayiyiYaziyaCevir(1001)).toThrow();
    expect(() => sayiyiYaziyaCevir(4.5)).toThrow();
  });
});

describe("cevabiIceriyorMu", () => {
  it("'14 elma' metninde 4 sayısını sızıntı saymaz", () => {
    expect(cevabiIceriyorMu("14 elma", 4)).toBe(false);
    expect(cevabiIceriyorMu("40 elma", 4)).toBe(false);
  });

  it("'4'e böl' ve '4.' metinlerinde 4 rakamını yakalar", () => {
    expect(cevabiIceriyorMu("4'e böl", 4)).toBe(true);
    expect(cevabiIceriyorMu("Sonuç 4.", 4)).toBe(true);
  });

  it("'dörtgen' kelimesinde 4 sayısını sızıntı saymaz, 'dört' ve 'on iki' yazımını yakalar", () => {
    expect(cevabiIceriyorMu("Bu şekil bir dörtgen midir?", 4)).toBe(false);
    expect(cevabiIceriyorMu("Her gruba dört ceviz düşer.", 4)).toBe(true);
    expect(cevabiIceriyorMu("Toplam on iki kalem var.", 12)).toBe(true);
  });

  it("Türkçe büyük/küçük harf duyarsız tam kelime eşleşmesi yapar ('IŞIK' / 'ışık')", () => {
    expect(cevabiIceriyorMu("Pencereden IŞIK süzülüyor.", "ışık")).toBe(true);
    expect(cevabiIceriyorMu("Işıklı tabela", "ışık")).toBe(false);
  });

  it("sayısal çekim ekini ('10'a böl') tek harfli 'A' şıkkıyla karıştırmaz ama 'Cevap A' ifadesini yakalar", () => {
    expect(cevabiIceriyorMu("90 sayısını 10'a bölersek ne olur?", "A")).toBe(
      false
    );
    expect(cevabiIceriyorMu("Doğru şık A'dır.", "A")).toBe(true);
  });

  it("boş veya geçersiz değer verildiğinde hata fırlatır", () => {
    expect(() => cevabiIceriyorMu("Bir ipucu metni", "")).toThrow();
    expect(() => cevabiIceriyorMu("Bir ipucu metni", "   ")).toThrow();
    expect(() => cevabiIceriyorMu("Bir ipucu metni", "...")).toThrow();
    expect(() => cevabiIceriyorMu("Bir ipucu metni", Number.NaN)).toThrow();
  });
});
