// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseYanitiSemasi } from "@/lib/schema";
import { POST } from "@/app/api/parse/route";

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

function formIstegiOlustur(alanlar: {
  foto?: File;
  ders?: string;
}): Request {
  const form = new FormData();
  if (alanlar.foto) {
    form.set("foto", alanlar.foto);
  }
  if (alanlar.ders) {
    form.set("ders", alanlar.ders);
  }
  return new Request("http://localhost/api/parse", {
    method: "POST",
    body: form,
  });
}

describe("POST /api/parse", () => {
  const oncekiDemoMode = process.env.DEMO_MODE;

  beforeEach(() => {
    process.env.DEMO_MODE = "false";
    mockGenerateContent.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    if (oncekiDemoMode === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = oncekiDemoMode;
    }
    vi.restoreAllMocks();
  });

  it("foto alanı yoksa 400 ve geçerli hata JSON'u döner", async () => {
    const res = await POST(formIstegiOlustur({ ders: "matematik" }));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(parseYanitiSemasi.safeParse(body).success).toBe(true);
    expect(body.durum).toBe("hata");
    expect(body.mesaj).toContain("fotoğrafı seç");
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it("desteklenmeyen MIME türünde (text/plain) 400 döner", async () => {
    const dosya = new File(["merhaba"], "not.txt", { type: "text/plain" });
    const res = await POST(formIstegiOlustur({ foto: dosya }));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(parseYanitiSemasi.safeParse(body).success).toBe(true);
    expect(body.durum).toBe("hata");
    expect(body.mesaj).toContain("JPG, PNG veya WEBP");
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it("6 MB'tan büyük (7 MB) dosyada 400 döner", async () => {
    const yediMb = new Uint8Array(7 * 1024 * 1024);
    const dosya = new File([yediMb], "buyuk.jpg", { type: "image/jpeg" });
    const res = await POST(formIstegiOlustur({ foto: dosya }));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(parseYanitiSemasi.safeParse(body).success).toBe(true);
    expect(body.durum).toBe("hata");
    expect(body.mesaj).toContain("6 MB");
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it("DEMO_MODE=true iken SDK çağırmadan matematik fixture döner", async () => {
    process.env.DEMO_MODE = "true";
    const gorselBayt = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const gorselBase64 = Buffer.from(gorselBayt).toString("base64");
    const dosya = new File([gorselBayt], "odev.jpg", { type: "image/jpeg" });

    const res = await POST(formIstegiOlustur({ foto: dosya, ders: "otomatik" }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(parseYanitiSemasi.safeParse(body).success).toBe(true);
    expect(body.durum).toBe("tamam");
    expect(body.odev.ders).toBe("matematik");
    expect(mockGenerateContent).not.toHaveBeenCalled();
    expect(JSON.stringify(body)).not.toContain(gorselBase64);
  });

  it("DEMO_MODE=true ve ders=turkce iken SDK çağırmadan Türkçe fixture döner", async () => {
    process.env.DEMO_MODE = "true";
    const dosya = new File([new Uint8Array([1, 2, 3, 4])], "turkce.png", {
      type: "image/png",
    });

    const res = await POST(formIstegiOlustur({ foto: dosya, ders: "turkce" }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(parseYanitiSemasi.safeParse(body).success).toBe(true);
    expect(body.durum).toBe("tamam");
    expect(body.odev.ders).toBe("turkce");
    expect(body.odev.metin).toBeDefined();
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it("canlı modda model çıktısı geçerliyse 200 döner ve görsel baytı/base64 içermez", async () => {
    const gorselBayt = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a]);
    const gorselBase64 = Buffer.from(gorselBayt).toString("base64");
    const dosya = new File([gorselBayt], "sayfa.png", { type: "image/png" });

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        surum: 1,
        ders: "matematik",
        sinif: 3,
        baslik: "Toplama Kartı",
        sorular: [
          {
            id: "q-1",
            no: 1,
            tur: "islem",
            govde: "12 + 7 = ?",
            kontrol: "otomatik",
            cevap_turu: "sayi",
            dogru_cevap: "19",
            mikro_adimlar: [
              {
                yonerge: "12'nin üzerine 7 tane birer say.",
                sokratik_ipuclari: [
                  "12'ye önce 5 eklersen hangi sayıya ulaşırsın?",
                  "17'ye kaç tane daha eklemen gerekir?",
                  "17'den iki adım ileri saydığında hangi sayıya gelirsin?",
                ],
              },
            ],
          },
        ],
      }),
    });

    const res = await POST(formIstegiOlustur({ foto: dosya, ders: "matematik" }));
    const text = await res.text();
    const body = JSON.parse(text);

    expect(res.status).toBe(200);
    expect(parseYanitiSemasi.safeParse(body).success).toBe(true);
    expect(body.durum).toBe("tamam");
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    expect(text).not.toContain(gorselBase64);
  });

  it("model 429 fırlattığında 429 kota yanıtı döner ve görsel loglanmaz", async () => {
    const gorselBayt = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0xaa, 0xbb]);
    const gorselBase64 = Buffer.from(gorselBayt).toString("base64");
    const dosya = new File([gorselBayt], "sayfa.webp", { type: "image/webp" });

    mockGenerateContent.mockRejectedValueOnce(
      Object.assign(new Error("RESOURCE_EXHAUSTED"), { status: 429 })
    );

    const res = await POST(formIstegiOlustur({ foto: dosya }));
    const text = await res.text();
    const body = JSON.parse(text);

    expect(res.status).toBe(429);
    expect(parseYanitiSemasi.safeParse(body).success).toBe(true);
    expect(body.durum).toBe("hata");
    expect(body.kod).toBe("kota");
    expect(text).not.toContain(gorselBase64);

    const errorCalls = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(errorCalls).not.toContain(gorselBase64);
  });

  it("model 400 INVALID_ARGUMENT fırlattığında 422 gecersiz_cikti döner ve logda base64 bulunmaz", async () => {
    const gorselBayt = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0xcc, 0xdd]);
    const gorselBase64 = Buffer.from(gorselBayt).toString("base64");
    const dosya = new File([gorselBayt], "sayfa.webp", { type: "image/webp" });

    mockGenerateContent.mockRejectedValueOnce(
      Object.assign(
        new Error(`INVALID_ARGUMENT: data:image/webp;base64,${gorselBase64}`),
        { name: "ApiError", status: 400 }
      )
    );

    const res = await POST(formIstegiOlustur({ foto: dosya }));
    const text = await res.text();
    const body = JSON.parse(text);

    expect(res.status).toBe(422);
    expect(parseYanitiSemasi.safeParse(body).success).toBe(true);
    expect(body.durum).toBe("hata");
    expect(body.kod).toBe("gecersiz_cikti");
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    expect(text).not.toContain(gorselBase64);

    const errorCalls = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(errorCalls).toContain("kod=gecersiz_cikti");
    expect(errorCalls).toContain("http=400");
    expect(errorCalls).not.toContain(gorselBase64);
  });
});
