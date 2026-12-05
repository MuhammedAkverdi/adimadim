// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const { sahteModelCagir, sahteIstemciOlustur } = vi.hoisted(() => {
  const modelCagir = vi.fn();
  const istemciOlustur = vi.fn(() => modelCagir);
  return {
    sahteModelCagir: modelCagir,
    sahteIstemciOlustur: istemciOlustur,
  };
});

vi.mock("@/lib/ai/ses", async () => {
  const gercek = await vi.importActual<typeof import("@/lib/ai/ses")>(
    "@/lib/ai/ses"
  );
  return {
    ...gercek,
    geminiSesIstemciOlustur: sahteIstemciOlustur,
  };
});

import { POST } from "@/app/api/ses/route";

function jsonIstegi(govde: unknown): Request {
  return new Request("http://localhost/api/ses", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof govde === "string" ? govde : JSON.stringify(govde),
  });
}

describe("POST /api/ses", () => {
  const eskiDemoModu = process.env.DEMO_MODE;

  afterEach(() => {
    if (eskiDemoModu === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = eskiDemoModu;
    }
    sahteModelCagir.mockReset();
    sahteIstemciOlustur.mockClear();
    vi.restoreAllMocks();
  });

  it("WAV yanıtını audio/wav ve Cache-Control başlığıyla olduğu gibi döndürür", async () => {
    delete process.env.DEMO_MODE;
    const ornekWav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00]);
    sahteModelCagir.mockResolvedValueOnce({
      veri: ornekWav,
      mimeTipi: "audio/wav",
    });

    const yanit = await POST(jsonIstegi({ metin: "Aferin, ilk adımı bitirdin!" }));

    expect(yanit.status).toBe(200);
    expect(yanit.headers.get("content-type")).toBe("audio/wav");
    expect(yanit.headers.get("cache-control")).toBe("private, max-age=86400");
    const baytlar = new Uint8Array(await yanit.arrayBuffer());
    expect(Array.from(baytlar)).toEqual(Array.from(ornekWav));
    expect(sahteModelCagir).toHaveBeenCalledTimes(1);
  });

  it("PCM L16 rate=24000 yanıtını geçerli RIFF başlığıyla WAV olarak döndürür", async () => {
    delete process.env.DEMO_MODE;
    const pcm = new Uint8Array([0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88]);
    sahteModelCagir.mockResolvedValueOnce({
      veri: pcm,
      mimeTipi: "audio/L16;codec=pcm;rate=24000",
    });

    const yanit = await POST(jsonIstegi({ metin: "Şimdi ikinci soruya geçelim." }));

    expect(yanit.status).toBe(200);
    expect(yanit.headers.get("content-type")).toBe("audio/wav");
    const wav = new Uint8Array(await yanit.arrayBuffer());
    const gorunum = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    expect(wav.byteLength).toBe(44 + pcm.byteLength);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(gorunum.getUint32(4, true)).toBe(36 + pcm.byteLength);
    expect(gorunum.getUint32(24, true)).toBe(24_000);
    expect(gorunum.getUint32(40, true)).toBe(pcm.byteLength);
  });

  it("izinsiz ses adında 400 döndürür ve modeli çağırmaz", async () => {
    delete process.env.DEMO_MODE;

    const yanit = await POST(
      jsonIstegi({ metin: "Merhaba", ses: "GecersizSes" })
    );

    expect(yanit.status).toBe(400);
    const govde = await yanit.json();
    expect(govde.tamam).toBe(false);
    expect(govde.kod).toBe("gecersiz_istek");
    expect(sahteModelCagir).not.toHaveBeenCalled();
  });

  it("1201 karakterlik metinde 400 döndürür ve modeli çağırmaz", async () => {
    delete process.env.DEMO_MODE;

    const yanit = await POST(jsonIstegi({ metin: "a".repeat(1201) }));

    expect(yanit.status).toBe(400);
    const govde = await yanit.json();
    expect(govde.tamam).toBe(false);
    expect(govde.kod).toBe("gecersiz_istek");
    expect(sahteModelCagir).not.toHaveBeenCalled();
  });

  it("4 KB sınırını aşan gövdede 400 döndürür ve modeli çağırmaz", async () => {
    delete process.env.DEMO_MODE;
    const buyukGovde = JSON.stringify({
      metin: "Merhaba",
      ekstra: "x".repeat(5000),
    });

    const yanit = await POST(jsonIstegi(buyukGovde));

    expect(yanit.status).toBe(400);
    const govde = await yanit.json();
    expect(govde.kod).toBe("gecersiz_istek");
    expect(sahteModelCagir).not.toHaveBeenCalled();
  });

  it("ses parçası dönmezse 1 kez tekrarlar, 2 çağrı sonunda 502 döndürür ve metni loglamaz", async () => {
    delete process.env.DEMO_MODE;
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    sahteModelCagir.mockResolvedValue(null);

    const gizliMetin = "COK_OZEL_COCUK_METNI_12345";
    const yanit = await POST(jsonIstegi({ metin: gizliMetin }));

    expect(yanit.status).toBe(502);
    const govde = await yanit.json();
    expect(govde.tamam).toBe(false);
    expect(govde.kod).toBe("gecersiz_cikti");
    expect(sahteModelCagir).toHaveBeenCalledTimes(2);

    const tumLoglar = errorSpy.mock.calls.flat().join(" ");
    expect(tumLoglar).not.toContain(gizliMetin);
  });

  it("DEMO_MODE=true iken 204 döndürür ve modeli çağırmaz", async () => {
    process.env.DEMO_MODE = "true";

    const yanit = await POST(jsonIstegi({ metin: "Demo ses testi" }));

    expect(yanit.status).toBe(204);
    expect(sahteIstemciOlustur).not.toHaveBeenCalled();
    expect(sahteModelCagir).not.toHaveBeenCalled();
  });

  it("ağ veya kota hatasında 503 döndürür", async () => {
    delete process.env.DEMO_MODE;
    vi.spyOn(console, "error").mockImplementation(() => {});
    sahteModelCagir.mockRejectedValueOnce({ status: 429, message: "quota" });

    const yanit = await POST(jsonIstegi({ metin: "Kota testi" }));

    expect(yanit.status).toBe(503);
    const govde = await yanit.json();
    expect(govde.tamam).toBe(false);
    expect(govde.kod).toBe("kota");
  });
});
