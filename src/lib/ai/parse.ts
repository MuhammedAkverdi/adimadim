import {
  odevDogrula,
  odevJsonSemasi,
  parseYanitiSemasi,
} from "@/lib/schema";
import type { ParseHataKodu, ParseYaniti } from "@/lib/types";
import {
  VARSAYILAN_ZAMAN_ASIMI_MS,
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

function hataYaniti(kod: ParseHataKodu, ozelMesaj?: string): ParseYaniti {
  return parseYanitiSemasi.parse({
    durum: "hata",
    kod,
    mesaj: ozelMesaj ?? HATA_MESAJLARI[kod],
  });
}

function kotaHatasiMi(hata: unknown): boolean {
  if (hata && typeof hata === "object") {
    const kayit = hata as Record<string, unknown>;
    for (const anahtar of ["status", "statusCode", "httpStatus", "code"]) {
      const deger = kayit[anahtar];
      if (deger === 429 || deger === "429" || deger === "RESOURCE_EXHAUSTED") {
        return true;
      }
    }
  }
  const mesaj =
    hata instanceof Error
      ? hata.message
      : typeof hata === "string"
        ? hata
        : "";
  return /\b429\b|RESOURCE_EXHAUSTED|quota|rate\s*limit/i.test(mesaj);
}

function modelHatasiniEsle(hata: unknown): ParseYaniti {
  if (kotaHatasiMi(hata)) {
    return hataYaniti("kota");
  }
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
  const cevapSemasi = odevJsonSemasi();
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

    oncekiHatalar = dogrulama.hatalar.slice(0, MAKS_HATA_SATIRI);
  }

  return hataYaniti("gecersiz_cikti");
}
