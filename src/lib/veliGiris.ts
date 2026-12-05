import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Demo veli kilidi yardımcısı.
 * Çocuk veli ekranına yanlışlıkla girmesin diye eklenen basit kapıdır;
 * gerçek kimlik doğrulama değildir.
 */

export const VELI_CEREZ_ADI = "adimadim_veli";
export const VELI_CEREZ_DEGERI = "etkin";
export const VELI_CEREZ_SURESI_SN = 8 * 60 * 60;

const VARSAYILAN_KULLANICI = "admin";
const VARSAYILAN_SIFRE = "admin";

function sabitZamanliEsitMi(a: string, b: string): boolean {
  const ozetA = createHash("sha256").update(a, "utf8").digest();
  const ozetB = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(ozetA, ozetB);
}

export function veliBilgisiDogrula(
  kullanici: string,
  sifre: string,
): boolean {
  if (typeof kullanici !== "string" || typeof sifre !== "string") {
    return false;
  }
  if (kullanici.length === 0 || sifre.length === 0) {
    return false;
  }

  const beklenenKullanici = process.env.VELI_KULLANICI || VARSAYILAN_KULLANICI;
  const beklenenSifre = process.env.VELI_SIFRE || VARSAYILAN_SIFRE;

  const kullaniciEsit = sabitZamanliEsitMi(kullanici, beklenenKullanici);
  const sifreEsit = sabitZamanliEsitMi(sifre, beklenenSifre);

  return kullaniciEsit && sifreEsit;
}

export function veliCereziGecerliMi(deger: string | undefined): boolean {
  if (!deger) return false;
  return sabitZamanliEsitMi(deger, VELI_CEREZ_DEGERI);
}
