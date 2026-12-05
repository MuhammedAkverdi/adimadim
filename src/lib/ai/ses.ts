import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  CagriSiniriAsildiHatasi,
  VARSAYILAN_KONUM,
  VARSAYILAN_MAKS_CAGRI,
  hataDurumKodunuAl,
  hataMetniniAl,
} from "./gemini";

export const IZINLI_SESLER = [
  "Leda",
  "Aoede",
  "Kore",
  "Sulafat",
  "Achird",
  "Puck",
] as const;

export type IzinliSes = (typeof IZINLI_SESLER)[number];

export const VARSAYILAN_SES: IzinliSes = "Aoede";
export const VARSAYILAN_TTS_MODEL = "gemini-3.8-flash-tts";
export const SES_ZAMAN_ASIMI_MS = 20_000;
export const MAKS_SES_METIN_UZUNLUGU = 400;
export const MAKS_SES_GOVDE_BAYT = 4 * 1024;
export const VARSAYILAN_PCM_HIZI = 24_000;

const MAKS_DENEME = 2;
const WAV_BASLIK_BAYT = 44;

export const izinliSesSemasi = z.enum(IZINLI_SESLER);

export const sesGirdisiSemasi = z.object({
  metin: z
    .string()
    .min(1, "Okunacak metin boş olamaz.")
    .max(
      MAKS_SES_METIN_UZUNLUGU,
      `Okunacak metin en fazla ${MAKS_SES_METIN_UZUNLUGU} karakter olabilir.`
    )
    .refine((deger) => deger.trim().length > 0, {
      message: "Okunacak metin yalnızca boşluklardan oluşamaz.",
    }),
  ses: izinliSesSemasi.optional(),
});

export type SesGirdisi = z.infer<typeof sesGirdisiSemasi>;

export type SesHataKodu =
  | "gecersiz_istek"
  | "gecersiz_cikti"
  | "ag"
  | "kota";

export type SesUretSonucu =
  | {
      tamam: true;
      wav: Uint8Array;
      mimeTipi: "audio/wav";
    }
  | {
      tamam: false;
      kod: SesHataKodu;
      mesaj: string;
    };

export const SES_HATA_MESAJLARI: Record<SesHataKodu, string> = {
  gecersiz_istek: "Seslendirme isteği geçersiz.",
  gecersiz_cikti: "Şu an ses hazırlayamadım. Biraz sonra tekrar deneyebilirsin.",
  kota: "Şu an çok yoğunluk var. Biraz bekleyip tekrar dener misin?",
  ag: "Bağlantıda kısa bir sorun oldu. İnternetini kontrol edip tekrar dener misin?",
};

export interface SesModelCagriGirdisi {
  istem: string;
  ses: IzinliSes;
  zamanAsimiMs?: number;
}

export interface HamSesCiktisi {
  veri: Uint8Array;
  mimeTipi: string;
}

export type SesModelCagirici = (
  girdi: SesModelCagriGirdisi
) => Promise<HamSesCiktisi | null>;

export interface SesUretBagimliliklari {
  modelCagir: SesModelCagirici;
  zamanAsimiMs?: number;
}

export interface GeminiSesAyarlari {
  proje?: string;
  konum?: string;
  model?: string;
  zamanAsimiMs?: number;
  maksCagri?: number;
}

export function varsayilanSesiAl(): IzinliSes {
  const ortamSesi = process.env.ADIM_SES;
  const dogrulama = izinliSesSemasi.safeParse(ortamSesi);
  return dogrulama.success ? dogrulama.data : VARSAYILAN_SES;
}

export function sesIstemiOlustur(metin: string): string {
  return `7-10 yaşında bir çocukla konuşan, sakin, sıcak ve neşeli bir sesle Türkçe oku: ${metin.trim()}`;
}

export function mimeOrneklemeHiziniAl(
  mimeTipi: string,
  varsayilan: number = VARSAYILAN_PCM_HIZI
): number {
  const eslesme = /(?:^|;\s*)rate=(\d+)/i.exec(mimeTipi);
  if (!eslesme) return varsayilan;
  const hiz = Number(eslesme[1]);
  if (!Number.isInteger(hiz) || hiz <= 0) {
    return varsayilan;
  }
  return hiz;
}

/**
 * Ham 16-bit mono PCM verisinin başına 44 baytlık standart RIFF/WAVE başlığı ekler.
 */
export function pcmdenWav(pcm: Uint8Array, rate: number): Uint8Array {
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new RangeError("Örnekleme hızı pozitif bir sayı olmalıdır.");
  }

  const orneklemeHizi = Math.round(rate);
  const kanalSayisi = 1;
  const ornekBasinaBit = 16;
  const blokHizalama = kanalSayisi * (ornekBasinaBit / 8);
  const baytHizi = orneklemeHizi * blokHizalama;
  const veriBoyutu = pcm.byteLength;

  const sonuc = new Uint8Array(WAV_BASLIK_BAYT + veriBoyutu);
  const gorunum = new DataView(
    sonuc.buffer,
    sonuc.byteOffset,
    sonuc.byteLength
  );

  // RIFF başlığı
  sonuc.set([0x52, 0x49, 0x46, 0x46], 0); // "RIFF"
  gorunum.setUint32(4, 36 + veriBoyutu, true);
  sonuc.set([0x57, 0x41, 0x56, 0x45], 8); // "WAVE"

  // fmt alt bloğu
  sonuc.set([0x66, 0x6d, 0x74, 0x20], 12); // "fmt "
  gorunum.setUint32(16, 16, true); // PCM fmt boyutu
  gorunum.setUint16(20, 1, true); // PCM = 1
  gorunum.setUint16(22, kanalSayisi, true);
  gorunum.setUint32(24, orneklemeHizi, true);
  gorunum.setUint32(28, baytHizi, true);
  gorunum.setUint16(32, blokHizalama, true);
  gorunum.setUint16(34, ornekBasinaBit, true);

  // data alt bloğu
  sonuc.set([0x64, 0x61, 0x74, 0x61], 36); // "data"
  gorunum.setUint32(40, veriBoyutu, true);
  sonuc.set(pcm, WAV_BASLIK_BAYT);

  return sonuc;
}

function wavMimeMi(mimeTipi: string): boolean {
  const temel = mimeTipi.split(";")[0]?.trim().toLowerCase() ?? "";
  return temel === "audio/wav" || temel === "audio/x-wav" || temel === "audio/wave";
}

function pcmMimeMi(mimeTipi: string): boolean {
  const kucuk = mimeTipi.toLowerCase();
  return kucuk.includes("audio/l16") || kucuk.includes("pcm");
}

function kotaHatasiMi(hata: unknown): boolean {
  const httpDurum = hataDurumKodunuAl(hata);
  if (httpDurum === 429) return true;
  if (hata && typeof hata === "object") {
    const kayit = hata as Record<string, unknown>;
    for (const anahtar of ["status", "statusCode", "httpStatus", "code"]) {
      if (kayit[anahtar] === "RESOURCE_EXHAUSTED") {
        return true;
      }
    }
  }
  const mesaj = hataMetniniAl(hata);
  return /\b429\b|RESOURCE_EXHAUSTED|quota|rate\s*limit/i.test(mesaj);
}

function modelIstekHatasiMi(hata: unknown): boolean {
  const httpDurum = hataDurumKodunuAl(hata);
  if (httpDurum !== undefined && httpDurum >= 500) {
    return false;
  }
  if (httpDurum === 400 || httpDurum === 403 || httpDurum === 404) {
    return true;
  }
  if (hata && typeof hata === "object") {
    const kayit = hata as Record<string, unknown>;
    for (const anahtar of ["status", "statusCode", "httpStatus", "code"]) {
      const deger = kayit[anahtar];
      if (
        deger === "INVALID_ARGUMENT" ||
        deger === "PERMISSION_DENIED" ||
        deger === "NOT_FOUND"
      ) {
        return true;
      }
    }
  }
  const mesaj = hataMetniniAl(hata);
  return /\b(400|403|404)\b|INVALID_ARGUMENT|PERMISSION_DENIED|NOT_FOUND/i.test(
    mesaj
  );
}

function hataAdiniAl(hata: unknown): string {
  if (hata instanceof Error && hata.name) {
    return hata.name;
  }
  if (
    hata &&
    typeof hata === "object" &&
    "name" in hata &&
    typeof (hata as { name?: unknown }).name === "string" &&
    (hata as { name: string }).name.length > 0
  ) {
    return (hata as { name: string }).name;
  }
  return "BilinmeyenHata";
}

function hataSonucu(kod: SesHataKodu): SesUretSonucu {
  return {
    tamam: false,
    kod,
    mesaj: SES_HATA_MESAJLARI[kod],
  };
}

function modelHatasiniLogla(kod: SesHataKodu, hata: unknown): void {
  const ad = hataAdiniAl(hata);
  const httpDurum = hataDurumKodunuAl(hata);
  console.error(`[ai/ses] kod=${kod} ad=${ad} http=${httpDurum ?? "-"}`);
}

function modelHatasiniEsle(hata: unknown): SesUretSonucu {
  if (hata instanceof CagriSiniriAsildiHatasi) {
    return hataSonucu("gecersiz_cikti");
  }
  if (kotaHatasiMi(hata)) {
    modelHatasiniLogla("kota", hata);
    return hataSonucu("kota");
  }
  if (modelIstekHatasiMi(hata)) {
    modelHatasiniLogla("gecersiz_cikti", hata);
    return hataSonucu("gecersiz_cikti");
  }
  modelHatasiniLogla("ag", hata);
  return hataSonucu("ag");
}

export function sesYanitiHttpDurumu(sonuc: SesUretSonucu): number {
  if (sonuc.tamam) return 200;
  switch (sonuc.kod) {
    case "gecersiz_istek":
      return 400;
    case "gecersiz_cikti":
      return 502;
    case "ag":
    case "kota":
      return 503;
  }
}

async function zamanAsimliSesModelCagir(
  istemci: GoogleGenAI,
  model: string,
  girdi: SesModelCagriGirdisi,
  zamanAsimiMs: number
): Promise<HamSesCiktisi | null> {
  const controller = new AbortController();
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;

  const zamanAsimiSozu = new Promise<never>((_, reject) => {
    zamanlayici = setTimeout(() => {
      const hata = new Error("Ses modeli yanıtı zaman aşımına uğradı.");
      hata.name = "TimeoutError";
      controller.abort(hata);
      reject(hata);
    }, zamanAsimiMs);
  });

  try {
    const yanit = await Promise.race([
      istemci.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text: girdi.istem }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: girdi.ses,
              },
            },
          },
          abortSignal: controller.signal,
        },
      }),
      zamanAsimiSozu,
    ]);

    const parcalar = yanit.candidates?.[0]?.content?.parts ?? [];
    for (const parca of parcalar) {
      const veri = parca.inlineData?.data;
      const mimeTipi = parca.inlineData?.mimeType;
      if (
        typeof veri === "string" &&
        veri.length > 0 &&
        typeof mimeTipi === "string" &&
        mimeTipi.length > 0
      ) {
        const baytlar = Buffer.from(veri, "base64");
        if (baytlar.byteLength > 0) {
          return {
            veri: new Uint8Array(
              baytlar.buffer,
              baytlar.byteOffset,
              baytlar.byteLength
            ),
            mimeTipi,
          };
        }
      }
    }

    return null;
  } finally {
    if (zamanlayici !== undefined) {
      clearTimeout(zamanlayici);
    }
  }
}

export function geminiSesIstemciOlustur(
  ayarlar?: GeminiSesAyarlari
): SesModelCagirici {
  const proje = ayarlar?.proje ?? process.env.GOOGLE_CLOUD_PROJECT;
  const konum =
    ayarlar?.konum ?? process.env.GOOGLE_CLOUD_LOCATION ?? VARSAYILAN_KONUM;
  const model =
    ayarlar?.model ?? process.env.GEMINI_TTS_MODEL ?? VARSAYILAN_TTS_MODEL;
  const varsayilanSure = ayarlar?.zamanAsimiMs ?? SES_ZAMAN_ASIMI_MS;
  const maksCagri = ayarlar?.maksCagri ?? VARSAYILAN_MAKS_CAGRI;

  let istemci: GoogleGenAI | undefined;
  let cagriSayisi = 0;

  return async (girdi: SesModelCagriGirdisi): Promise<HamSesCiktisi | null> => {
    if (cagriSayisi >= maksCagri) {
      throw new CagriSiniriAsildiHatasi();
    }

    if (!istemci) {
      istemci = new GoogleGenAI({
        vertexai: true,
        project: proje,
        location: konum,
      });
    }

    cagriSayisi += 1;
    const zamanAsimiMs = girdi.zamanAsimiMs ?? varsayilanSure;
    return await zamanAsimliSesModelCagir(istemci, model, girdi, zamanAsimiMs);
  };
}

export async function sesUret(
  hamGirdi: SesGirdisi,
  bagimliliklar: SesUretBagimliliklari
): Promise<SesUretSonucu> {
  const dogrulama = sesGirdisiSemasi.safeParse(hamGirdi);
  if (!dogrulama.success) {
    return hataSonucu("gecersiz_istek");
  }

  const ses = dogrulama.data.ses ?? varsayilanSesiAl();
  const istem = sesIstemiOlustur(dogrulama.data.metin);
  const zamanAsimiMs = bagimliliklar.zamanAsimiMs ?? SES_ZAMAN_ASIMI_MS;

  for (let deneme = 0; deneme < MAKS_DENEME; deneme++) {
    let cikti: HamSesCiktisi | null;
    try {
      cikti = await bagimliliklar.modelCagir({
        istem,
        ses,
        zamanAsimiMs,
      });
    } catch (hata) {
      return modelHatasiniEsle(hata);
    }

    if (!cikti || cikti.veri.byteLength === 0) {
      console.error(
        `[ai/ses] gecersiz_cikti deneme=${deneme + 1} neden=ses_yok`
      );
      continue;
    }

    if (wavMimeMi(cikti.mimeTipi)) {
      return {
        tamam: true,
        wav: cikti.veri,
        mimeTipi: "audio/wav",
      };
    }

    if (pcmMimeMi(cikti.mimeTipi)) {
      const orneklemeHizi = mimeOrneklemeHiziniAl(cikti.mimeTipi);
      return {
        tamam: true,
        wav: pcmdenWav(cikti.veri, orneklemeHizi),
        mimeTipi: "audio/wav",
      };
    }

    console.error(
      `[ai/ses] gecersiz_cikti deneme=${deneme + 1} neden=desteklenmeyen_mime`
    );
  }

  return hataSonucu("gecersiz_cikti");
}
