import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { odevJsonSemasi, parseYanitiSemasi } from "@/lib/schema";
import {
  DOGRU_CEVAP_TEKRAR_UYARISI,
  SISTEM_TALIMATI,
  kullaniciIstemiOlustur,
} from "@/lib/ai/istem";
import {
  VARSAYILAN_MODEL,
  VARSAYILAN_ZAMAN_ASIMI_MS,
  geminiIstemciOlustur,
  type ModelCagirici,
} from "@/lib/ai/gemini";
import {
  parseOdev,
  parseYanitiHttpDurumu,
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
    expect(SISTEM_TALIMATI).toContain("2–4. sınıf");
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

  it("otomatik soruda dogru_cevap eksikse 2. çağrı özel uyarıyı içerir; 2. kez de eksikse gecersiz_cikti döner", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const eksikCevapli = gecerliOdevNesnesi();
    delete (eksikCevapli.sorular[0] as { dogru_cevap?: string }).dogru_cevap;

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

  it("ipucu doğru cevabı içeriyorsa şema reddeder; iki kez tekrarlanırsa gecersiz_cikti döner", async () => {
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

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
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

    // Tekil ipucu sızıntısında tam yolun yazıldığını ve ipucu içeriğinin sızmadığını ayrıca doğrula
    const errorSpy2 = vi.spyOn(console, "error").mockImplementation(() => {});
    const sadeceSizinti = gecerliOdevNesnesi();
    sadeceSizinti.sorular[0].mikro_adimlar[0].sokratik_ipuclari[1] =
      "Gizli ipucu: cevap 4 olmalı";
    const modelCagir2 = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(sadeceSizinti)
    );

    await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir: modelCagir2 }
    );

    const log2 = errorSpy2.mock.calls.flat().join(" ");
    expect(log2).toContain("sorular.0.mikro_adimlar.0.sokratik_ipuclari.1");
    expect(log2).not.toContain("Gizli ipucu");
    expect(log2).not.toContain("olmalı");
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
