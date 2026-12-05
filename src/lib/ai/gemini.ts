import { GoogleGenAI } from "@google/genai";

export const VARSAYILAN_MODEL = "gemini-3.8-flash";
export const VARSAYILAN_KONUM = "global";
export const VARSAYILAN_ZAMAN_ASIMI_MS = 45_000;
export const VARSAYILAN_SICAKLIK = 0.2;

export interface ModelCagriGirdisi {
  gorsel: Uint8Array;
  mimeTipi: string;
  sistemTalimati: string;
  kullaniciIstemi: string;
  cevapSemasi: Record<string, unknown>;
  zamanAsimiMs?: number;
}

export type ModelCagirici = (girdi: ModelCagriGirdisi) => Promise<string>;

export interface GeminiAyarlari {
  proje?: string;
  konum?: string;
  model?: string;
  yedekModel?: string;
  zamanAsimiMs?: number;
}

export function hataDurumKodunuAl(hata: unknown): number | undefined {
  if (!hata || typeof hata !== "object") return undefined;
  const kayit = hata as Record<string, unknown>;
  for (const anahtar of ["status", "statusCode", "httpStatus", "code"]) {
    const deger = kayit[anahtar];
    if (typeof deger === "number" && Number.isFinite(deger)) {
      return deger;
    }
    if (typeof deger === "string" && /^\d{3}$/.test(deger)) {
      return Number(deger);
    }
  }
  if (kayit.error && typeof kayit.error === "object") {
    return hataDurumKodunuAl(kayit.error);
  }
  return undefined;
}

export function hataMetniniAl(hata: unknown): string {
  if (hata instanceof Error) return hata.message;
  if (typeof hata === "string") return hata;
  if (hata && typeof hata === "object" && "message" in hata) {
    return String((hata as { message?: unknown }).message ?? "");
  }
  return "";
}

export function modelErisimHatasiMi(hata: unknown): boolean {
  const kod = hataDurumKodunuAl(hata);
  if (kod === 404 || kod === 403) return true;
  const mesaj = hataMetniniAl(hata);
  return /\b(404|403)\b|NOT_FOUND|PERMISSION_DENIED/i.test(mesaj);
}

async function zamanAsimliModelCagir(
  istemci: GoogleGenAI,
  model: string,
  girdi: ModelCagriGirdisi,
  base64Gorsel: string,
  zamanAsimiMs: number
): Promise<string> {
  const controller = new AbortController();
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;

  const zamanAsimiSozu = new Promise<never>((_, reject) => {
    zamanlayici = setTimeout(() => {
      const hata = new Error("Model yanıtı zaman aşımına uğradı.");
      hata.name = "TimeoutError";
      controller.abort(hata);
      reject(hata);
    }, zamanAsimiMs);
  });

  try {
    const yanit = await Promise.race([
      istemci.models.generateContent({
        model,
        contents: [
          {
            inlineData: {
              data: base64Gorsel,
              mimeType: girdi.mimeTipi,
            },
          },
          { text: girdi.kullaniciIstemi },
        ],
        config: {
          systemInstruction: girdi.sistemTalimati,
          temperature: VARSAYILAN_SICAKLIK,
          responseMimeType: "application/json",
          responseJsonSchema: girdi.cevapSemasi,
          abortSignal: controller.signal,
        },
      }),
      zamanAsimiSozu,
    ]);

    return yanit.text ?? "";
  } finally {
    if (zamanlayici !== undefined) {
      clearTimeout(zamanlayici);
    }
  }
}

export function geminiIstemciOlustur(
  ayarlar?: GeminiAyarlari
): ModelCagirici {
  const proje = ayarlar?.proje ?? process.env.GOOGLE_CLOUD_PROJECT;
  const konum =
    ayarlar?.konum ?? process.env.GOOGLE_CLOUD_LOCATION ?? VARSAYILAN_KONUM;
  const anaModel =
    ayarlar?.model ?? process.env.GEMINI_MODEL ?? VARSAYILAN_MODEL;
  const yedekModel = ayarlar?.yedekModel ?? process.env.GEMINI_MODEL_FALLBACK;
  const varsayilanSure = ayarlar?.zamanAsimiMs ?? VARSAYILAN_ZAMAN_ASIMI_MS;

  let istemci: GoogleGenAI | undefined;

  return async (girdi: ModelCagriGirdisi): Promise<string> => {
    if (!istemci) {
      istemci = new GoogleGenAI({
        vertexai: true,
        project: proje,
        location: konum,
      });
    }

    const base64Gorsel = Buffer.from(girdi.gorsel).toString("base64");
    const zamanAsimiMs = girdi.zamanAsimiMs ?? varsayilanSure;

    try {
      return await zamanAsimliModelCagir(
        istemci,
        anaModel,
        girdi,
        base64Gorsel,
        zamanAsimiMs
      );
    } catch (hata) {
      if (
        yedekModel &&
        yedekModel !== anaModel &&
        modelErisimHatasiMi(hata)
      ) {
        return await zamanAsimliModelCagir(
          istemci,
          yedekModel,
          girdi,
          base64Gorsel,
          zamanAsimiMs
        );
      }
      throw hata;
    }
  };
}
