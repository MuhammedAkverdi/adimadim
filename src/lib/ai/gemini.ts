import { GoogleGenAI, type GoogleGenAIOptions } from "@google/genai";

export const VARSAYILAN_MODEL = "gemini-3.8-flash";
export const VARSAYILAN_KONUM = "global";
export const VARSAYILAN_ZAMAN_ASIMI_MS = 75_000;
export const VARSAYILAN_SICAKLIK = 0.2;
export const VARSAYILAN_MAKS_CAGRI = 2;

export interface ServiceAccountKimligi {
  client_email: string;
  private_key: string;
  project_id?: string;
  [anahtar: string]: unknown;
}

export function serviceAccountKimligiOku(
  hamDeger: string | undefined = process.env.GOOGLE_SERVICE_ACCOUNT_JSON
): ServiceAccountKimligi | undefined {
  if (typeof hamDeger !== "string") return undefined;
  const temiz = hamDeger.trim();
  if (temiz.length === 0) return undefined;

  let jsonMetni = temiz;
  if (!temiz.startsWith("{")) {
    try {
      jsonMetni = Buffer.from(temiz, "base64").toString("utf8").trim();
    } catch {
      throw new Error(
        "GOOGLE_SERVICE_ACCOUNT_JSON geçerli bir JSON veya base64 JSON değil."
      );
    }
    if (!jsonMetni.startsWith("{")) {
      throw new Error(
        "GOOGLE_SERVICE_ACCOUNT_JSON geçerli bir JSON veya base64 JSON değil."
      );
    }
  }

  let ayristirilmis: unknown;
  try {
    ayristirilmis = JSON.parse(jsonMetni);
  } catch {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_JSON geçerli bir JSON veya base64 JSON değil."
    );
  }

  if (
    !ayristirilmis ||
    typeof ayristirilmis !== "object" ||
    Array.isArray(ayristirilmis)
  ) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_JSON içinde client_email ve private_key alanları zorunludur."
    );
  }

  const kayit = ayristirilmis as Record<string, unknown>;
  if (
    typeof kayit.client_email !== "string" ||
    kayit.client_email.trim().length === 0 ||
    typeof kayit.private_key !== "string" ||
    kayit.private_key.trim().length === 0
  ) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_JSON içinde client_email ve private_key alanları zorunludur."
    );
  }

  return {
    ...kayit,
    client_email: kayit.client_email,
    private_key: kayit.private_key.replace(/\\n/g, "\n"),
    ...(typeof kayit.project_id === "string"
      ? { project_id: kayit.project_id }
      : {}),
  };
}

export function vertexIstemciOlustur(
  proje?: string,
  konum: string = VARSAYILAN_KONUM
): GoogleGenAI {
  const kimlik = serviceAccountKimligiOku();
  const projeKimlikten =
    typeof kimlik?.project_id === "string" &&
    kimlik.project_id.trim().length > 0
      ? kimlik.project_id
      : undefined;
  const cozulmusProje = proje ?? projeKimlikten;

  const secenekler: GoogleGenAIOptions = {
    vertexai: true,
    project: cozulmusProje,
    location: konum,
    ...(kimlik ? { googleAuthOptions: { credentials: kimlik } } : {}),
  };

  return new GoogleGenAI(secenekler);
}

export class CagriSiniriAsildiHatasi extends Error {
  constructor() {
    super("İstek başına en fazla model çağrı sınırına ulaşıldı.");
    this.name = "CagriSiniriAsildiHatasi";
  }
}

export class YedekModelHatasi extends Error {
  readonly neden: unknown;
  readonly status?: number;

  constructor(neden: unknown) {
    super(hataMetniniAl(neden) || "Yedek model çağrısı başarısız oldu.");
    this.name = "YedekModelHatasi";
    this.neden = neden;
    this.status = hataDurumKodunuAl(neden);
  }
}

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
  maksCagri?: number;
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
  const maksCagri = ayarlar?.maksCagri ?? VARSAYILAN_MAKS_CAGRI;

  let istemci: GoogleGenAI | undefined;
  let aktifModel = anaModel;
  let cagriSayisi = 0;

  const tekCagriYap = async (
    model: string,
    girdi: ModelCagriGirdisi,
    base64Gorsel: string,
    zamanAsimiMs: number
  ): Promise<string> => {
    if (cagriSayisi >= maksCagri) {
      throw new CagriSiniriAsildiHatasi();
    }
    cagriSayisi += 1;
    return await zamanAsimliModelCagir(
      istemci!,
      model,
      girdi,
      base64Gorsel,
      zamanAsimiMs
    );
  };

  return async (girdi: ModelCagriGirdisi): Promise<string> => {
    if (cagriSayisi >= maksCagri) {
      throw new CagriSiniriAsildiHatasi();
    }

    if (!istemci) {
      istemci = vertexIstemciOlustur(proje, konum);
    }

    const base64Gorsel = Buffer.from(girdi.gorsel).toString("base64");
    const zamanAsimiMs = girdi.zamanAsimiMs ?? varsayilanSure;

    try {
      return await tekCagriYap(aktifModel, girdi, base64Gorsel, zamanAsimiMs);
    } catch (hata) {
      if (
        aktifModel === anaModel &&
        yedekModel &&
        yedekModel !== anaModel &&
        modelErisimHatasiMi(hata)
      ) {
        aktifModel = yedekModel;
        if (cagriSayisi < maksCagri) {
          try {
            return await tekCagriYap(
              yedekModel,
              girdi,
              base64Gorsel,
              zamanAsimiMs
            );
          } catch (yedekHata) {
            throw new YedekModelHatasi(yedekHata);
          }
        }
      }
      throw hata;
    }
  };
}
