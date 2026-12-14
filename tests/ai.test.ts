import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula, odevJsonSemasi, parseYanitiSemasi } from "@/lib/schema";
import {
  DOGRU_CEVAP_TEKRAR_UYARISI,
  SISTEM_TALIMATI,
  kullaniciIstemiOlustur,
} from "@/lib/ai/istem";
import { icgoruOturumOzetiSemasi } from "@/lib/ai/icgoru";
import {
  VARSAYILAN_MODEL,
  VARSAYILAN_ZAMAN_ASIMI_MS,
  geminiIstemciOlustur,
  serviceAccountKimligiOku,
  vertexIstemciOlustur,
  type ModelCagirici,
} from "@/lib/ai/gemini";
import {
  parseOdev,
  parseYanitiHttpDurumu,
  soruKurtar,
  vertexSemasi,
} from "@/lib/ai/parse";

const mockGenerateContent = vi.fn();
const mockGoogleGenAIConstructor = vi.fn();

vi.mock("@google/genai", () => {
  return {
    GoogleGenAI: class MockGoogleGenAI {
      models = {
        generateContent: mockGenerateContent,
      };
      constructor(opts: unknown) {
        mockGoogleGenAIConstructor(opts);
      }
    },
  };
});

const ORNEK_GORSEL = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x12, 0x34, 0x56]);
const ORNEK_GORSEL_BASE64 = Buffer.from(ORNEK_GORSEL).toString("base64");

function gecerliOdevNesnesi() {
  return {
    surum: 1,
    ders: "matematik",
    sinif: 3,
    baslik: "Bölme Kartı",
    sorular: [
      {
        id: "s-1",
        no: 1,
        tur: "islem",
        govde: "20 ÷ 5 = ?",
        kontrol: "otomatik",
        cevap_turu: "sayi",
        dogru_cevap: "4",
        mikro_adimlar: [
          {
            yonerge: "Defterine 20 ÷ 5 yazıp beşer ritmik say.",
            sokratik_ipuclari: [
              "20 nesneyi beşerli gruplara ayırmak için kaçar kaçar sayarız?",
              "Üç kere beş 15 eder; 20'ye varmak için kaç beşlik daha gerekir?",
              "15'in üzerine son bir beşlik eklediğinde kaçıncı adıma ulaşırsın?",
            ],
          },
        ],
      },
    ],
  };
}

describe("istem.ts — sistem ve kullanıcı talimatları", () => {
  it("sistem talimatı temel Türkçe DEHB ve güvenlik kurallarını içerir", () => {
    expect(SISTEM_TALIMATI).toContain("1–4. sınıf");
    expect(SISTEM_TALIMATI).toContain("DEHB");
    expect(SISTEM_TALIMATI).toContain("sorular: []");
    expect(SISTEM_TALIMATI).toContain("sokratik_ipuclari");
    expect(SISTEM_TALIMATI).toContain("kanit_cumle_no");
    expect(SISTEM_TALIMATI).toContain("CEVAP SIZINTISI YASAĞI");
  });

  it("sistem talimatı 'orijinal' alanını istemez, kısa yaz kelime sınırlarını içerir ve zaman aşımı 75 sn'dir", () => {
    expect(SISTEM_TALIMATI).toContain("'orijinal' alanını yazma");
    expect(SISTEM_TALIMATI).toContain("en fazla 2 mikro adım");
    expect(SISTEM_TALIMATI).toContain("'yonerge' en fazla 12 kelime");
    expect(SISTEM_TALIMATI).toContain("her ipucu en fazla 14 kelime");
    expect(SISTEM_TALIMATI).toContain("'govde' en fazla 20 kelime");
    expect(VARSAYILAN_ZAMAN_ASIMI_MS).toBe(75_000);
  });

  it("sistem talimatı ipucu sayısı için 'tam 3' içermez, '0 ile 3' içerir", () => {
    expect(SISTEM_TALIMATI).not.toContain("tam 3");
    expect(SISTEM_TALIMATI).toContain("0 ile 3");
  });

  it("sistem talimatı dogru_cevap, 30 madde sınırı ve seçenek harfi kurallarını içerir", () => {
    expect(SISTEM_TALIMATI).toContain(
      '`dogru_cevap` alanını HER otomatik soruda MUTLAKA doldur — bu alan çocuğa asla gösterilmez, yalnız kontrol için. Çocuğa söylenmeyecek olan: ipuçları ve yönergeler. Cevaptan emin değilsen o soruyu `kontrol: "kendin_isaretle"` yap ve `dogru_cevap` yazma.'
    );
    expect(SISTEM_TALIMATI).toContain(
      "Sayfada 30'dan fazla madde varsa yalnız ilk 30'u al."
    );
    expect(SISTEM_TALIMATI).toContain(
      "Seçenekli sorularda `dogru_cevap` yalnız seçenek harfi (A/B/C/D)."
    );
    expect(SISTEM_TALIMATI).toContain(
      "Seçenekli sorularda `secenekler` dizisini MUTLAKA doldur (en az 2, kâğıttaki A/B/C/D şıkları); tabloyu ayrıca `tablo` alanına yaz — şıkları tabloya taşıma. `dogru_cevap` seçeneklerden birinin harfi olmalı."
    );
  });

  it("kullaniciIstemiOlustur dogru_cevap hata yolunda özel tekrar cümlesini ekler, diğer hatalarda eklemez", () => {
    const dogruCevapIstemi = kullaniciIstemiOlustur("matematik", [
      "sorular.0.dogru_cevap: Otomatik kontrolde dogru_cevap zorunludur.",
    ]);
    expect(dogruCevapIstemi).toContain(DOGRU_CEVAP_TEKRAR_UYARISI);
    expect(dogruCevapIstemi).toContain(
      "Bazı sorularda dogru_cevap eksik: doldur veya kendin_isaretle yap."
    );

    const baskaHataIstemi = kullaniciIstemiOlustur("matematik", [
      "baslik: Metin alanı boş olamaz.",
      "sorular.0.mikro_adimlar.0.sokratik_ipuclari.1: İpucu 2 sorunun doğru cevabını içeremez.",
    ]);
    expect(baskaHataIstemi).not.toContain(DOGRU_CEVAP_TEKRAR_UYARISI);

    const hatasizIstem = kullaniciIstemiOlustur("turkce");
    expect(hatasizIstem).not.toContain(DOGRU_CEVAP_TEKRAR_UYARISI);
  });

  it("kullaniciIstemiOlustur önceki hataları en fazla 10 satırla sınırlar", () => {
    const hatalar = Array.from({ length: 15 }, (_, i) => `Hata satırı ${i + 1}`);
    const istem = kullaniciIstemiOlustur("matematik", hatalar);

    expect(istem).toContain("1. Hata satırı 1");
    expect(istem).toContain("10. Hata satırı 10");
    expect(istem).not.toContain("Hata satırı 11");
  });

  it("sistem talimatı fen ve sosyal ders algılama tanımlarını ve doğru-yanlış eşlemesini içerir", () => {
    expect(SISTEM_TALIMATI).toContain("Sayfanın dersini kendin belirle");
    expect(SISTEM_TALIMATI).toContain("Fen Bilimleri");
    expect(SISTEM_TALIMATI).toContain("Sosyal Bilgiler veya Hayat Bilgisi");
    expect(SISTEM_TALIMATI).toContain("doğru-yanlış");
    expect(SISTEM_TALIMATI).toContain("Doğru");
    expect(SISTEM_TALIMATI).toContain("Yanlış");
  });

  it("kullaniciIstemiOlustur fen, sosyal ve otomatik tercihlerini doğru üretir", () => {
    expect(kullaniciIstemiOlustur("fen")).toContain('`ders: "fen"`');
    expect(kullaniciIstemiOlustur("sosyal")).toContain('`ders: "sosyal"`');
    const otomatik = kullaniciIstemiOlustur("otomatik");
    expect(otomatik).toContain('"matematik"');
    expect(otomatik).toContain('"turkce"');
    expect(otomatik).toContain('"fen"');
    expect(otomatik).toContain('"sosyal"');
  });

  it("icgoruOturumOzetiSemasi fen ve sosyal derslerini kabul eder, 'hayat' değerini reddeder", () => {
    const temel = {
      tarih: "2026-12-05",
      soruSayisi: 5,
      kendiCozdugu: 4,
      ipucuSayisi: 2,
      sureDakika: 8,
      molaSayisi: 0,
    };
    expect(
      icgoruOturumOzetiSemasi.safeParse({ ...temel, ders: "fen" }).success
    ).toBe(true);
    expect(
      icgoruOturumOzetiSemasi.safeParse({ ...temel, ders: "sosyal" }).success
    ).toBe(true);
    expect(
      icgoruOturumOzetiSemasi.safeParse({ ...temel, ders: "hayat" }).success
    ).toBe(false);
  });
});

describe("parseOdev — saf iş mantığı", () => {
  it("geçerli model çıktısında tek çağrıda tamam döner ve görsel baytı sızdırmaz", async () => {
    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(gecerliOdevNesnesi())
    );

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(parseYanitiSemasi.safeParse(yanit).success).toBe(true);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect(yanit.odev.sorular).toHaveLength(1);
    }
    expect(JSON.stringify(yanit)).not.toContain(ORNEK_GORSEL_BASE64);
  });

  it("ilk çıktı geçersiz, ikinci geçerliyse tam 2 çağrı yapar ve 2. talimatta hata metnini iletir", async () => {
    const bozuk = { ...gecerliOdevNesnesi(), baslik: "" };
    const modelCagir = vi
      .fn<ModelCagirici>()
      .mockResolvedValueOnce(JSON.stringify(bozuk))
      .mockResolvedValueOnce(JSON.stringify(gecerliOdevNesnesi()));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/png", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("tamam");

    const ikinciCagri = modelCagir.mock.calls[1]?.[0];
    expect(ikinciCagri?.kullaniciIstemi).toContain("baslik");
  });

  it("seçenekli soruda dogru_cevap eksikse 2. çağrı özel uyarıyı içerir; 2. kez de eksikse gecersiz_cikti döner", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const eksikCevapli = {
      ...gecerliOdevNesnesi(),
      sorular: [
        {
          id: "s-sec-1",
          no: 1,
          tur: "coktan_secmeli",
          govde: "20 ÷ 5 işleminin sonucu hangisidir?",
          secenekler: [
            { harf: "A", metin: "3" },
            { harf: "B", metin: "4" },
          ],
          kontrol: "otomatik",
          cevap_turu: "secenek",
          mikro_adimlar: [
            {
              yonerge: "Defterine 20 ÷ 5 yazıp beşer say.",
              sokratik_ipuclari: ["20'ye kadar beşer sayar mısın?"],
            },
          ],
        },
      ],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(eksikCevapli)
    );

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(modelCagir.mock.calls[0]?.[0]?.kullaniciIstemi).not.toContain(
      DOGRU_CEVAP_TEKRAR_UYARISI
    );
    expect(modelCagir.mock.calls[1]?.[0]?.kullaniciIstemi).toContain(
      "Bazı sorularda dogru_cevap eksik: doldur veya kendin_isaretle yap."
    );
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
    errorSpy.mockRestore();
  });

  it("iki çıktı da geçersizse tam 2 çağrı sonunda gecersiz_cikti döner (3. çağrı yok)", async () => {
    const bozuk = { ...gecerliOdevNesnesi(), surum: 2 };
    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(bozuk));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
    expect(parseYanitiHttpDurumu(yanit)).toBe(422);
  });

  it("çıktı JSON değilse 1 kez tekrarlar, yine JSON değilse gecersiz_cikti döner", async () => {
    const modelCagir = vi.fn<ModelCagirici>(async () => "Merhaba");

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
    expect(modelCagir.mock.calls[1]?.[0]?.kullaniciIstemi).toContain("JSON");
  });

  it("ipucu doğru cevabı içeriyorsa o ipucu ayıklanır, soru kalır ve atlanan_soru_sayisi 0 olur", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const sizintili = gecerliOdevNesnesi();
    sizintili.sorular[0].mikro_adimlar[0].sokratik_ipuclari[0] =
      "Doğru cevap 4 değil mi, bir daha bak?";

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(sizintili)
    );

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/webp" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect(yanit.atlanan_soru_sayisi).toBe(0);
      expect(yanit.odev.sorular).toHaveLength(1);
      expect(yanit.odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari).toEqual([
        "Üç kere beş 15 eder; 20'ye varmak için kaç beşlik daha gerekir?",
        "15'in üzerine son bir beşlik eklediğinde kaçıncı adıma ulaşırsın?",
      ]);
      for (const ipucu of yanit.odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari) {
        expect(cevabiIceriyorMu(ipucu, "4")).toBe(false);
      }
    }
    const warnLog = warnSpy.mock.calls.flat().join(" ");
    expect(warnLog).toContain("ayiklanan_ipucu=1 ayiklanan_adim=0");
    expect(warnLog).not.toContain("Doğru cevap 4");
    warnSpy.mockRestore();
  });

  it("doğrulama başarısızken sunucu logunda yalnız ilk 3 hata yolu yer alır, ipucu metni yazılmaz", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const gizliIpucuMetni = "GIZLI_IPUCU_METNI_4_SIZINTISI";
    const bozuk = gecerliOdevNesnesi();
    bozuk.baslik = "";
    bozuk.sorular[0].govde = "";
    bozuk.sorular[0].mikro_adimlar[0].yonerge = "";
    bozuk.sorular[0].mikro_adimlar[0].sokratik_ipuclari[1] = gizliIpucuMetni;

    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(bozuk));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(yanit.durum).toBe("hata");
    expect(modelCagir).toHaveBeenCalledTimes(2);

    const logSatirlari = errorSpy.mock.calls.map((args) => args.join(" "));
    const dogrulamaLogu = logSatirlari.find((satir) =>
      satir.includes("dogrulama_hatasi")
    );
    expect(dogrulamaLogu).toBeDefined();
    expect(dogrulamaLogu).toContain("baslik");
    expect(dogrulamaLogu).not.toContain(gizliIpucuMetni);
    expect(dogrulamaLogu).not.toContain(ORNEK_GORSEL_BASE64);

    const yollarParcasi = dogrulamaLogu?.split("yollar=")[1] ?? "";
    expect(yollarParcasi.split(",").length).toBeLessThanOrEqual(3);

    errorSpy.mockRestore();

    // Tekil ipucu şema hatasında tam yolun yazıldığını ve ipucu içeriğinin sızmadığını ayrıca doğrula
    const errorSpy2 = vi.spyOn(console, "error").mockImplementation(() => {});
    const uzunIpucuHatasi = gecerliOdevNesnesi();
    uzunIpucuHatasi.sorular[0].mikro_adimlar[0].sokratik_ipuclari[1] =
      "Gizli ipucu metni " + "a".repeat(150);
    const modelCagir2 = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(uzunIpucuHatasi)
    );

    await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir: modelCagir2 }
    );

    const log2 = errorSpy2.mock.calls.flat().join(" ");
    expect(log2).toContain("sorular.0.mikro_adimlar.0.sokratik_ipuclari.1");
    expect(log2).not.toContain("Gizli ipucu");
    errorSpy2.mockRestore();
  });

  it("sorular dizisi boşsa tekrar yapmadan odev_degil döner", async () => {
    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify({
        surum: 1,
        ders: "matematik",
        baslik: "Manzara",
        sorular: [],
      })
    );

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("odev_degil");
    }
    expect(parseYanitiHttpDurumu(yanit)).toBe(422);
  });

  it("model görselin okunamadığını belirtirse tekrar yapmadan okunamadi döner", async () => {
    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify({
        surum: 1,
        ders: "matematik",
        baslik: "OKUNAMADI",
        sorular: [],
      })
    );

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("okunamadi");
      expect(yanit.mesaj).toContain("Fotoğraf net değil");
    }
  });

  it("model 429 / RESOURCE_EXHAUSTED fırlattığında kota döner", async () => {
    const hata429 = Object.assign(new Error("RESOURCE_EXHAUSTED"), {
      status: 429,
    });
    const modelCagir = vi.fn<ModelCagirici>(async () => {
      throw hata429;
    });

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("kota");
    }
    expect(parseYanitiHttpDurumu(yanit)).toBe(429);
  });

  it("model ağ veya zaman aşımı hatası fırlattığında ag döner", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const modelCagir = vi.fn<ModelCagirici>(async () => {
      throw new Error("fetch failed: ECONNRESET");
    });

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("ag");
    }
    expect(parseYanitiHttpDurumu(yanit)).toBe(502);
    errorSpy.mockRestore();
  });

  it("gönderilen şemada hiçbir derinlikte maxItems veya $schema bulunmaz", async () => {
    function anahtarVarMi(deger: unknown, aranan: string): boolean {
      if (Array.isArray(deger)) {
        return deger.some((el) => anahtarVarMi(el, aranan));
      }
      if (deger && typeof deger === "object") {
        const kayit = deger as Record<string, unknown>;
        if (aranan in kayit) return true;
        return Object.values(kayit).some((alt) => anahtarVarMi(alt, aranan));
      }
      return false;
    }

    const hamSema = odevJsonSemasi();
    expect(anahtarVarMi(hamSema, "maxItems")).toBe(true);

    const temizSema = vertexSemasi(hamSema);
    expect(anahtarVarMi(temizSema, "maxItems")).toBe(false);
    expect(anahtarVarMi(temizSema, "$schema")).toBe(false);
    expect(anahtarVarMi(hamSema, "maxItems")).toBe(true);
    expect(anahtarVarMi(temizSema, "minItems")).toBe(true);

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(gecerliOdevNesnesi())
    );
    await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    const gonderilenSema = modelCagir.mock.calls[0]?.[0]?.cevapSemasi;
    expect(gonderilenSema).toBeDefined();
    expect(anahtarVarMi(gonderilenSema, "maxItems")).toBe(false);
    expect(anahtarVarMi(gonderilenSema, "$schema")).toBe(false);
  });

  it("400 INVALID_ARGUMENT hatasında tekrar denemeden gecersiz_cikti döner ve güvenli log yazar", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const uzunMesaj = `INVALID_ARGUMENT: ${ORNEK_GORSEL_BASE64} ${"x".repeat(260)}`;
    const hata400 = Object.assign(new Error(uzunMesaj), {
      name: "ApiError",
      status: 400,
    });
    const modelCagir = vi.fn<ModelCagirici>(async () => {
      throw hata400;
    });

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
      expect(yanit.mesaj).toBe(
        "Şu an ödevi hazırlayamadık, biraz sonra tekrar dener misin?"
      );
    }
    expect(parseYanitiHttpDurumu(yanit)).toBe(422);

    const logSatiri = errorSpy.mock.calls.flat().join(" ");
    expect(logSatiri).toContain("kod=gecersiz_cikti");
    expect(logSatiri).toContain("ad=ApiError");
    expect(logSatiri).toContain("http=400");
    expect(logSatiri).not.toContain(ORNEK_GORSEL_BASE64);
    const mesajParcasi = logSatiri.split("mesaj=")[1] ?? "";
    expect(mesajParcasi.length).toBeLessThanOrEqual(200);
    errorSpy.mockRestore();
  });

  it("403 veya 404 hatasında ag yerine gecersiz_cikti döner", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const hata404 = Object.assign(new Error("NOT_FOUND"), {
      name: "ApiError",
      status: 404,
    });
    const modelCagir = vi.fn<ModelCagirici>(async () => {
      throw hata404;
    });

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
      expect(yanit.mesaj).toBe(
        "Şu an ödevi hazırlayamadık, biraz sonra tekrar dener misin?"
      );
    }
    errorSpy.mockRestore();
  });

  it("5xx sunucu hatasında ag döner", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const hata503 = Object.assign(new Error("Service Unavailable"), {
      name: "ApiError",
      status: 503,
    });
    const modelCagir = vi.fn<ModelCagirici>(async () => {
      throw hata503;
    });

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("ag");
    }
    expect(parseYanitiHttpDurumu(yanit)).toBe(502);

    const logSatiri = errorSpy.mock.calls.flat().join(" ");
    expect(logSatiri).toContain("kod=ag");
    expect(logSatiri).toContain("http=503");
    errorSpy.mockRestore();
  });
});

function cokSoruluOdevOlustur(soruSayisi: number, hataliIndeksler: number[] = []) {
  const hataliKume = new Set(hataliIndeksler);
  return {
    surum: 1,
    ders: "matematik",
    sinif: 3,
    baslik: "Çoklu Bölme Kartı",
    sorular: Array.from({ length: soruSayisi }, (_, idx) => {
      const no = idx + 1;
      const bolen = 2;
      const cevap = idx + 3;
      const bolunen = cevap * bolen;
      const govde = hataliKume.has(idx) ? "" : `${bolunen} ÷ ${bolen} = ?`;
      return {
        id: `s-${no}`,
        no,
        tur: "islem",
        govde,
        kontrol: "otomatik",
        cevap_turu: "sayi",
        dogru_cevap: String(cevap),
        mikro_adimlar: [
          {
            yonerge: `Defterine ${bolunen} ÷ ${bolen} yaz ve ikişer ritmik say.`,
            sokratik_ipuclari: [
              `${bolunen} sayısını ikişer gruplara ayırırken nasıl sayarsın?`,
              `Her adımda iki eklediğinde ${bolunen} sayısına yaklaşır mısın?`,
              "Kaç kez ikişer saydığını parmaklarınla kontrol et.",
            ],
          },
        ],
      };
    }),
  };
}

describe("soruKurtar ve soru düzeyinde fail-closed kurtarma (ADR-1b)", () => {
  it("10 soruda 1 sızıntı (deneme 1): tekrar yapmadan tamam döner, o soru çıkarılır, no korunur ve hiçbir ipucu cevabı içermez", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const odev10 = cokSoruluOdevOlustur(10, [3]);
    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(odev10));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(parseYanitiSemasi.safeParse(yanit).success).toBe(true);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect(yanit.atlanan_soru_sayisi).toBe(1);
      expect(yanit.odev.sorular).toHaveLength(9);
      expect(yanit.odev.sorular.some((s) => s.id === "s-4")).toBe(false);
      // Kalan soru no alanlarına dokunulmaz, sıra korunur
      expect(yanit.odev.sorular.map((s) => s.no)).toEqual([
        1, 2, 3, 5, 6, 7, 8, 9, 10,
      ]);
      // Hiçbir ipucu kendi sorusunun cevabını içermez
      for (const soru of yanit.odev.sorular) {
        for (const adim of soru.mikro_adimlar) {
          for (const ipucu of adim.sokratik_ipuclari) {
            expect(cevabiIceriyorMu(ipucu, soru.dogru_cevap!)).toBe(false);
          }
        }
      }
    }

    const warnLog = warnSpy.mock.calls.flat().join(" ");
    expect(warnLog).toContain("[ai/parse] kurtarma deneme=1 atlanan=1 toplam=10");
    expect(warnLog).not.toContain("GIZLI_SIZINTI");

    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("10 soruda 3 sızıntı (%30) deneme 1'de tekrar yapar; deneme 2'de 2 sızıntıyla kurtarıp tamam döner", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const deneme1 = cokSoruluOdevOlustur(10, [0, 4, 8]);
    const deneme2 = cokSoruluOdevOlustur(10, [2, 7]);
    const modelCagir = vi
      .fn<ModelCagirici>()
      .mockResolvedValueOnce(JSON.stringify(deneme1))
      .mockResolvedValueOnce(JSON.stringify(deneme2));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect(yanit.atlanan_soru_sayisi).toBe(2);
      expect(yanit.odev.sorular).toHaveLength(8);
      expect(yanit.odev.sorular.map((s) => s.no)).toEqual([
        1, 2, 4, 5, 6, 7, 9, 10,
      ]);
    }

    const warnLog = warnSpy.mock.calls.flat().join(" ");
    expect(warnLog).toContain("[ai/parse] kurtarma deneme=2 atlanan=2 toplam=10");

    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("deneme 2'de 6/10 sızıntı varsa (kalan < %50) gecersiz_cikti döner", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const deneme1 = cokSoruluOdevOlustur(10, [0, 1, 2]);
    const deneme2 = cokSoruluOdevOlustur(10, [0, 1, 2, 3, 4, 5]);
    const modelCagir = vi
      .fn<ModelCagirici>()
      .mockResolvedValueOnce(JSON.stringify(deneme1))
      .mockResolvedValueOnce(JSON.stringify(deneme2));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
    expect(warnSpy).not.toHaveBeenCalled();

    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("metin.cumleler (üst düzey) veya indekssiz sorular hatasında kurtarma yapılmaz", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const metinHatali = {
      ...cokSoruluOdevOlustur(5),
      ders: "turkce",
      metin: {
        baslik: "Kısa Parça",
        cumleler: [{ no: 2, metin: "Birinci cümle iki ile başlayamaz." }],
      },
    };
    const dogrulama = odevDogrula(metinHatali);
    expect(dogrulama.ok).toBe(false);
    if (!dogrulama.ok) {
      expect(soruKurtar(metinHatali, dogrulama.hatalar)).toBeNull();
    }

    // İndekssiz sorular hatasında da null döner
    expect(
      soruKurtar(cokSoruluOdevOlustur(5), [
        "sorular: Ödevde en fazla 30 soru bulunabilir.",
      ])
    ).toBeNull();

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(metinHatali)
    );
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "turkce" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }

    errorSpy.mockRestore();
  });

  it("tek soruluk ödevde o soru sızıyorsa kurtarma yapılmaz (en az 1 soru kalmalı) ve tekrar sonrası hata döner", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const tekSoruluSizinti = cokSoruluOdevOlustur(1, [0]);
    const dogrulama = odevDogrula(tekSoruluSizinti);
    expect(dogrulama.ok).toBe(false);
    if (!dogrulama.ok) {
      expect(soruKurtar(tekSoruluSizinti, dogrulama.hatalar)).toBeNull();
    }

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(tekSoruluSizinti)
    );
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
    expect(warnSpy).not.toHaveBeenCalled();

    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });
});

describe("geminiIstemciOlustur — Vertex SDK sarmalayıcı", () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
    mockGoogleGenAIConstructor.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("Vertex seçenekleriyle istemci kurar ve inlineData + JSON şeması gönderir", async () => {
    mockGenerateContent.mockResolvedValueOnce({ text: '{"ok":true}' });

    const cagir = geminiIstemciOlustur({
      proje: "test-proj",
      konum: "global",
      model: VARSAYILAN_MODEL,
    });

    const sonuc = await cagir({
      gorsel: ORNEK_GORSEL,
      mimeTipi: "image/jpeg",
      sistemTalimati: SISTEM_TALIMATI,
      kullaniciIstemi: "Test istemi",
      cevapSemasi: { type: "object" },
    });

    expect(sonuc).toBe('{"ok":true}');
    expect(mockGoogleGenAIConstructor).toHaveBeenCalledWith({
      vertexai: true,
      project: "test-proj",
      location: "global",
    });
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);

    const arg = mockGenerateContent.mock.calls[0]?.[0];
    expect(arg.model).toBe(VARSAYILAN_MODEL);
    expect(arg.config.responseMimeType).toBe("application/json");
    expect(arg.config.responseJsonSchema).toEqual({ type: "object" });
    expect(arg.config.temperature).toBeLessThanOrEqual(0.3);
    expect(arg.contents[0]).toEqual({
      inlineData: {
        data: ORNEK_GORSEL_BASE64,
        mimeType: "image/jpeg",
      },
    });
  });

  it("yalnız ilk model 404 veya 403 verirse yedek modele geçer", async () => {
    mockGenerateContent
      .mockRejectedValueOnce(Object.assign(new Error("NOT_FOUND"), { status: 404 }))
      .mockResolvedValueOnce({ text: '{"yedek":true}' });

    const cagir = geminiIstemciOlustur({
      proje: "test-proj",
      model: "gemini-3.8-flash",
      yedekModel: "gemini-3-flash-preview",
    });

    const sonuc = await cagir({
      gorsel: ORNEK_GORSEL,
      mimeTipi: "image/jpeg",
      sistemTalimati: SISTEM_TALIMATI,
      kullaniciIstemi: "Test",
      cevapSemasi: { type: "object" },
    });

    expect(sonuc).toBe('{"yedek":true}');
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(mockGenerateContent.mock.calls[0]?.[0]?.model).toBe("gemini-3.8-flash");
    expect(mockGenerateContent.mock.calls[1]?.[0]?.model).toBe(
      "gemini-3-flash-preview"
    );
  });

  it("429 hatasında yedek modele geçmez, hatayı doğrudan iletir", async () => {
    mockGenerateContent.mockRejectedValueOnce(
      Object.assign(new Error("RESOURCE_EXHAUSTED"), { status: 429 })
    );

    const cagir = geminiIstemciOlustur({
      proje: "test-proj",
      model: "gemini-3.8-flash",
      yedekModel: "gemini-3-flash-preview",
    });

    await expect(
      cagir({
        gorsel: ORNEK_GORSEL,
        mimeTipi: "image/jpeg",
        sistemTalimati: SISTEM_TALIMATI,
        kullaniciIstemi: "Test",
        cevapSemasi: { type: "object" },
      })
    ).rejects.toThrow("RESOURCE_EXHAUSTED");

    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });
});

describe("serviceAccountKimligiOku & vertexIstemciOlustur", () => {
  const eskiSaJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;

  beforeEach(() => {
    mockGoogleGenAIConstructor.mockReset();
    delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  });

  afterEach(() => {
    if (eskiSaJson === undefined) {
      delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    } else {
      process.env.GOOGLE_SERVICE_ACCOUNT_JSON = eskiSaJson;
    }
    vi.restoreAllMocks();
  });

  it("GOOGLE_SERVICE_ACCOUNT_JSON tanımsız veya boşsa googleAuthOptions eklemez", () => {
    expect(serviceAccountKimligiOku(undefined)).toBeUndefined();
    expect(serviceAccountKimligiOku("   ")).toBeUndefined();

    vertexIstemciOlustur("test-proj", "global");
    expect(mockGoogleGenAIConstructor).toHaveBeenCalledWith({
      vertexai: true,
      project: "test-proj",
      location: "global",
    });
  });

  it("ham JSON kimliğini okur, kaçışlı yeni satırları düzeltir ve project_id yedeğini kullanır", () => {
    const hamJson = JSON.stringify({
      type: "service_account",
      project_id: "sa-proj-123",
      client_email: "bot@sa-proj-123.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n",
    });
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON = hamJson;

    vertexIstemciOlustur(undefined, "global");

    expect(mockGoogleGenAIConstructor).toHaveBeenCalledWith({
      vertexai: true,
      project: "sa-proj-123",
      location: "global",
      googleAuthOptions: {
        credentials: expect.objectContaining({
          client_email: "bot@sa-proj-123.iam.gserviceaccount.com",
          private_key:
            "-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n",
          project_id: "sa-proj-123",
        }),
      },
    });
  });

  it("base64 kodlu service account JSON kimliğini çözer ve GoogleGenAI'a geçirir", () => {
    const ornek = {
      project_id: "b64-proj",
      client_email: "sa@b64-proj.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\nXYZ\n-----END PRIVATE KEY-----\n",
    };
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON = Buffer.from(
      JSON.stringify(ornek),
      "utf8"
    ).toString("base64");

    vertexIstemciOlustur("acik-proje", "us-central1");

    expect(mockGoogleGenAIConstructor).toHaveBeenCalledWith({
      vertexai: true,
      project: "acik-proje",
      location: "us-central1",
      googleAuthOptions: {
        credentials: expect.objectContaining({
          client_email: "sa@b64-proj.iam.gserviceaccount.com",
          private_key:
            "-----BEGIN PRIVATE KEY-----\nXYZ\n-----END PRIVATE KEY-----\n",
        }),
      },
    });
  });

  it("negatif: bozuk JSON veya geçersiz base64 değerinde gizli metni sızdırmadan hata fırlatır", () => {
    const gizliDeger = "bozuk-gizli-deger-12345";
    expect(() => serviceAccountKimligiOku(gizliDeger)).toThrow(
      /GOOGLE_SERVICE_ACCOUNT_JSON/
    );
    try {
      serviceAccountKimligiOku(gizliDeger);
    } catch (err) {
      expect((err as Error).message).not.toContain(gizliDeger);
    }
  });

  it("negatif: client_email veya private_key eksikse hata fırlatır", () => {
    expect(() =>
      serviceAccountKimligiOku(JSON.stringify({ project_id: "p1" }))
    ).toThrow(/client_email ve private_key/);

    expect(() =>
      serviceAccountKimligiOku(
        JSON.stringify({ client_email: "a@b.com", private_key: "  " })
      )
    ).toThrow(/client_email ve private_key/);
  });
});
