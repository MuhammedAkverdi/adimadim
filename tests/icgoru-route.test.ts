// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn().mockImplementation(function GoogleGenAIMock() {
    return {
      models: {
        generateContent: generateContentMock,
      },
    };
  }),
}));

import { POST } from "@/app/api/icgoru/route";
import { DEMO_ICGORU } from "@/lib/ai/icgoru";

const GECERLI_GOVDE = {
  oturumlar: [
    {
      ders: "matematik",
      tarih: "2026-12-04",
      soruSayisi: 6,
      kendiCozdugu: 5,
      ipucuSayisi: 1,
      sureDakika: 7,
      molaSayisi: 0,
    },
  ],
};

function jsonIstek(govde: unknown, ekBasliklar?: Record<string, string>): Request {
  return new Request("http://localhost/api/icgoru", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...ekBasliklar,
    },
    body: typeof govde === "string" ? govde : JSON.stringify(govde),
  });
}

describe("POST /api/icgoru", () => {
  const eskiDemo = process.env.DEMO_MODE;

  beforeEach(() => {
    generateContentMock.mockReset();
    delete process.env.DEMO_MODE;
  });

  afterEach(() => {
    if (eskiDemo === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = eskiDemo;
  });

  it("demo modunda sabit örneği döner ve modeli çağırmaz", async () => {
    process.env.DEMO_MODE = "true";

    const yanit = await POST(jsonIstek(GECERLI_GOVDE));
    expect(yanit.status).toBe(200);

    const veri = await yanit.json();
    expect(veri).toEqual({
      durum: "tamam",
      icgoru: DEMO_ICGORU,
    });
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("16 KB üzerindeki gövdeyi 413 ile reddeder", async () => {
    const buyukGovde = JSON.stringify({
      oturumlar: GECERLI_GOVDE.oturumlar,
      dolgu: "x".repeat(17 * 1024),
    });

    const yanit = await POST(jsonIstek(buyukGovde));
    expect(yanit.status).toBe(413);
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("şema dışı (ör. ham olay veya kişisel veri) alanları 400 ile reddeder", async () => {
    const yanit = await POST(
      jsonIstek({
        oturumlar: [
          {
            ...GECERLI_GOVDE.oturumlar[0],
            olaylar: [{ tip: "kart_basladi" }],
          },
        ],
      }),
    );

    expect(yanit.status).toBe(400);
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("gerçek modda geçerli model çıktısını 200 ile döner", async () => {
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        guclu_yan: "Soruların çoğunu tek başına çözdü.",
        zorlanilan: "Uzun işlemlerde bir kez ipucu kullandı.",
        yarin_oneri:
          "Yarın beş dakika kağıt kalemle iki basamaklı sayıları parçalayarak toplama oyunu oynayabilirsiniz.",
      }),
    });

    const yanit = await POST(jsonIstek(GECERLI_GOVDE));
    expect(yanit.status).toBe(200);
    const veri = await yanit.json();
    expect(veri.durum).toBe("tamam");
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });
});
