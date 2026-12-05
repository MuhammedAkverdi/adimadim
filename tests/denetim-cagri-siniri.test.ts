import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { geminiIstemciOlustur } from "@/lib/ai/gemini";
import { parseOdev } from "@/lib/ai/parse";

const mockGenerateContent = vi.fn();

vi.mock("@google/genai", () => {
  return {
    GoogleGenAI: class MockGoogleGenAI {
      models = {
        generateContent: mockGenerateContent,
      };
    },
  };
});

const ORNEK_GORSEL = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x10, 0x20]);

function gecerliOdevJson(): string {
  return JSON.stringify({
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
  });
}

describe("Denetim — istek başına en fazla 2 model çağrısı ve yedek model hafızası", () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ana model 404, yedek geçersiz JSON, tekrar → toplam çağrı tam 2, sonuç gecersiz_cikti", async () => {
    mockGenerateContent
      .mockRejectedValueOnce(
        Object.assign(new Error("NOT_FOUND"), { status: 404 })
      )
      .mockResolvedValueOnce({ text: "{gecersiz-json" })
      .mockResolvedValueOnce({ text: gecerliOdevJson() });

    const modelCagir = geminiIstemciOlustur({
      proje: "test-proj",
      model: "gemini-3.8-flash",
      yedekModel: "gemini-3-flash-preview",
    });

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(mockGenerateContent.mock.calls[0]?.[0]?.model).toBe(
      "gemini-3.8-flash"
    );
    expect(mockGenerateContent.mock.calls[1]?.[0]?.model).toBe(
      "gemini-3-flash-preview"
    );
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
  });

  it("ana model 404 + yedek geçerli → toplam çağrı ≤ 2, sonuç tamam", async () => {
    mockGenerateContent
      .mockRejectedValueOnce(
        Object.assign(new Error("NOT_FOUND"), { status: 404 })
      )
      .mockResolvedValueOnce({ text: gecerliOdevJson() });

    const modelCagir = geminiIstemciOlustur({
      proje: "test-proj",
      model: "gemini-3.8-flash",
      yedekModel: "gemini-3-flash-preview",
    });

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(mockGenerateContent.mock.calls.length).toBeLessThanOrEqual(2);
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("tamam");
  });

  it("ana model 403 + yedek de hata → toplam çağrı 2, sonuç gecersiz_cikti, başka çağrı yok", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    mockGenerateContent
      .mockRejectedValueOnce(
        Object.assign(new Error("PERMISSION_DENIED"), { status: 403 })
      )
      .mockRejectedValueOnce(new Error("Yedek model başarısız"));

    const modelCagir = geminiIstemciOlustur({
      proje: "test-proj",
      model: "gemini-3.8-flash",
      yedekModel: "gemini-3-flash-preview",
    });

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
    errorSpy.mockRestore();
  });

  it("yedeğe geçildiyse aynı istemcide sonraki çağrı ana modeli tekrar denemez, yedekle devam eder", async () => {
    mockGenerateContent
      .mockRejectedValueOnce(
        Object.assign(new Error("NOT_FOUND"), { status: 404 })
      )
      .mockResolvedValueOnce({ text: '{"ilk":true}' })
      .mockResolvedValueOnce({ text: '{"ikinci":true}' });

    const cagir = geminiIstemciOlustur({
      proje: "test-proj",
      model: "gemini-3.8-flash",
      yedekModel: "gemini-3-flash-preview",
      maksCagri: 3,
    });

    const girdi = {
      gorsel: ORNEK_GORSEL,
      mimeTipi: "image/jpeg",
      sistemTalimati: "Sistem",
      kullaniciIstemi: "İstem",
      cevapSemasi: { type: "object" },
    };

    expect(await cagir(girdi)).toBe('{"ilk":true}');
    expect(await cagir(girdi)).toBe('{"ikinci":true}');
    expect(mockGenerateContent).toHaveBeenCalledTimes(3);
    expect(mockGenerateContent.mock.calls.map((c) => c[0]?.model)).toEqual([
      "gemini-3.8-flash",
      "gemini-3-flash-preview",
      "gemini-3-flash-preview",
    ]);
  });
});
