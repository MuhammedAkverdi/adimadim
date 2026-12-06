import { cevabiIceriyorMu, normalizeTr } from "@/lib/metin";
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

const ODEV_MI_SEMA_ALANI = {
  type: "boolean",
  description:
    "Fotoğraf basılı ya da elle yazılmış bir ödev, çalışma kâğıdı, test veya ders kitabı sayfası mı?",
} as const;

export function modelCevapSemasiOlustur(): Record<string, unknown> {
  const temel = vertexSemasi(odevJsonSemasi());
  const mevcutOzellikler = duzNesneMi(temel.properties) ? temel.properties : {};
  const properties: Record<string, unknown> = {
    odev_mi: { ...ODEV_MI_SEMA_ALANI },
    ...mevcutOzellikler,
  };

  const mevcutZorunlular = Array.isArray(temel.required)
    ? temel.required.filter((alan): alan is string => typeof alan === "string")
    : [];
  const required = mevcutZorunlular.includes("odev_mi")
    ? mevcutZorunlular
    : ["odev_mi", ...mevcutZorunlular];

  return {
    ...temel,
    properties,
    required,
  };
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

function ayiklamayiLogla(
  denemeNo: number,
  ayiklananIpucu: number,
  ayiklananAdim: number
): void {
  console.warn(
    `[ai/parse] ayiklama deneme=${denemeNo} ayiklanan_ipucu=${ayiklananIpucu} ayiklanan_adim=${ayiklananAdim}`
  );
}

function kurtarmayiLogla(
  denemeNo: number,
  atlanan: number,
  toplam: number,
  yollar?: readonly string[]
): void {
  const yolParcasi =
    yollar && yollar.length > 0 ? ` yollar=${yollar.join(",")}` : "";
  console.warn(
    `[ai/parse] kurtarma deneme=${denemeNo} atlanan=${atlanan} toplam=${toplam}${yolParcasi}`
  );
}

export const SABIT_MIKRO_ADIM = {
  yonerge: "Soruyu dikkatlice oku ve defterinde adım adım çöz.",
  sokratik_ipuclari: [] as string[],
} as const;

export interface AyiklamaSonucu {
  odev: unknown;
  ayiklananIpucu: number;
  ayiklananAdim: number;
}

function herhangiBiriniIceriyorMu(
  metin: string,
  degerler: readonly string[]
): boolean {
  for (const deger of degerler) {
    try {
      if (cevabiIceriyorMu(metin, deger)) {
        return true;
      }
    } catch {
      return true;
    }
  }
  return false;
}

function soruYasakliDegerleriAl(soru: Record<string, unknown>): string[] {
  const yasakliDegerler: string[] = [];

  if (
    typeof soru.dogru_cevap === "string" &&
    soru.dogru_cevap.trim().length > 0
  ) {
    yasakliDegerler.push(soru.dogru_cevap);
    if (Array.isArray(soru.secenekler)) {
      const dogruSecenek = soru.secenekler.find(
        (secenek): secenek is Record<string, unknown> =>
          duzNesneMi(secenek) && secenek.harf === soru.dogru_cevap
      );
      if (
        dogruSecenek &&
        typeof dogruSecenek.metin === "string" &&
        dogruSecenek.metin.trim().length > 0
      ) {
        yasakliDegerler.push(dogruSecenek.metin);
      }
    }
  }

  if (Array.isArray(soru.kabul_edilen_cevaplar)) {
    for (const kabulEdilen of soru.kabul_edilen_cevaplar) {
      if (typeof kabulEdilen === "string" && kabulEdilen.trim().length > 0) {
        yasakliDegerler.push(kabulEdilen);
      }
    }
  }

  return yasakliDegerler;
}

function secenekYapisiniDuzelt(soru: Record<string, unknown>): void {
  const dogruCevapBos =
    soru.dogru_cevap === undefined ||
    soru.dogru_cevap === null ||
    (typeof soru.dogru_cevap === "string" &&
      soru.dogru_cevap.trim().length === 0);

  if (soru.kontrol === "otomatik" && dogruCevapBos) {
    soru.kontrol = "kendin_isaretle";
    delete soru.dogru_cevap;
  }

  const secenekSayisi = Array.isArray(soru.secenekler)
    ? soru.secenekler.length
    : 0;

  if (
    (soru.cevap_turu === "secenek" || soru.tur === "coktan_secmeli") &&
    secenekSayisi < 2
  ) {
    soru.kontrol = "kendin_isaretle";
    soru.cevap_turu = "metin";
    if (soru.tur === "coktan_secmeli") {
      soru.tur = "acik_uclu";
    }
    delete soru.dogru_cevap;
    delete soru.secenekler;
    return;
  }

  if (
    soru.cevap_turu === "secenek" &&
    Array.isArray(soru.secenekler) &&
    soru.secenekler.length >= 2 &&
    !dogruCevapBos
  ) {
    const gecerliHarfler = new Set<string>();
    for (const secenek of soru.secenekler) {
      if (duzNesneMi(secenek) && typeof secenek.harf === "string") {
        gecerliHarfler.add(secenek.harf);
      }
    }

    if (
      typeof soru.dogru_cevap !== "string" ||
      !gecerliHarfler.has(soru.dogru_cevap)
    ) {
      soru.kontrol = "kendin_isaretle";
      soru.cevap_turu = "metin";
      if (soru.tur === "coktan_secmeli") {
        soru.tur = "acik_uclu";
      }
      delete soru.dogru_cevap;
    }
  }
}

/**
 * Doğrulamadan önce sızan ipuçlarını/yönergeleri ayıklayan ve sabit yapısal düzeltmeleri uygulayan saf fonksiyon:
 * - Kurala aykırı ipuçlarını siler (sıra korunur).
 * - Yönergesi cevabı veya ara değeri içeren mikro adımı siler; hiç adım kalmazsa sabit adım koyar.
 * - kontrol: "otomatik" ama dogru_cevap yok/boşsa kontrol: "kendin_isaretle" yapar.
 * - Seçenekli soruda secenekler eksik/tek öğeyse veya dogru_cevap harfi seçeneklerde yoksa soruyu kendin_isaretle + metin olarak korur.
 */
export function sizanIpuclariniAyikla(hamOdev: unknown): AyiklamaSonucu {
  if (!duzNesneMi(hamOdev) || !Array.isArray(hamOdev.sorular)) {
    return { odev: hamOdev, ayiklananIpucu: 0, ayiklananAdim: 0 };
  }

  let ayiklananIpucu = 0;
  let ayiklananAdim = 0;

  const yeniSorular = hamOdev.sorular.map((hamSoru) => {
    if (!duzNesneMi(hamSoru)) return hamSoru;

    const soru: Record<string, unknown> = { ...hamSoru };

    // Yasaklı değerleri dogru_cevap/secenekler kaldırılmadan önce topla (sızıntı koruması gevşetilmez)
    const yasakliDegerler = soruYasakliDegerleriAl(soru);

    secenekYapisiniDuzelt(soru);

    if (Array.isArray(soru.mikro_adimlar)) {
      const kalanAdimlar: unknown[] = [];
      let buSorudaAyiklananAdim = 0;

      for (const hamAdim of soru.mikro_adimlar) {
        if (!duzNesneMi(hamAdim)) {
          kalanAdimlar.push(hamAdim);
          continue;
        }

        const araDeger =
          typeof hamAdim.dogru_ara_deger === "string" &&
          hamAdim.dogru_ara_deger.trim().length > 0
            ? hamAdim.dogru_ara_deger
            : undefined;

        const yonergeYasaklilari =
          araDeger !== undefined
            ? [...yasakliDegerler, araDeger]
            : yasakliDegerler;

        if (
          typeof hamAdim.yonerge === "string" &&
          yonergeYasaklilari.length > 0 &&
          herhangiBiriniIceriyorMu(hamAdim.yonerge, yonergeYasaklilari)
        ) {
          ayiklananAdim += 1;
          buSorudaAyiklananAdim += 1;
          continue;
        }

        if (!Array.isArray(hamAdim.sokratik_ipuclari)) {
          kalanAdimlar.push({ ...hamAdim });
          continue;
        }

        // 1. Sorunun nihai cevabını içeren ipuçlarını sil (sıra korunur)
        let kalanIpuclari: unknown[] = [];
        for (const ipucu of hamAdim.sokratik_ipuclari) {
          if (
            typeof ipucu === "string" &&
            yasakliDegerler.length > 0 &&
            herhangiBiriniIceriyorMu(ipucu, yasakliDegerler)
          ) {
            ayiklananIpucu += 1;
            continue;
          }
          kalanIpuclari.push(ipucu);
        }

        // 2. Ara değer kuralı: yalnız son ipucu ve adımda >= 2 ipucu varsa izinli
        if (araDeger !== undefined) {
          let degisti = true;
          while (degisti) {
            degisti = false;
            const n = kalanIpuclari.length;
            const sonraki: unknown[] = [];
            for (let i = 0; i < n; i++) {
              const ipucu = kalanIpuclari[i];
              const araDegerIzinli = n >= 2 && i === n - 1;
              if (
                !araDegerIzinli &&
                typeof ipucu === "string" &&
                herhangiBiriniIceriyorMu(ipucu, [araDeger])
              ) {
                ayiklananIpucu += 1;
                degisti = true;
                continue;
              }
              sonraki.push(ipucu);
            }
            kalanIpuclari = sonraki;
          }
        }

        kalanAdimlar.push({
          ...hamAdim,
          sokratik_ipuclari: kalanIpuclari,
        });
      }

      if (buSorudaAyiklananAdim > 0 && kalanAdimlar.length === 0) {
        kalanAdimlar.push({
          yonerge: SABIT_MIKRO_ADIM.yonerge,
          sokratik_ipuclari: [],
        });
      }

      soru.mikro_adimlar = kalanAdimlar;
    }

    return soru;
  });

  return {
    odev: {
      ...hamOdev,
      sorular: yeniSorular,
    },
    ayiklananIpucu,
    ayiklananAdim,
  };
}

export interface SoruKurtarmaSonucu {
  odev: Odev;
  atlanan: number;
  toplam: number;
}

const SORU_HATA_YOLU_DESENI = /^sorular\.(\d+)(?:\.[A-Za-z0-9_]+)*:/;

function soruHataIndeksleriniAl(
  hatalar: readonly string[],
  toplam: number
): Set<number> | null {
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

  return hataliIndeksler.size > 0 ? hataliIndeksler : null;
}

function yapisalDuzeltmeleriUygula(hamOdev: unknown): unknown {
  if (!duzNesneMi(hamOdev) || !Array.isArray(hamOdev.sorular)) {
    return hamOdev;
  }

  return {
    ...hamOdev,
    sorular: hamOdev.sorular.map((hamSoru) => {
      if (!duzNesneMi(hamSoru)) return hamSoru;
      const soru: Record<string, unknown> = { ...hamSoru };
      secenekYapisiniDuzelt(soru);
      return soru;
    }),
  };
}

export function soruKurtar(
  veri: unknown,
  hatalar: readonly string[]
): SoruKurtarmaSonucu | null {
  if (!duzNesneMi(veri)) return null;
  if (!Array.isArray(veri.sorular) || veri.sorular.length === 0) return null;
  if (hatalar.length === 0) return null;

  const toplam = veri.sorular.length;
  const ilkHataliIndeksler = soruHataIndeksleriniAl(hatalar, toplam);
  if (!ilkHataliIndeksler) return null;

  const duzeltilmis = yapisalDuzeltmeleriUygula(veri);
  const tekrarDogrulama = odevDogrula(duzeltilmis);
  if (tekrarDogrulama.ok) {
    return {
      odev: tekrarDogrulama.odev,
      atlanan: 0,
      toplam,
    };
  }

  if (!duzNesneMi(duzeltilmis) || !Array.isArray(duzeltilmis.sorular)) {
    return null;
  }

  const hataliIndeksler = soruHataIndeksleriniAl(
    tekrarDogrulama.hatalar,
    duzeltilmis.sorular.length
  );
  if (!hataliIndeksler) return null;

  const kalanSorular = duzeltilmis.sorular.filter(
    (_, idx) => !hataliIndeksler.has(idx)
  );
  if (kalanSorular.length === 0) return null;

  const dogrulama = odevDogrula({
    ...duzeltilmis,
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

  if (typeof veri.baslik === "string") {
    const temizBaslik = veri.baslik.trim();
    if (/^okunamad[ıiİI]$/i.test(temizBaslik)) {
      return true;
    }

    if (
      Array.isArray(veri.sorular) &&
      veri.sorular.length === 0 &&
      /okunamad[ıi]|bulan[ıi]k|net\s*de[ğg]il/i.test(temizBaslik)
    ) {
      return true;
    }
  }

  return false;
}

const ODEV_DEGIL_KONU_DESENLERI = [
  /\bodev/,
  /\bcalisma kagidi\b/,
  /\bcalisma sayfasi\b/,
  /\bders sayfasi\b/,
] as const;

const ODEV_DEGIL_OLUMSUZLUK_DESENLERI = [
  /\bbulunamad/,
  /\bbulunmad/,
  /\bdegil/,
  /\byok(?:tur|mus|sa)?\b/,
  /\bicermiyor/,
  /\btespit edilemed/,
  /\balgilanamad/,
  /\bgoremed/,
] as const;

const ODEV_DEGIL_ACIK_KALIPLAR = [
  /\bsoru bulunamad/,
  /\bsoru yok(?:tur|mus|sa)?\b/,
  /\bsoru icermiyor/,
] as const;

function odevDegilIcinNormalle(metin: string): string {
  return normalizeTr(metin)
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/â/g, "a")
    .replace(/î/g, "i")
    .replace(/û/g, "u");
}

function cumleOdevDegilBildirimiMi(cumle: string): boolean {
  const norm = odevDegilIcinNormalle(cumle);
  if (norm.length === 0) return false;

  if (ODEV_DEGIL_ACIK_KALIPLAR.some((desen) => desen.test(norm))) {
    return true;
  }

  const konuVar = ODEV_DEGIL_KONU_DESENLERI.some((desen) => desen.test(norm));
  if (!konuVar) return false;

  return ODEV_DEGIL_OLUMSUZLUK_DESENLERI.some((desen) => desen.test(norm));
}

function metinOdevDegilBildirimiMi(metin: string): boolean {
  const cumleler = metin.split(/[.!?;\r\n…]+/);
  return cumleler.some((cumle) => cumleOdevDegilBildirimiMi(cumle));
}

export function odevDegilIsaretiMi(veri: unknown): boolean {
  if (!duzNesneMi(veri)) return false;
  if (!Array.isArray(veri.sorular) || veri.sorular.length === 0) return false;

  return veri.sorular.every((soru) => {
    if (!duzNesneMi(soru)) return false;

    const metinler: string[] = [];
    if (typeof soru.govde === "string" && soru.govde.trim().length > 0) {
      metinler.push(soru.govde);
    }
    if (typeof soru.metin === "string" && soru.metin.trim().length > 0) {
      metinler.push(soru.metin);
    }

    if (metinler.length === 0) return false;
    return metinler.every((metin) => metinOdevDegilBildirimiMi(metin));
  });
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
  const cevapSemasi = modelCevapSemasiOlustur();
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

    if (ayristirilmis.odev_mi === false) {
      return hataYaniti("odev_degil");
    }

    if ("odev_mi" in ayristirilmis) {
      delete ayristirilmis.odev_mi;
    }

    if (okunamadiIsaretiMi(ayristirilmis)) {
      return hataYaniti("okunamadi");
    }

    if (
      (Array.isArray(ayristirilmis.sorular) &&
        ayristirilmis.sorular.length === 0) ||
      odevDegilIsaretiMi(ayristirilmis)
    ) {
      return hataYaniti("odev_degil");
    }

    const ayiklama = sizanIpuclariniAyikla(ayristirilmis);
    if (ayiklama.ayiklananIpucu > 0 || ayiklama.ayiklananAdim > 0) {
      ayiklamayiLogla(
        deneme + 1,
        ayiklama.ayiklananIpucu,
        ayiklama.ayiklananAdim
      );
    }

    const dogrulama = odevDogrula(ayiklama.odev);
    if (dogrulama.ok) {
      return parseYanitiSemasi.parse({
        durum: "tamam",
        odev: dogrulama.odev,
        atlanan_soru_sayisi: 0,
      });
    }

    dogrulamaHatasiniLogla(deneme + 1, dogrulama.hatalar);

    const kurtarilan = soruKurtar(ayiklama.odev, dogrulama.hatalar);
    if (kurtarilan) {
      const kalan = kurtarilan.odev.sorular.length;
      const kurtarmaKabul =
        deneme === 0
          ? kurtarilan.atlanan * 5 <= kurtarilan.toplam && kalan >= 1
          : kalan * 2 >= kurtarilan.toplam && kalan >= 1;

      if (kurtarmaKabul) {
        if (kurtarilan.atlanan > 0) {
          const hataYollari = dogrulama.hatalar
            .slice(0, MAKS_LOG_HATA_YOLU)
            .map(dogrulamaHataYolunuAl);
          kurtarmayiLogla(
            deneme + 1,
            kurtarilan.atlanan,
            kurtarilan.toplam,
            hataYollari
          );
        }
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
