import { describe, expect, it } from "vitest";
import matematikFixture from "../fixtures/matematik-bolme.json";
import turkceFixture from "../fixtures/turkce-okuma.json";
import { SISTEM_TALIMATI } from "@/lib/ai/istem";
import { sizanIpuclariniAyikla, vertexSemasi } from "@/lib/ai/parse";
import {
  gorselKutuSemasi,
  odevDogrula,
  odevJsonSemasi,
  tabloSemasi,
} from "@/lib/schema";

function tabloluOdevOrnegi() {
  return {
    surum: 1 as const,
    ders: "matematik" as const,
    sinif: 3 as const,
    baslik: "Kalanlı Bölme Tablosu",
    sorular: [
      {
        id: "tablo-1",
        no: 1,
        tur: "coktan_secmeli" as const,
        govde: "Tablodaki işlemlerden hangisi kalanlı bir bölme işlemidir?",
        tablo: {
          baslik_satiri: true,
          satirlar: [
            ["Sembol", "İşlem"],
            ["▲", "90 ÷ 5"],
            ["■", "74 ÷ 3"],
            ["●", "87 ÷ 3"],
          ],
        },
        secenekler: [
          { harf: "A" as const, metin: "▲ (90 ÷ 5)" },
          { harf: "B" as const, metin: "■ (74 ÷ 3)" },
          { harf: "C" as const, metin: "● (87 ÷ 3)" },
        ],
        kontrol: "otomatik" as const,
        cevap_turu: "secenek" as const,
        dogru_cevap: "B",
        mikro_adimlar: [
          {
            yonerge: "Tablodaki üç işlemi defterine yazıp tek tek böl.",
            sokratik_ipuclari: [
              "Bir sayının 5'e tam bölünmesi için son rakamı kaç olmalıdır?",
              "Rakamları toplamı 3'ün katı olan sayılar 3'e kalansız bölünür; hangisinde artan kalıyor?",
            ],
          },
        ],
      },
    ],
  };
}

function anahtarVarMi(nesne: unknown, hedefAnahtar: string): boolean {
  if (Array.isArray(nesne)) {
    return nesne.some((eleman) => anahtarVarMi(eleman, hedefAnahtar));
  }
  if (nesne && typeof nesne === "object") {
    for (const [anahtar, deger] of Object.entries(
      nesne as Record<string, unknown>
    )) {
      if (anahtar === hedefAnahtar) return true;
      if (anahtarVarMi(deger, hedefAnahtar)) return true;
    }
  }
  return false;
}

describe("Tablo şeması doğrulaması", () => {
  it("tablolu ve sembol eşlemeli soruyu geçerli kabul eder", () => {
    const sonuc = odevDogrula(tabloluOdevOrnegi());
    expect(sonuc.ok).toBe(true);
    if (!sonuc.ok) return;

    expect(sonuc.odev.sorular[0].tablo?.baslik_satiri).toBe(true);
    expect(sonuc.odev.sorular[0].tablo?.satirlar).toHaveLength(4);
  });

  it("tablo hücreleri cevabı veya seçenek metnini içerse bile sızıntı saymaz", () => {
    const odev = tabloluOdevOrnegi();
    odev.sorular[0].tablo.satirlar[2] = ["B", "■ (74 ÷ 3)"];
    const ayiklanmis = sizanIpuclariniAyikla(odev);
    expect(ayiklanmis.ayiklananIpucu).toBe(0);
    expect(ayiklanmis.ayiklananAdim).toBe(0);

    const sonuc = odevDogrula(ayiklanmis.odev);
    expect(sonuc.ok).toBe(true);
  });

  it("9 satırlı tabloyu reddeder (negatif)", () => {
    const odev = tabloluOdevOrnegi();
    odev.sorular[0].tablo = {
      baslik_satiri: false,
      satirlar: Array.from({ length: 9 }, (_, i) => [`S${i + 1}`, `${i + 1}`]),
    };

    const sonuc = odevDogrula(odev);
    expect(sonuc.ok).toBe(false);
  });

  it("7 sütunlu tablo satırını reddeder (negatif)", () => {
    const sonuc = tabloSemasi.safeParse({
      satirlar: [["1", "2", "3", "4", "5", "6", "7"]],
    });
    expect(sonuc.success).toBe(false);
  });

  it("41 karakterlik tablo hücresini reddeder (negatif)", () => {
    const odev = tabloluOdevOrnegi();
    odev.sorular[0].tablo = {
      baslik_satiri: false,
      satirlar: [["a".repeat(41), "12"]],
    };

    const sonuc = odevDogrula(odev);
    expect(sonuc.ok).toBe(false);
  });

  it("40 karakterlik tablo hücresini ve 8x6 sınırını kabul eder", () => {
    const sonuc = tabloSemasi.safeParse({
      satirlar: Array.from({ length: 8 }, () => [
        "a".repeat(40),
        "b",
        "c",
        "d",
        "e",
        "f",
      ]),
    });
    expect(sonuc.success).toBe(true);
  });
});

describe("Görsel kutu (gorsel_kutu) doğrulaması", () => {
  it("geçerli 0–1000 normalize kutuyu kabul eder", () => {
    const odev = tabloluOdevOrnegi();
    const soru = {
      ...odev.sorular[0],
      gorsel_kutu: { y0: 120, x0: 80, y1: 420, x1: 910 },
    };
    const sonuc = odevDogrula({ ...odev, sorular: [soru] });
    expect(sonuc.ok).toBe(true);
    if (!sonuc.ok) return;

    expect(sonuc.odev.sorular[0].gorsel_kutu).toEqual({
      y0: 120,
      x0: 80,
      y1: 420,
      x1: 910,
    });
  });

  it("y0 >= y1 olduğunda reddeder (negatif)", () => {
    expect(
      gorselKutuSemasi.safeParse({ y0: 500, x0: 100, y1: 500, x1: 400 }).success
    ).toBe(false);
    expect(
      gorselKutuSemasi.safeParse({ y0: 600, x0: 100, y1: 400, x1: 400 }).success
    ).toBe(false);
  });

  it("x0 >= x1 olduğunda reddeder (negatif)", () => {
    expect(
      gorselKutuSemasi.safeParse({ y0: 100, x0: 400, y1: 300, x1: 400 }).success
    ).toBe(false);
  });

  it("1001 veya negatif koordinatı reddeder (negatif)", () => {
    expect(
      gorselKutuSemasi.safeParse({ y0: 100, x0: 100, y1: 1001, x1: 500 })
        .success
    ).toBe(false);
    expect(
      gorselKutuSemasi.safeParse({ y0: -1, x0: 100, y1: 500, x1: 500 }).success
    ).toBe(false);
  });
});

describe("Geriye uyumluluk, istem ve Vertex JSON şeması", () => {
  it("eski tablosuz fixture'lar aynen geçer", () => {
    expect(odevDogrula(matematikFixture).ok).toBe(true);
    expect(odevDogrula(turkceFixture).ok).toBe(true);
  });

  it("istem tablo, gorsel_kutu ve sembol eşleme kuralını içerir", () => {
    expect(SISTEM_TALIMATI).toContain("tablo");
    expect(SISTEM_TALIMATI).toContain("gorsel_kutu");
    expect(SISTEM_TALIMATI).toContain("▲ (90 ÷ 5)");
  });

  it("vertexSemasi çıktısında maxItems bulunmaz ve yeni alanlar yer alır", () => {
    const hamSema = odevJsonSemasi();
    const temizSema = vertexSemasi(hamSema);

    expect(anahtarVarMi(temizSema, "maxItems")).toBe(false);
    expect(anahtarVarMi(temizSema, "$schema")).toBe(false);
    expect(anahtarVarMi(temizSema, "tablo")).toBe(true);
    expect(anahtarVarMi(temizSema, "gorsel_kutu")).toBe(true);
  });
});
