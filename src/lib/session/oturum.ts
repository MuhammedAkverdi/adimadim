import { oturumOlayiSemasi, oturumSemasi } from "@/lib/schema";
import type { Ders, Oturum, OturumOlayi } from "@/lib/types";

export const AKTIF_OTURUM_ANAHTARI = "adimadim.oturum.aktif";
export const OTURUMLAR_ANAHTARI = "adimadim.oturumlar";
export const EN_FAZLA_OTURUM = 30;

/** Yalnız localStorage yazılamadığında dolar; `null` "silindi" demektir. */
const bellek = new Map<string, string | null>();

function hamOku(anahtar: string): string | null {
  const yedek = bellek.get(anahtar);
  if (yedek !== undefined) return yedek;
  try {
    return window.localStorage.getItem(anahtar);
  } catch {
    return null;
  }
}

function hamYaz(anahtar: string, deger: string | null): void {
  try {
    if (deger === null) window.localStorage.removeItem(anahtar);
    else window.localStorage.setItem(anahtar, deger);
    bellek.delete(anahtar);
  } catch {
    bellek.set(anahtar, deger);
  }
}

function jsonOku(anahtar: string): unknown {
  const ham = hamOku(anahtar);
  if (ham === null) return null;
  try {
    return JSON.parse(ham);
  } catch {
    return null;
  }
}

export function aktifOturum(): Oturum | null {
  const sonuc = oturumSemasi.safeParse(jsonOku(AKTIF_OTURUM_ANAHTARI));
  return sonuc.success ? sonuc.data : null;
}

/** Tamamlanmış oturumlar, en yeni başta. Bozuk kayıtlar atlanır. */
export function oturumlariOku(): Oturum[] {
  const veri = jsonOku(OTURUMLAR_ANAHTARI);
  if (!Array.isArray(veri)) return [];
  return veri
    .flatMap((kayit) => {
      const sonuc = oturumSemasi.safeParse(kayit);
      return sonuc.success ? [sonuc.data] : [];
    })
    .slice(0, EN_FAZLA_OTURUM);
}

function arsivle(oturum: Oturum): void {
  const liste = [oturum, ...oturumlariOku()].slice(0, EN_FAZLA_OTURUM);
  hamYaz(OTURUMLAR_ANAHTARI, JSON.stringify(liste));
}

/**
 * Yeni aktif oturum açar. Yarım kalmış ve içinde gerçek bir çalışma
 * (yalnız `kart_basladi` değil) olan oturum kaybolmaması için geçmişe taşınır.
 */
export function oturumBaslat(ders: Ders, simdi: number): Oturum {
  const onceki = aktifOturum();
  if (onceki?.olaylar.some((o) => o.tip !== "kart_basladi")) arsivle(onceki);

  const oturum: Oturum = {
    id: `${simdi.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    ders,
    baslangic: simdi,
    olaylar: [],
  };
  hamYaz(AKTIF_OTURUM_ANAHTARI, JSON.stringify(oturum));
  return oturum;
}

/** Şemaya uymayan olay veya aktif oturum yoksa hiçbir şey yazmaz (`false`). */
export function olayEkle(olay: OturumOlayi): boolean {
  const sonuc = oturumOlayiSemasi.safeParse(olay);
  const oturum = aktifOturum();
  if (!sonuc.success || !oturum) return false;

  oturum.olaylar.push(sonuc.data);
  hamYaz(AKTIF_OTURUM_ANAHTARI, JSON.stringify(oturum));
  return true;
}

type ZamansizOlay<T = OturumOlayi> = T extends unknown ? Omit<T, "zaman"> : never;

/** `olayEkle` gibi; olay zamanını kendisi ekler (bileşenler render saflığı için bunu kullanır). */
export function olayEkleSimdi(olay: ZamansizOlay): boolean {
  return olayEkle({ ...olay, zaman: Date.now() } as OturumOlayi);
}

/** Aktif oturuma `oturum_bitti` ekler ve geçmişe taşır. */
export function oturumuBitir(simdi: number): Oturum | null {
  if (!olayEkle({ tip: "oturum_bitti", zaman: simdi })) return null;
  const oturum = aktifOturum();
  if (!oturum) return null;
  arsivle(oturum);
  hamYaz(AKTIF_OTURUM_ANAHTARI, null);
  return oturum;
}
