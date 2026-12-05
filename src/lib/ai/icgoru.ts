import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { dersSemasi } from "@/lib/schema";
import {
  CagriSiniriAsildiHatasi,
  VARSAYILAN_KONUM,
  VARSAYILAN_MODEL,
  YedekModelHatasi,
  hataDurumKodunuAl,
  hataMetniniAl,
  modelErisimHatasiMi,
  type GeminiAyarlari,
} from "./gemini";
import { vertexSemasi } from "./parse";
import {
  ICGORU_MAKS_ODEV_BASLIGI,
  ICGORU_MAKS_OTURUM,
  ICGORU_MAKS_SORU_GOVDESI,
  ICGORU_MAKS_ZOR_SORU,
  type IcgoruOturumOzeti,
} from "@/lib/session/ozet";

export const ICGORU_SICAKLIK = 0.4;
export const ICGORU_ZAMAN_ASIMI_MS = 20_000;
export const ICGORU_MAKS_CAGRI = 2;
export const ICGORU_MAKS_GOVDE_BOYUTU = 16 * 1024;

const MAKS_DENEME = 2;
const MAKS_HATA_SATIRI = 6;
const MAKS_LOG_MESAJ_UZUNLUGU = 200;

const YASAKLI_TIBBI_DESEN =
  /hastal[ıi][kğg]|bozuklu[kğg]|tedavi|te[şs]his|\bdehb\b|\badhd\b|dikkat\s+eksikli[ğg]i|hiperaktivite/i;

export function yasakliTibbiDilVarMi(metin: string): boolean {
  return YASAKLI_TIBBI_DESEN.test(metin.toLocaleLowerCase("tr-TR"));
}

function kelimeSayisi(metin: string): number {
  const temiz = metin.trim();
  if (!temiz) return 0;
  return temiz.split(/\s+/).length;
}

function sinirliIcgoruMetni(maksKelime: number, alanAdi: string) {
  return z
    .string()
    .trim()
    .min(1, `${alanAdi} boş olamaz.`)
    .refine((deger) => kelimeSayisi(deger) <= maksKelime, {
      message: `${alanAdi} en fazla ${maksKelime} kelime olabilir.`,
    })
    .refine((deger) => !yasakliTibbiDilVarMi(deger), {
      message: `${alanAdi} teşhis, tedavi veya tıbbi etiket içeremez.`,
    });
}

export const icgoruOturumOzetiSemasi = z
  .object({
    ders: dersSemasi,
    tarih: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih YYYY-AA-GG biçiminde olmalıdır."),
    odevBasligi: z
      .string()
      .trim()
      .min(1)
      .max(ICGORU_MAKS_ODEV_BASLIGI)
      .optional(),
    soruSayisi: z.number().int().min(0).max(100),
    kendiCozdugu: z.number().int().min(0).max(100),
    ipucuSayisi: z.number().int().min(0).max(300),
    enCokIpucuSorusu: z
      .string()
      .trim()
      .min(1)
      .max(ICGORU_MAKS_SORU_GOVDESI)
      .optional(),
    zorSorular: z
      .array(z.string().trim().min(1).max(ICGORU_MAKS_SORU_GOVDESI))
      .max(ICGORU_MAKS_ZOR_SORU)
      .optional(),
    sureDakika: z.number().int().min(0).max(600),
    molaSayisi: z.number().int().min(0).max(100),
  })
  .strict();

export const icgoruIstekSemasi = z
  .object({
    oturumlar: z
      .array(icgoruOturumOzetiSemasi)
      .min(1, "En az 1 oturum özeti gereklidir.")
      .max(
        ICGORU_MAKS_OTURUM,
        `En fazla ${ICGORU_MAKS_OTURUM} oturum özeti gönderilebilir.`,
      ),
  })
  .strict();

export const icgoruYanitiSemasi = z.object({
  guclu_yan: sinirliIcgoruMetni(20, "guclu_yan"),
  zorlanilan: sinirliIcgoruMetni(20, "zorlanilan"),
  yarin_oneri: sinirliIcgoruMetni(40, "yarin_oneri"),
});

export type IcgoruYaniti = z.infer<typeof icgoruYanitiSemasi>;

export const icgoruHataKoduSemasi = z.enum(["gecersiz_cikti", "kota", "ag"]);
export type IcgoruHataKodu = z.infer<typeof icgoruHataKoduSemasi>;

export const icgoruSonucSemasi = z.discriminatedUnion("durum", [
  z.object({
    durum: z.literal("tamam"),
    icgoru: icgoruYanitiSemasi,
  }),
  z.object({
    durum: z.literal("hata"),
    kod: icgoruHataKoduSemasi,
    mesaj: z.string().trim().min(1),
  }),
]);

export type IcgoruSonuc = z.infer<typeof icgoruSonucSemasi>;

export const ICGORU_HATA_MESAJLARI: Record<IcgoruHataKodu, string> = {
  gecersiz_cikti: "Şu an not hazırlanamadı. Biraz sonra tekrar deneyebilirsiniz.",
  kota: "Şu an çok yoğunluk var. Biraz bekleyip tekrar deneyebilirsiniz.",
  ag: "Bağlantıda kısa bir sorun oldu. İnternetinizi kontrol edip tekrar deneyebilirsiniz.",
};

export const DEMO_ICGORU: IcgoruYaniti = icgoruYanitiSemasi.parse({
  guclu_yan:
    "Son çalışmalarda soruları sakin bir tempoda tek başına çözme alışkanlığı giderek güçleniyor.",
  zorlanilan:
    "Çok adımlı işlemlerde ara basamakları akılda tutarken biraz daha fazla ipucuna ihtiyaç duyuyor.",
  yarin_oneri:
    "Paylaştırma oyunu (5 dk, ekransız): 12 fasulyeyi önce 3, sonra 4 tabağa eşit dağıtın; her tabaktaki sayıyı söyleyin. Bitirince 'Harika paylaştırdın!' diyerek övün.",
});

export const ICGORU_SISTEM_TALIMATI = [
  "Sen ilkokul 1–4. sınıf (6–10 yaş) öğrencilerinin velilerine yazan sakin, destekleyici ve yargılamayan bir öğrenme rehberisin.",
  "Sana çocuğun son çalışma oturumlarına ait yalnızca sayısal ve kısa özet verileri verilecek.",
  "Kurallar:",
  "1. Yalnızca Türkçe yaz. Sakin, sıcak, etiketlemeyen bir dil kullan.",
  "2. Asla tıbbi yorum, teşhis, tedavi veya DEHB/dikkat eksikliği etiketi kullanma.",
  "3. 'hastalık', 'bozukluk', 'tedavi', 'teşhis', 'DEHB', 'ADHD' kelimelerini kesinlikle kullanma.",
  "4. Veride olmayan bir bilgiyi uydurma; sadece verilen sayılara ve soru özetine dayan.",
  "5. Çıktıyı yalnızca istenen JSON şemasında döndür:",
  "   - guclu_yan: en fazla 20 kelime; çocuğun güçlü olduğu veya ilerlediği bir yön.",
  "   - zorlanilan: en fazla 20 kelime; biraz daha desteğe ihtiyaç duyduğu alan.",
  "   - yarin_oneri: en fazla 40 kelime; ödevin konusuna (odevBasligi ve zorSorular alanlarına bak) doğrudan bağlı olsun; oyunun adı + 2 kısa adımda nasıl oynanacağı; evde bulunan malzeme (fasulye, düğme, kâğıt, kaşık…); ekransız; 5 dakika; çocuk kazanınca söylenecek kısa bir övgü cümlesi.",
  "   - Örnek biçim (yalnızca örnek, aynen kopyalama): bölme konusu → 'Paylaştırma oyunu: 12 fasulyeyi 3 tabağa eşit dağıtın, sonra 4 tabağa bölüştürün; bulunca \"Harika paylaştırdın!\" deyin.'",
].join("\n");

export interface IcgoruModelGirdisi {
  sistemTalimati: string;
  kullaniciIstemi: string;
  cevapSemasi: Record<string, unknown>;
  sicaklik: number;
  zamanAsimiMs: number;
}

export type IcgoruModelCagirici = (
  girdi: IcgoruModelGirdisi,
) => Promise<string>;

export interface IcgoruUretBagimliliklari {
  modelCagir: IcgoruModelCagirici;
  zamanAsimiMs?: number;
}

export function icgoruJsonSemasi(): Record<string, unknown> {
  return z.toJSONSchema(icgoruYanitiSemasi) as Record<string, unknown>;
}

export function icgoruKullaniciIstemiOlustur(
  oturumlar: readonly IcgoruOturumOzeti[],
  oncekiHatalar?: readonly string[],
): string {
  const bolumler = [
    "Son çalışma oturumlarının özeti (JSON):",
    JSON.stringify(oturumlar),
    "Bu verilere göre veli için guclu_yan, zorlanilan ve yarin_oneri alanlarını üret.",
  ];

  if (oncekiHatalar && oncekiHatalar.length > 0) {
    bolumler.push(
      "Önceki çıktıda şu hatalar bulundu; bunları düzeltip yalnızca geçerli JSON döndür:",
      ...oncekiHatalar.map((hata) => `- ${hata}`),
    );
  }

  return bolumler.join("\n");
}

function hataYaniti(kod: IcgoruHataKodu, ozelMesaj?: string): IcgoruSonuc {
  return icgoruSonucSemasi.parse({
    durum: "hata",
    kod,
    mesaj: ozelMesaj ?? ICGORU_HATA_MESAJLARI[kod],
  });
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
    mesaj,
  );
}

function hataAdiniAl(hata: unknown): string {
  if (hata instanceof Error && hata.name) return hata.name;
  return "BilinmeyenHata";
}

function modelHatasiniLogla(kod: IcgoruHataKodu, hata: unknown): void {
  const ad = hataAdiniAl(hata);
  const httpDurum = hataDurumKodunuAl(hata);
  const mesaj = hataMetniniAl(hata)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAKS_LOG_MESAJ_UZUNLUGU);
  console.error(
    `[ai/icgoru] kod=${kod} ad=${ad} http=${httpDurum ?? "-"} mesaj=${mesaj}`,
  );
}

function modelHatasiniEsle(hata: unknown): IcgoruSonuc {
  if (kotaHatasiMi(hata)) {
    modelHatasiniLogla("kota", hata);
    return hataYaniti("kota");
  }
  if (modelIstekHatasiMi(hata)) {
    modelHatasiniLogla("gecersiz_cikti", hata);
    return hataYaniti("gecersiz_cikti");
  }
  modelHatasiniLogla("ag", hata);
  return hataYaniti("ag");
}

function duzNesneMi(deger: unknown): deger is Record<string, unknown> {
  return typeof deger === "object" && deger !== null && !Array.isArray(deger);
}

export function icgoruYanitiHttpDurumu(yanit: IcgoruSonuc): number {
  if (yanit.durum === "tamam") return 200;
  switch (yanit.kod) {
    case "kota":
      return 429;
    case "ag":
      return 502;
    case "gecersiz_cikti":
      return 422;
  }
}

async function zamanAsimliMetinCagir(
  istemci: GoogleGenAI,
  model: string,
  girdi: IcgoruModelGirdisi,
  zamanAsimiMs: number,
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
        contents: [{ text: girdi.kullaniciIstemi }],
        config: {
          systemInstruction: girdi.sistemTalimati,
          temperature: girdi.sicaklik,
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

export function icgoruGeminiIstemciOlustur(
  ayarlar?: GeminiAyarlari,
): IcgoruModelCagirici {
  const proje = ayarlar?.proje ?? process.env.GOOGLE_CLOUD_PROJECT;
  const konum =
    ayarlar?.konum ?? process.env.GOOGLE_CLOUD_LOCATION ?? VARSAYILAN_KONUM;
  const anaModel =
    ayarlar?.model ?? process.env.GEMINI_MODEL ?? VARSAYILAN_MODEL;
  const yedekModel = ayarlar?.yedekModel ?? process.env.GEMINI_MODEL_FALLBACK;
  const varsayilanSure = ayarlar?.zamanAsimiMs ?? ICGORU_ZAMAN_ASIMI_MS;
  const maksCagri = ayarlar?.maksCagri ?? ICGORU_MAKS_CAGRI;

  let istemci: GoogleGenAI | undefined;
  let aktifModel = anaModel;
  let cagriSayisi = 0;

  const tekCagriYap = async (
    model: string,
    girdi: IcgoruModelGirdisi,
    zamanAsimiMs: number,
  ): Promise<string> => {
    if (cagriSayisi >= maksCagri) {
      throw new CagriSiniriAsildiHatasi();
    }
    cagriSayisi += 1;
    return await zamanAsimliMetinCagir(istemci!, model, girdi, zamanAsimiMs);
  };

  return async (girdi: IcgoruModelGirdisi): Promise<string> => {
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

    const zamanAsimiMs = girdi.zamanAsimiMs ?? varsayilanSure;

    try {
      return await tekCagriYap(aktifModel, girdi, zamanAsimiMs);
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
            return await tekCagriYap(yedekModel, girdi, zamanAsimiMs);
          } catch (yedekHata) {
            throw new YedekModelHatasi(yedekHata);
          }
        }
      }
      throw hata;
    }
  };
}

export async function icgoruUret(
  oturumlar: readonly IcgoruOturumOzeti[],
  bagimliliklar: IcgoruUretBagimliliklari,
): Promise<IcgoruSonuc> {
  const girdiDogrulama = icgoruIstekSemasi.safeParse({ oturumlar });
  if (!girdiDogrulama.success) {
    return hataYaniti("gecersiz_cikti");
  }

  const temizOturumlar = girdiDogrulama.data.oturumlar;
  const cevapSemasi = vertexSemasi(icgoruJsonSemasi());
  const zamanAsimiMs = bagimliliklar.zamanAsimiMs ?? ICGORU_ZAMAN_ASIMI_MS;

  let oncekiHatalar: string[] | undefined;

  for (let deneme = 0; deneme < MAKS_DENEME; deneme++) {
    const kullaniciIstemi = icgoruKullaniciIstemiOlustur(
      temizOturumlar,
      oncekiHatalar,
    );

    let hamMetin: string;
    try {
      hamMetin = await bagimliliklar.modelCagir({
        sistemTalimati: ICGORU_SISTEM_TALIMATI,
        kullaniciIstemi,
        cevapSemasi,
        sicaklik: ICGORU_SICAKLIK,
        zamanAsimiMs,
      });
    } catch (hata) {
      if (hata instanceof CagriSiniriAsildiHatasi) {
        return hataYaniti("gecersiz_cikti");
      }
      if (hata instanceof YedekModelHatasi) {
        modelHatasiniLogla("gecersiz_cikti", hata);
        return hataYaniti("gecersiz_cikti");
      }
      return modelHatasiniEsle(hata);
    }

    let ayristirilmis: unknown;
    try {
      ayristirilmis = JSON.parse(hamMetin.trim());
    } catch {
      oncekiHatalar = [
        "Çıktı geçerli JSON değildi. Yalnızca şemaya uygun geçerli JSON döndür.",
      ];
      continue;
    }

    if (!duzNesneMi(ayristirilmis)) {
      oncekiHatalar = [
        "Çıktı bir JSON nesnesi olmalıdır. Yalnızca şemaya uygun JSON nesnesi döndür.",
      ];
      continue;
    }

    const dogrulama = icgoruYanitiSemasi.safeParse(ayristirilmis);
    if (dogrulama.success) {
      return icgoruSonucSemasi.parse({
        durum: "tamam",
        icgoru: dogrulama.data,
      });
    }

    const hatalar = dogrulama.error.issues.map((issue) =>
      issue.path.length > 0
        ? `${issue.path.join(".")}: ${issue.message}`
        : issue.message,
    );
    console.error(
      `[ai/icgoru] dogrulama_hatasi deneme=${deneme + 1} adet=${hatalar.length}`,
    );
    oncekiHatalar = hatalar.slice(0, MAKS_HATA_SATIRI);
  }

  return hataYaniti("gecersiz_cikti");
}
