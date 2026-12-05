import { normalizeTr } from "@/lib/metin";
import type { Soru } from "@/lib/types";

/**
 * Çocuğun cevabını karşılaştırır. Doğru cevap tanımlı değilse her zaman `false`.
 * (Entegrasyonda `@/lib/check` ile birleştirilecek.)
 */
export function cevapDogruMu(soru: Soru, girdi: string): boolean {
  if (soru.dogru_cevap === undefined) return false;
  if (soru.cevap_turu === "secenek") return girdi === soru.dogru_cevap;
  if (soru.cevap_turu === "sayi") {
    // normalizeTr eksi işaretini siler; sayılar ayrıca karşılaştırılır.
    const temiz = girdi.trim();
    return /^-?\d+$/.test(temiz) && Number(temiz) === Number(soru.dogru_cevap);
  }

  const aday = normalizeTr(girdi);
  if (!aday) return false;
  return [soru.dogru_cevap, ...(soru.kabul_edilen_cevaplar ?? [])].some(
    (kabul) => normalizeTr(kabul) === aday,
  );
}
