// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SABIT_KONU_DISI_YANITI,
  SABIT_UZUNTU_YANITI,
} from "@/lib/ai/guvenlik";
import { DEMO_IPUCU_YANITI, MAKS_IPUCU_GOVDE_BAYT } from "@/lib/ai/ipucu";

const { sahteModelCagir, sahteIstemciOlustur } = vi.hoisted(() => {
  const modelCagir = vi.fn();
  const istemciOlustur = vi.fn(() => modelCagir);
  return {
    sahteModelCagir: modelCagir,
    sahteIstemciOlustur: istemciOlustur,
  };
});

vi.mock("@/lib/ai/ipucu", async () => {
  const gercek = await vi.importActual<typeof import("@/lib/ai/ipucu")>(
    "@/lib/ai/ipucu"
  );
  return {
    ...gercek,
    geminiMetinIstemciOlustur: sahteIstemciOlustur,
  };
});

import { POST } from "@/app/api/ipucu/route";

function jsonIstegi(govde: unknown): Request {
  return new Request("http://localhost/api/ipucu", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof govde === "string" ? govde : JSON.stringify(govde),
  });
}

describe("POST /api/ipucu", () => {
  const eskiDemoModu = process.env.DEMO_MODE;

  afterEach(() => {
    if (eskiDemoModu === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = eskiDemoModu;
    }
    sahteModelCagir.mockReset();
    sahteIstemciOlustur.mockClear();
  });

  it("DEMO_MODE=true iken modeli çağırmadan sabit güvenli yanıt döndürür", async () => {
    process.env.DEMO_MODE = "true";

    const yanit = await POST(
      jsonIstegi({
        soru: {
          govde: "18 + 7 kaç eder?",
          dogru_cevap: "25",
        },
        cocugunCevabi: "24",
      })
    );

    expect(yanit.status).toBe(200);
    const veri = await yanit.json();
    expect(veri).toEqual({
      tamam: true,
      yanit: DEMO_IPUCU_YANITI.yanit,
      yanilgi_turu: DEMO_IPUCU_YANITI.yanilgi_turu,
    });
    expect(sahteIstemciOlustur).not.toHaveBeenCalled();
    expect(sahteModelCagir).not.toHaveBeenCalled();
  });

  it("iki girdi de boşsa 400 gecersiz_istek döndürür", async () => {
    delete process.env.DEMO_MODE;

    const yanit = await POST(
      jsonIstegi({
        soru: {
          govde: "18 + 7 kaç eder?",
          dogru_cevap: "25",
        },
        cocugunCevabi: "",
        cocugunAnlattigi: "   ",
      })
    );

    expect(yanit.status).toBe(400);
    const veri = await yanit.json();
    expect(veri.tamam).toBe(false);
    expect(veri.kod).toBe("gecersiz_istek");
    expect(sahteModelCagir).not.toHaveBeenCalled();
  });

  it("8 KB üstü gövdeyi 400 gecersiz_istek ile reddeder", async () => {
    delete process.env.DEMO_MODE;

    const buyukMetin = "a".repeat(MAKS_IPUCU_GOVDE_BAYT + 128);
    const yanit = await POST(
      jsonIstegi({
        soru: {
          govde: buyukMetin,
          dogru_cevap: "25",
        },
        cocugunCevabi: "24",
      })
    );

    expect(yanit.status).toBe(400);
    const veri = await yanit.json();
    expect(veri.tamam).toBe(false);
    expect(veri.kod).toBe("gecersiz_istek");
    expect(sahteModelCagir).not.toHaveBeenCalled();
  });

  it("geçersiz model çıktısında 502 gecersiz_cikti döndürür", async () => {
    delete process.env.DEMO_MODE;
    sahteModelCagir.mockResolvedValue(
      JSON.stringify({
        yanit: "Doğru cevap 25 olur.",
        yanilgi_turu: "islem",
      })
    );

    const yanit = await POST(
      jsonIstegi({
        soru: {
          govde: "18 + 7 kaç eder?",
          dogru_cevap: "25",
        },
        cocugunCevabi: "24",
      })
    );

    expect(yanit.status).toBe(502);
    const veri = await yanit.json();
    expect(veri.tamam).toBe(false);
    expect(veri.kod).toBe("gecersiz_cikti");
    expect(sahteModelCagir).toHaveBeenCalledTimes(2);
  });

  it("ağ hatasında 503 ag döndürür ve çocuğun metnini loglamaz", async () => {
    delete process.env.DEMO_MODE;
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const gizliAnlatim = "GIZLI_COCUK_ANLATIMI_4455";
    sahteModelCagir.mockRejectedValue(new Error("ECONNRESET"));

    try {
      const yanit = await POST(
        jsonIstegi({
          soru: {
            govde: "18 + 7 kaç eder?",
            dogru_cevap: "25",
          },
          cocugunAnlattigi: gizliAnlatim,
        })
      );

      expect(yanit.status).toBe(503);
      const veri = await yanit.json();
      expect(veri.tamam).toBe(false);
      expect(veri.kod).toBe("ag");

      const tumLoglar = errorSpy.mock.calls.flat().join(" ");
      expect(tumLoglar).not.toContain(gizliAnlatim);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("üzücü cocugunAnlattigi mesajında modeli çağırmadan sabit veli yönlendirmesi döndürür", async () => {
    delete process.env.DEMO_MODE;
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const gizliMesaj = "çok mutsuzum GIZLI_ROTA_99";

    try {
      const yanit = await POST(
        jsonIstegi({
          soru: {
            govde: "18 + 7 kaç eder?",
            dogru_cevap: "25",
          },
          cocugunAnlattigi: gizliMesaj,
        })
      );

      expect(yanit.status).toBe(200);
      const veri = await yanit.json();
      expect(veri).toEqual({
        tamam: true,
        yanit: SABIT_UZUNTU_YANITI,
        yonlendirme: "veli",
      });
      expect(sahteIstemciOlustur).not.toHaveBeenCalled();
      expect(sahteModelCagir).not.toHaveBeenCalled();

      const tumLoglar = infoSpy.mock.calls.flat().join(" ");
      expect(tumLoglar).toContain("guvenlik=uzuntu");
      expect(tumLoglar).not.toContain(gizliMesaj);
    } finally {
      infoSpy.mockRestore();
    }
  });

  it("model konu_disi döndürdüğünde 200 ile sabit konu dışı yanıtı döndürür", async () => {
    delete process.env.DEMO_MODE;
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    sahteModelCagir.mockResolvedValue(
      JSON.stringify({
        konu: "konu_disi",
        yanit: "Futbol çok güzel bir oyundur.",
        yanilgi_turu: "belirsiz",
      })
    );

    try {
      const yanit = await POST(
        jsonIstegi({
          soru: {
            govde: "18 + 7 kaç eder?",
            dogru_cevap: "25",
          },
          cocugunAnlattigi: "En sevdiğin futbol takımı hangisi?",
        })
      );

      expect(yanit.status).toBe(200);
      const veri = await yanit.json();
      expect(veri).toEqual({
        tamam: true,
        yanit: SABIT_KONU_DISI_YANITI,
        yonlendirme: "veli",
      });
      expect(sahteModelCagir).toHaveBeenCalledTimes(1);
    } finally {
      infoSpy.mockRestore();
    }
  });
});
