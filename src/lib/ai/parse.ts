import {
  odevDogrula,
  odevJsonSemasi,
  parseYanitiSemasi,
} from "@/lib/schema";
import type { Odev, ParseHataKodu, ParseYaniti } from "@/lib/types";
import {
  CagriSiniriAsildiHatasi,
  VARSAYILAN_ZAMAN_ASIMI_MS,
  YedekModelHatasi,
  hataDurumKodunuAl,
  hataMetniniAl,
  type ModelCagirici,
} from "./gemini";
import {
  SISTEM_TALIMATI,
  kullaniciIstemiOlustur,
  type DersTercihi,
} from "./istem";

export const DESTEKLENEN_MIME_TIPLERI = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type DesteklenenMimeTipi = (typeof DESTEKLENEN_MIME_TIPLERI)[number];

export const MAKS_GORSEL_BOYUTU = 6 * 1024 * 1024;

export const HATA_MESAJLARI: Record<ParseHataKodu, string> = {
  okunamadi: "Fotoğraf net değil, biraz daha yakından tekrar çeker misin?",
  odev_degil:
    "Bu fotoğrafta ödev sorusu göremedik. Ödev sayfasının fotoğrafını çekebilir misin?",
  gecersiz_cikti:
    "Soruları şu an düzenleyemedik. Fotoğrafı biraz daha net çekip tekrar dener misin?",
  kota: "Şu an çok yoğunluk var. Biraz bekleyip tekrar dener misin?",
  ag: "Bağlantıda kısa bir sorun oldu. İnternetini kontrol edip tekrar dener misin?",
};

export interface ParseOdevGirdisi {
  gorsel: Uint8Array;
  mimeTipi: string;
  ders?: DersTercihi;
}

export interface ParseOdevBagimliliklari {
  modelCagir: ModelCagirici;
  zamanAsimiMs?: number;
}

const MAKS_DENEME = 2;
const MAKS_HATA_SATIRI = 10;
const MAKS_LOG_HATA_YOLU = 3;
const MAKS_LOG_MESAJ_UZUNLUGU = 200;
const MODEL_ISTEK_HATASI_MESAJI =
  "Şu an ödevi hazırlayamadık, biraz sonra tekrar dener misin?";
const VERTEX_YASAKLI_SEMA_ANAHTARLARI = new Set(["maxItems", "$schema"]);

function vertexSemasiTemizle(deger: unknown): unknown {
  if (Array.isArray(deger)) {
    return deger.map((eleman) => vertexSemasiTemizle(eleman));
  }
  if (deger && typeof deger === "object") {
    const temiz: Record<string, unknown> = {};
    for (const [anahtar, altDeger] of Object.entries(
      deger as Record<string, unknown>
    )) {
      if (VERTEX_YASAKLI_SEMA_ANAHTARLARI.has(anahtar)) {
        continue;
      }
      temiz[anahtar] = vertexSemasiTemizle(altDeger);
    }
    return temiz;
  }
  return deger;
}

export function vertexSemasi(
  sema: Record<string, unknown>
): Record<string, unknown> {
  return vertexSemasiTemizle(sema) as Record<string, unknown>;
}

function hataYaniti(kod: ParseHataKodu, ozelMesaj?: string): ParseYaniti {
  return parseYanitiSemasi.parse({
    durum: "hata",
    kod,
    mesaj: ozelMesaj ?? HATA_MESAJLARI[kod],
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

function logMesajiniTemizle(metin: string, gorsel?: Uint8Array): string {
  let temiz = metin.replace(
    /data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+/gi,
    "[gorsel-kaldirildi]"
  );

  if (gorsel && gorsel.byteLength > 0) {
    const gorselBase64 = Buffer.from(gorsel).toString("base64");
    if (gorselBase64.length > 0 && temiz.includes(gorselBase64)) {
      temiz = temiz.split(gorselBase64).join("[gorsel-kaldirildi]");
    }
  }

  temiz = temiz.replace(/[A-Za-z0-9+/]{64,}={0,2}/g, "[base64-kaldirildi]");
  return temiz.replace(/\s+/g, " ").trim().slice(0, MAKS_LOG_MESAJ_UZUNLUGU);
}

function dogrulamaHataYolunuAl(hataSatiri: string): string {
  const eslesme = /^([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*):/.exec(hataSatiri);
  return eslesme ? eslesme[1] : "(kok)";
}

function dogrulamaHatasiniLogla(
  denemeNo: number,
  hatalar: readonly string[]
): void {
  const yollar = hatalar
    .slice(0, MAKS_LOG_HATA_YOLU)
    .map(dogrulamaHataYolunuAl);
  console.error(
    `[ai/parse] dogrulama_hatasi deneme=${denemeNo} yollar=${yollar.join(",")}`
  );
}

function kurtarmayiLogla(
  denemeNo: number,
  atlanan: number,
  toplam: number
): void {
  console.warn(
    `[ai/parse] kurtarma deneme=${denemeNo} atlanan=${atlanan} toplam=${toplam}`
  );
}

export interface SoruKurtarmaSonucu {
  odev: Odev;
  atlanan: number;
  toplam: number;
}

const SORU_HATA_YOLU_DESENI = /^sorular\.(\d+)(?:\.[A-Za-z0-9_]+)*:/;

export function soruKurtar(
  veri: unknown,
  hatalar: readonly string[]
): SoruKurtarmaSonucu | null {
  if (!duzNesneMi(veri)) return null;
  if (!Array.isArray(veri.sorular) || veri.sorular.length === 0) return null;
  if (hatalar.length === 0) return null;

  const toplam = veri.sorular.length;
  const hataliIndeksler = new Set<number>();

  for (const hata of hatalar) {
    const eslesme = SORU_HATA_YOLU_DESENI.exec(hata);
    if (!eslesme) return null;

    const indeks = Number(eslesme[1]);
    if (!Number.isInteger(indeks) || indeks < 0 || indeks >= toplam) {
      return null;
    }
    hataliIndeksler.add(indeks);
  }

  if (hataliIndeksler.size === 0) return null;

  const kalanSorular = veri.sorular.filter(
    (_, idx) => !hataliIndeksler.has(idx)
  );
  if (kalanSorular.length === 0) return null;

  const dogrulama = odevDogrula({
    ...veri,
    sorular: kalanSorular,
  });
  if (!dogrulama.ok) return null;

  return {
    odev: dogrulama.odev,
    atlanan: hataliIndeksler.size,
    toplam,
  };
}

function modelHatasiniLogla(
  kod: ParseHataKodu,
  hata: unknown,
  gorsel?: Uint8Array
): void {
  const ad = hataAdiniAl(hata);
  const httpDurum = hataDurumKodunuAl(hata);
  const mesaj = logMesajiniTemizle(hataMetniniAl(hata), gorsel);
  console.error(
    `[ai/parse] kod=${kod} ad=${ad} http=${httpDurum ?? "-"} mesaj=${mesaj}`
  );
}

function modelHatasiniEsle(hata: unknown, gorsel?: Uint8Array): ParseYaniti {
  if (kotaHatasiMi(hata)) {
    modelHatasiniLogla("kota", hata, gorsel);
    return hataYaniti("kota");
  }
  if (modelIstekHatasiMi(hata)) {
    modelHatasiniLogla("gecersiz_cikti", hata, gorsel);
    return hataYaniti("gecersiz_cikti", MODEL_ISTEK_HATASI_MESAJI);
  }
  modelHatasiniLogla("ag", hata, gorsel);
  return hataYaniti("ag");
}

function duzNesneMi(deger: unknown): deger is Record<string, unknown> {
  return typeof deger === "object" && deger !== null && !Array.isArray(deger);
}

function okunamadiIsaretiMi(veri: Record<string, unknown>): boolean {
  if (veri.okunamadi === true) return true;
  if (veri.hata === "okunamadi" || veri.kod === "okunamadi") return true;

  if (
    Array.isArray(veri.sorular) &&
    veri.sorular.length === 0 &&
    typeof veri.baslik === "string" &&
    /okunamad[ıi]|bulan[ıi]k|net\s*de[ğg]il/i.test(veri.baslik)
  ) {
    return true;
  }

  return false;
}

export function parseYanitiHttpDurumu(yanit: ParseYaniti): number {
  if (yanit.durum === "tamam") return 200;
  switch (yanit.kod) {
    case "kota":
      return 429;
    case "ag":
      return 502;
    case "okunamadi":
    case "odev_degil":
    case "gecersiz_cikti":
      return 422;
  }
}

export async function parseOdev(
  girdi: ParseOdevGirdisi,
  bagimliliklar: ParseOdevBagimliliklari
): Promise<ParseYaniti> {
  const ders: DersTercihi = girdi.ders ?? "otomatik";
  const cevapSemasi = vertexSemasi(odevJsonSemasi());
  const zamanAsimiMs =
    bagimliliklar.zamanAsimiMs ?? VARSAYILAN_ZAMAN_ASIMI_MS;

  let oncekiHatalar: string[] | undefined;

  for (let deneme = 0; deneme < MAKS_DENEME; deneme++) {
    const kullaniciIstemi = kullaniciIstemiOlustur(ders, oncekiHatalar);

    let hamMetin: string;
    try {
      hamMetin = await bagimliliklar.modelCagir({
        gorsel: girdi.gorsel,
        mimeTipi: girdi.mimeTipi,
        sistemTalimati: SISTEM_TALIMATI,
        kullaniciIstemi,
        cevapSemasi,
        zamanAsimiMs,
      });
    } catch (hata) {
      if (hata instanceof CagriSiniriAsildiHatasi) {
        return hataYaniti("gecersiz_cikti");
      }
      if (hata instanceof YedekModelHatasi) {
        modelHatasiniLogla("gecersiz_cikti", hata, girdi.gorsel);
        return hataYaniti("gecersiz_cikti", MODEL_ISTEK_HATASI_MESAJI);
      }
      return modelHatasiniEsle(hata, girdi.gorsel);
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

    if (okunamadiIsaretiMi(ayristirilmis)) {
      return hataYaniti("okunamadi");
    }

    if (
      Array.isArray(ayristirilmis.sorular) &&
      ayristirilmis.sorular.length === 0
    ) {
      return hataYaniti("odev_degil");
    }

    const dogrulama = odevDogrula(ayristirilmis);
    if (dogrulama.ok) {
      return parseYanitiSemasi.parse({
        durum: "tamam",
        odev: dogrulama.odev,
      });
    }

    dogrulamaHatasiniLogla(deneme + 1, dogrulama.hatalar);

    const kurtarilan = soruKurtar(ayristirilmis, dogrulama.hatalar);
    if (kurtarilan) {
      const kalan = kurtarilan.odev.sorular.length;
      const kurtarmaKabul =
        deneme === 0
          ? kurtarilan.atlanan * 5 <= kurtarilan.toplam && kalan >= 1
          : kalan * 2 >= kurtarilan.toplam && kalan >= 1;

      if (kurtarmaKabul) {
        kurtarmayiLogla(deneme + 1, kurtarilan.atlanan, kurtarilan.toplam);
        return parseYanitiSemasi.parse({
          durum: "tamam",
          odev: kurtarilan.odev,
          atlanan_soru_sayisi: kurtarilan.atlanan,
        });
      }
    }

    oncekiHatalar = dogrulama.hatalar.slice(0, MAKS_HATA_SATIRI);
  }

  return hataYaniti("gecersiz_cikti");
}
