// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelCagirici } from "@/lib/ai/gemini";
import { parseYanitiSemasi } from "@/lib/schema";
import matematikFixture from "../fixtures/matematik-bolme.json";

const modelCagirMock = vi.fn<ModelCagirici>();

vi.mock("@/lib/ai/gemini", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/gemini")>();
  return {
    ...actual,
    geminiIstemciOlustur: () => modelCagirMock,
  };
});

import { POST } from "@/app/api/parse/route";

function klonla<T>(veri: T): T {
  return JSON.parse(JSON.stringify(veri)) as T;
}

function sentetikGorselOlustur(baytSayisi = 96): {
  baytlar: Uint8Array;
  base64: string;
  ilk40: string;
} {
  const baytlar = new Uint8Array(baytSayisi);
  for (let i = 0; i < baytlar.length; i++) {
    baytlar[i] = (i * 37 + 19) % 256;
  }
  const base64 = Buffer.from(baytlar).toString("base64");
  return {
    baytlar,
    base64,
    ilk40: base64.slice(0, 40),
  };
}

function formIstegiOlustur(
  baytlar: Uint8Array,
  mimeTipi = "image/jpeg",
  ders = "matematik",
): Request {
  const kopya = Uint8Array.from(baytlar);
  const dosya = new File([kopya], "odev-foto.jpg", { type: mimeTipi });
  const form = new FormData();
  form.append("foto", dosya);
  form.append("ders", ders);
  return new Request("http://localhost/api/parse", {
    method: "POST",
    body: form,
  });
}

function logMetinleriniTopla(
  spylar: Array<ReturnType<typeof vi.spyOn>>,
): string {
  return spylar
    .flatMap((spy) => spy.mock.calls)
    .flat()
    .map((arg) => (typeof arg === "string" ? arg : JSON.stringify(arg)))
    .join("\n");
}

function yanittaBase64Yok(
  yanitMetni: string,
  base64: string,
  ilk40: string,
): void {
  expect(yanitMetni.includes(ilk40)).toBe(false);
  expect(yanitMetni.includes(base64)).toBe(false);
  expect(/data:image\/[a-zA-Z0-9.+-]+;base64,/i.test(yanitMetni)).toBe(false);
}

describe("/api/parse gizlilik kuralları", () => {
  let eskiDemoMode: string | undefined;
  let logSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    eskiDemoMode = process.env.DEMO_MODE;
    delete process.env.DEMO_MODE;
    modelCagirMock.mockReset();

    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    if (eskiDemoMode === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = eskiDemoMode;
    }
    vi.restoreAllMocks();
  });

  it("başarılı yanıt sırasında loglarda görsel base64'ünün ilk 40 karakteri ve ipucu metni geçmez, yanıtta base64 yoktur", async () => {
    const { baytlar, base64, ilk40 } = sentetikGorselOlustur();
    const ozelIpucu = "GIZLI_SOKRATIK_IPUCU_METNI_7744";

    const odev = klonla(matematikFixture);
    odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari[0] = ozelIpucu;

    modelCagirMock.mockResolvedValueOnce(JSON.stringify(odev));

    const yanit = await POST(formIstegiOlustur(baytlar));
    const govdeMetni = await yanit.text();
    const veri = JSON.parse(govdeMetni) as unknown;

    expect(yanit.status).toBe(200);
    expect(parseYanitiSemasi.safeParse(veri).success).toBe(true);
    yanittaBase64Yok(govdeMetni, base64, ilk40);

    const loglar = logMetinleriniTopla([logSpy, errorSpy, warnSpy]);
    expect(loglar.includes(ilk40)).toBe(false);
    expect(loglar.includes(ozelIpucu)).toBe(false);
  });

  it("doğrulama hatası + soru kurtarma loglarında base64 ilk 40 karakteri ve ipucu metni hiç geçmez", async () => {
    const { baytlar, base64, ilk40 } = sentetikGorselOlustur();
    const gizliIpucu = "KURTARMA_IPUCU_METNI_8899";
    const sizintiliIpucu = "SIZINTI_IPUCU_9_CEVAP";

    const odev = klonla(matematikFixture);
    odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari[0] = gizliIpucu;
    odev.sorular[4].mikro_adimlar[0].sokratik_ipuclari[1] = sizintiliIpucu;
    odev.sorular[5].govde = "";

    modelCagirMock.mockResolvedValueOnce(JSON.stringify(odev));

    const yanit = await POST(formIstegiOlustur(baytlar));
    const govdeMetni = await yanit.text();
    const veri = JSON.parse(govdeMetni) as unknown;

    expect(yanit.status).toBe(200);
    expect(parseYanitiSemasi.safeParse(veri).success).toBe(true);
    expect(errorSpy).toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();
    yanittaBase64Yok(govdeMetni, base64, ilk40);

    const loglar = logMetinleriniTopla([logSpy, errorSpy, warnSpy]);
    expect(loglar.includes(ilk40)).toBe(false);
    expect(loglar.includes(gizliIpucu)).toBe(false);
    expect(loglar.includes(sizintiliIpucu)).toBe(false);
  });

  it("negatif: model hatası mesajında görselin tam base64 ve data-url içeriği olsa bile loglarda ilk 40 karakteri geçmez", async () => {
    const { baytlar, base64, ilk40 } = sentetikGorselOlustur();
    modelCagirMock.mockRejectedValueOnce(
      new Error(
        `Model çağrısı başarısız: data:image/jpeg;base64,${base64} ham=${base64}`,
      ),
    );

    const yanit = await POST(formIstegiOlustur(baytlar));
    const govdeMetni = await yanit.text();
    const veri = JSON.parse(govdeMetni) as unknown;

    expect(yanit.status).toBe(502);
    expect(parseYanitiSemasi.safeParse(veri).success).toBe(true);
    expect(errorSpy).toHaveBeenCalled();
    yanittaBase64Yok(govdeMetni, base64, ilk40);

    const loglar = logMetinleriniTopla([logSpy, errorSpy, warnSpy]);
    expect(loglar.includes(ilk40)).toBe(false);
    expect(loglar.includes(base64)).toBe(false);
  });

  it("negatif: geçersiz MIME türü isteğinde model çağrılmaz ve yanıt/loglarda base64 bulunmaz", async () => {
    const { baytlar, base64, ilk40 } = sentetikGorselOlustur();
    const yanit = await POST(formIstegiOlustur(baytlar, "text/plain"));
    const govdeMetni = await yanit.text();

    expect(yanit.status).toBe(400);
    expect(modelCagirMock).not.toHaveBeenCalled();
    yanittaBase64Yok(govdeMetni, base64, ilk40);

    const loglar = logMetinleriniTopla([logSpy, errorSpy, warnSpy]);
    expect(loglar.includes(ilk40)).toBe(false);
  });
});
