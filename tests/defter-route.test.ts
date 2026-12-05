// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cevabiIceriyorMu } from "@/lib/metin";
import type { ModelCagirici } from "@/lib/ai/gemini";
import type { DefterMetinCagirici } from "@/lib/ai/defter";

const {
  mockModelCagir,
  mockGeminiIstemciOlustur,
  mockMetinModelCagir,
  mockDefterMetinIstemciOlustur,
} = vi.hoisted(() => {
  const modelCagir = vi.fn<ModelCagirici>();
  const istemciOlustur = vi.fn(() => modelCagir);
  const metinModelCagir = vi.fn<DefterMetinCagirici>();
  const metinIstemciOlustur = vi.fn(() => metinModelCagir);
  return {
    mockModelCagir: modelCagir,
    mockGeminiIstemciOlustur: istemciOlustur,
    mockMetinModelCagir: metinModelCagir,
    mockDefterMetinIstemciOlustur: metinIstemciOlustur,
  };
});

vi.mock("@/lib/ai/gemini", async () => {
  const gercek =
    await vi.importActual<typeof import("@/lib/ai/gemini")>(
      "@/lib/ai/gemini"
    );
  return {
    ...gercek,
    geminiIstemciOlustur: mockGeminiIstemciOlustur,
  };
});

vi.mock("@/lib/ai/defter", async () => {
  const gercek =
    await vi.importActual<typeof import("@/lib/ai/defter")>(
      "@/lib/ai/defter"
    );
  return {
    ...gercek,
    defterMetinIstemciOlustur: mockDefterMetinIstemciOlustur,
  };
});

import { POST } from "@/app/api/defter/route";

const ORNEK_SORU = {
  govde: "48 + 37 işleminin sonucu kaçtır?",
  dogru_cevap: "85",
  ara_degerler: ["15", "70"],
};

function istekOlustur(parcalar: {
  gorsel?: File;
  cevap?: string;
  soru?: string;
}): Request {
  const form = new FormData();
  if (parcalar.gorsel) {
    form.append("gorsel", parcalar.gorsel);
  }
  if (parcalar.cevap !== undefined) {
    form.append("cevap", parcalar.cevap);
  }
  if (parcalar.soru !== undefined) {
    form.append("soru", parcalar.soru);
  }
  return new Request("http://localhost/api/defter", {
    method: "POST",
    body: form,
  });
}

describe("POST /api/defter", () => {
  const oncekiDemoModu = process.env.DEMO_MODE;

  beforeEach(() => {
    delete process.env.DEMO_MODE;
    mockModelCagir.mockReset();
    mockGeminiIstemciOlustur.mockClear();
    mockMetinModelCagir.mockReset();
    mockDefterMetinIstemciOlustur.mockClear();
  });

  afterEach(() => {
    if (oncekiDemoModu === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = oncekiDemoModu;
    }
    vi.restoreAllMocks();
  });

  it("gif görsel gönderildiğinde 400 gecersiz_istek döndürür", async () => {
    const gifDosya = new File([new Uint8Array([71, 73, 70])], "defter.gif", {
      type: "image/gif",
    });
    const res = await POST(
      istekOlustur({
        gorsel: gifDosya,
        soru: JSON.stringify(ORNEK_SORU),
      })
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_istek");
    expect(mockGeminiIstemciOlustur).not.toHaveBeenCalled();
  });

  it("soru alanı eksik olduğunda 400 gecersiz_istek döndürür", async () => {
    const jpgDosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
      type: "image/jpeg",
    });
    const res = await POST(istekOlustur({ gorsel: jpgDosya }));

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_istek");
    expect(mockGeminiIstemciOlustur).not.toHaveBeenCalled();
  });

  it("soru şemaya uymadığında 400 gecersiz_istek döndürür", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const jpgDosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
      type: "image/jpeg",
    });
    const res = await POST(
      istekOlustur({
        gorsel: jpgDosya,
        soru: JSON.stringify({ govde: "   " }),
      })
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_istek");
  });

  it("dogru_cevap olmadan istek 200 döner ve model tamam dediğinde tamam iletir", async () => {
    const tamamYaniti = {
      durum: "tamam" as const,
      adim_aciklamasi: "",
      sokratik_soru: "",
      tesvik: "Harika, hepsini doğru buldun!",
    };
    mockModelCagir.mockResolvedValue(JSON.stringify(tamamYaniti));

    const jpgDosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
      type: "image/jpeg",
    });
    const res = await POST(
      istekOlustur({
        gorsel: jpgDosya,
        soru: JSON.stringify({
          govde: '"Hava sıcak, ama su oldukça soğuktu." cümlesindeki zıt anlamlı kelimeleri yuvarlak içine al.',
        }),
      })
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      tamam: true,
      yanit: tamamYaniti,
    });
    expect(mockModelCagir).toHaveBeenCalledTimes(1);
  });

  it("secenekler 7 öğe olduğunda 400 gecersiz_istek döndürür", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const jpgDosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
      type: "image/jpeg",
    });
    const res = await POST(
      istekOlustur({
        gorsel: jpgDosya,
        soru: JSON.stringify({
          govde: "Doğru olanı işaretle.",
          secenekler: ["A", "B", "C", "D", "E", "F", "G"],
        }),
      })
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_istek");
    expect(mockGeminiIstemciOlustur).not.toHaveBeenCalled();
  });

  it("DEMO_MODE=true iken sabit yanıt döndürür ve modeli çağırmaz", async () => {
    process.env.DEMO_MODE = "true";
    const jpgDosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
      type: "image/jpeg",
    });
    const res = await POST(
      istekOlustur({
        gorsel: jpgDosya,
        soru: JSON.stringify(ORNEK_SORU),
      })
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.tamam).toBe(true);
    expect(body.yanit.durum).toBe("hata_bulundu");
    expect(body.yanit.sokratik_soru.endsWith("?")).toBe(true);

    for (const yasakli of [
      ORNEK_SORU.dogru_cevap,
      ...ORNEK_SORU.ara_degerler,
    ]) {
      expect(cevabiIceriyorMu(body.yanit.adim_aciklamasi, yasakli)).toBe(false);
      expect(cevabiIceriyorMu(body.yanit.sokratik_soru, yasakli)).toBe(false);
      expect(cevabiIceriyorMu(body.yanit.tesvik, yasakli)).toBe(false);
    }

    expect(mockGeminiIstemciOlustur).not.toHaveBeenCalled();
    expect(mockModelCagir).not.toHaveBeenCalled();
  });

  it("model geçersiz çıktı ürettiğinde 502 gecersiz_cikti döndürür", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockModelCagir.mockResolvedValue("bozuk json");

    const pngDosya = new File([new Uint8Array([1, 2, 3])], "defter.png", {
      type: "image/png",
    });
    const res = await POST(
      istekOlustur({
        gorsel: pngDosya,
        soru: JSON.stringify(ORNEK_SORU),
      })
    );

    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_cikti");
    expect(mockModelCagir).toHaveBeenCalledTimes(2);
  });

  it("model kota hatası verdiğinde 503 kota döndürür", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockModelCagir.mockRejectedValue({
      status: 429,
      message: "RESOURCE_EXHAUSTED",
    });

    const webpDosya = new File([new Uint8Array([1, 2, 3])], "defter.webp", {
      type: "image/webp",
    });
    const res = await POST(
      istekOlustur({
        gorsel: webpDosya,
        soru: JSON.stringify(ORNEK_SORU),
      })
    );

    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("kota");
  });

  it("cevap='yaşlı genç' gönderildiğinde 200 tamam döndürür ve istemde cevabı ayrı blokta iletir", async () => {
    const tamamYaniti = {
      durum: "tamam" as const,
      adim_aciklamasi: "",
      sokratik_soru: "",
      tesvik: "Harika, ikisini de doğru buldun!",
    };
    mockMetinModelCagir.mockResolvedValue(JSON.stringify(tamamYaniti));

    const res = await POST(
      istekOlustur({
        cevap: "yaşlı genç",
        soru: JSON.stringify({
          govde:
            "'Yaşlı adam, genç torununa masal anlattı.' cümlesindeki zıt anlamlı iki kelimeyi bul.",
        }),
      })
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      tamam: true,
      yanit: tamamYaniti,
    });
    expect(mockGeminiIstemciOlustur).not.toHaveBeenCalled();
    expect(mockDefterMetinIstemciOlustur).toHaveBeenCalledWith({
      zamanAsimiMs: 15_000,
    });
    expect(mockMetinModelCagir).toHaveBeenCalledTimes(1);
    const ilkIstek = mockMetinModelCagir.mock.calls[0][0];
    expect(ilkIstek.kullaniciIstemi).toContain(
      "Çocuğun yazdığı cevap:\n```\nyaşlı genç\n```"
    );
    expect(ilkIstek.zamanAsimiMs).toBe(15_000);
  });

  it("cevap ve gorsel birlikte gönderildiğinde 400 gecersiz_istek döndürür", async () => {
    const jpgDosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
      type: "image/jpeg",
    });
    const res = await POST(
      istekOlustur({
        gorsel: jpgDosya,
        cevap: "yaşlı genç",
        soru: JSON.stringify(ORNEK_SORU),
      })
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_istek");
    expect(mockGeminiIstemciOlustur).not.toHaveBeenCalled();
    expect(mockDefterMetinIstemciOlustur).not.toHaveBeenCalled();
  });

  it("gorsel ve cevap ikisi de yoksa 400 gecersiz_istek döndürür", async () => {
    const res = await POST(
      istekOlustur({
        soru: JSON.stringify(ORNEK_SORU),
      })
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_istek");
    expect(mockGeminiIstemciOlustur).not.toHaveBeenCalled();
    expect(mockDefterMetinIstemciOlustur).not.toHaveBeenCalled();
  });

  it("cevap 201 karakter olduğunda 400 gecersiz_istek döndürür", async () => {
    const res = await POST(
      istekOlustur({
        cevap: "a".repeat(201),
        soru: JSON.stringify(ORNEK_SORU),
      })
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_istek");
    expect(mockDefterMetinIstemciOlustur).not.toHaveBeenCalled();
  });

  it("cevap boşluklardan oluştuğunda 400 gecersiz_istek döndürür", async () => {
    const res = await POST(
      istekOlustur({
        cevap: "   ",
        soru: JSON.stringify(ORNEK_SORU),
      })
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_istek");
    expect(mockDefterMetinIstemciOlustur).not.toHaveBeenCalled();
  });

  it("yanıt tırnak içindeki kelimeyi (yaşlı) içerdiğinde tekrar dener ve 502 gecersiz_cikti döndürür", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockMetinModelCagir.mockResolvedValue(
      JSON.stringify({
        durum: "tamam",
        adim_aciklamasi: "",
        sokratik_soru: "",
        tesvik: "Harika, yaşlı kelimesini doğru buldun!",
      })
    );

    const res = await POST(
      istekOlustur({
        cevap: "yaşlı genç",
        soru: JSON.stringify({
          govde:
            "'Yaşlı adam, genç torununa masal anlattı.' cümlesindeki zıt anlamlı iki kelimeyi bul.",
        }),
      })
    );

    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.tamam).toBe(false);
    expect(body.kod).toBe("gecersiz_cikti");
    expect(mockMetinModelCagir).toHaveBeenCalledTimes(2);
  });

  it("DEMO_MODE=true iken yazılı cevapta sabit yanıt döndürür ve modeli çağırmaz", async () => {
    process.env.DEMO_MODE = "true";
    const res = await POST(
      istekOlustur({
        cevap: "yaşlı genç",
        soru: JSON.stringify({
          govde:
            "'Yaşlı adam, genç torununa masal anlattı.' cümlesindeki zıt anlamlı iki kelimeyi bul.",
        }),
      })
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.tamam).toBe(true);
    expect(body.yanit.durum).toBe("tamam");
    expect(mockDefterMetinIstemciOlustur).not.toHaveBeenCalled();
    expect(mockMetinModelCagir).not.toHaveBeenCalled();
  });
});
