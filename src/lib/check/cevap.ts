import { normalizeTr } from "@/lib/metin";
import type { Soru } from "@/lib/types";

export type CevapKontrolSonucu = "dogru" | "yanlis" | "gecersiz";

const GECERLI_SECENEK_HARFLERI = new Set(["A", "B", "C", "D"]);

/**
 * Çocuğun defterden girdiği cevabı sorunun türüne göre kontrol eder.
 * `kendin_isaretle` soruları için bu işlev çağrılmaz; çağrılırsa `"gecersiz"` döner.
 */
export function cevapKontrol(soru: Soru, girdi: string): CevapKontrolSonucu {
  if (soru.kontrol === "kendin_isaretle" || !soru.dogru_cevap) {
    return "gecersiz";
  }

  if (typeof girdi !== "string") {
    return "gecersiz";
  }

  const temiz = girdi.trim();
  if (temiz.length === 0) {
    return "gecersiz";
  }

  if (soru.cevap_turu === "sayi") {
    if (!/^-?\d+$/.test(temiz)) {
      return "gecersiz";
    }
    const girilenSayi = Number(temiz);
    const beklenenSayi = Number(soru.dogru_cevap.trim());
    if (!Number.isSafeInteger(girilenSayi) || !Number.isSafeInteger(beklenenSayi)) {
      return "gecersiz";
    }
    return girilenSayi === beklenenSayi ? "dogru" : "yanlis";
  }

  if (soru.cevap_turu === "secenek") {
    const buyukHarf = temiz.toLocaleUpperCase("en-US");
    if (!GECERLI_SECENEK_HARFLERI.has(buyukHarf)) {
      return "gecersiz";
    }
    const beklenenHarf = soru.dogru_cevap.trim().toLocaleUpperCase("en-US");
    return buyukHarf === beklenenHarf ? "dogru" : "yanlis";
  }

  // cevap_turu === "metin"
  const normGirdi = normalizeTr(temiz);
  if (normGirdi.length === 0) {
    return "gecersiz";
  }

  const kabulListesi = [
    soru.dogru_cevap,
    ...(soru.kabul_edilen_cevaplar ?? []),
  ];

  const eslesti = kabulListesi.some(
    (aday) => normalizeTr(aday) === normGirdi,
  );
  return eslesti ? "dogru" : "yanlis";
}
