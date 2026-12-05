import { normalizeTr } from "@/lib/metin";
import type { Soru } from "@/lib/types";

export type CevapKontrolSonucu = "dogru" | "yanlis" | "gecersiz";

export interface CevapKontrolDetay {
  sonuc: CevapKontrolSonucu;
  dogruYazilis?: string;
}

const GECERLI_SECENEK_HARFLERI = new Set(["A", "B", "C", "D"]);

const TURKCE_HARF_HARITASI: Record<string, string> = {
  ı: "i",
  ğ: "g",
  ü: "u",
  ş: "s",
  ö: "o",
  ç: "c",
  â: "a",
  î: "i",
  û: "u",
};

/**
 * Türkçe metni normalleştirdikten sonra Türkçe harfleri ASCII karşılıklarına indirger.
 */
export function turkceHarfsiz(s: string): string {
  return normalizeTr(s).replace(
    /[ığüşöçâîû]/g,
    (harf) => TURKCE_HARF_HARITASI[harf] ?? harf,
  );
}

/**
 * Çocuğun defterden girdiği cevabı sorunun türüne göre kontrol eder.
 * Metin sorularında önce birebir eşleşme denenir; olmazsa Türkçe harf toleransıyla
 * eşleşen adayın orijinal yazılışı `dogruYazilis` alanında döner.
 * `kendin_isaretle` soruları için bu işlev çağrılmaz; çağrılırsa `"gecersiz"` döner.
 */
export function cevapKontrolDetay(soru: Soru, girdi: string): CevapKontrolDetay {
  if (soru.kontrol === "kendin_isaretle" || !soru.dogru_cevap) {
    return { sonuc: "gecersiz" };
  }

  if (typeof girdi !== "string") {
    return { sonuc: "gecersiz" };
  }

  const temiz = girdi.trim();
  if (temiz.length === 0) {
    return { sonuc: "gecersiz" };
  }

  if (soru.cevap_turu === "sayi") {
    if (!/^-?\d+$/.test(temiz)) {
      return { sonuc: "gecersiz" };
    }
    const girilenSayi = Number(temiz);
    const beklenenSayi = Number(soru.dogru_cevap.trim());
    if (!Number.isSafeInteger(girilenSayi) || !Number.isSafeInteger(beklenenSayi)) {
      return { sonuc: "gecersiz" };
    }
    return { sonuc: girilenSayi === beklenenSayi ? "dogru" : "yanlis" };
  }

  if (soru.cevap_turu === "secenek") {
    const buyukHarf = temiz.toLocaleUpperCase("en-US");
    if (!GECERLI_SECENEK_HARFLERI.has(buyukHarf)) {
      return { sonuc: "gecersiz" };
    }
    const beklenenHarf = soru.dogru_cevap.trim().toLocaleUpperCase("en-US");
    return { sonuc: buyukHarf === beklenenHarf ? "dogru" : "yanlis" };
  }

  // cevap_turu === "metin"
  const normGirdi = normalizeTr(temiz);
  if (normGirdi.length === 0) {
    return { sonuc: "gecersiz" };
  }

  const kabulListesi = [
    soru.dogru_cevap,
    ...(soru.kabul_edilen_cevaplar ?? []),
  ];

  const birebirEslesti = kabulListesi.some(
    (aday) => normalizeTr(aday) === normGirdi,
  );
  if (birebirEslesti) {
    return { sonuc: "dogru" };
  }

  const harfsizGirdi = turkceHarfsiz(temiz);
  const harfsizAday = kabulListesi.find(
    (aday) => turkceHarfsiz(aday) === harfsizGirdi,
  );
  if (harfsizAday !== undefined) {
    const orijinal = harfsizAday.trim();
    return orijinal.length > 0
      ? { sonuc: "dogru", dogruYazilis: orijinal }
      : { sonuc: "dogru" };
  }

  return { sonuc: "yanlis" };
}

/**
 * Çocuğun defterden girdiği cevabı sorunun türüne göre kontrol eder.
 * `kendin_isaretle` soruları için bu işlev çağrılmaz; çağrılırsa `"gecersiz"` döner.
 */
export function cevapKontrol(soru: Soru, girdi: string): CevapKontrolSonucu {
  return cevapKontrolDetay(soru, girdi).sonuc;
}
