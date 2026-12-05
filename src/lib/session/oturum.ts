import { odevSemasi, oturumOlayiSemasi, oturumSemasi } from "@/lib/schema";
import type { Ders, Odev, Oturum, OturumOlayi } from "@/lib/types";

export const AKTIF_OTURUM_ANAHTARI = "adimadim.oturum.aktif";
export const OTURUMLAR_ANAHTARI = "adimadim.oturumlar";
export const EN_FAZLA_OTURUM = 30;
const AKTIF_ODEV_ANAHTARI = "adimadim.odev.aktif";
/** Oturum kimliği → ödev başlığı. Oturum kaydının şekli değişmesin diye ayrı tutulur. */
const ODEV_BASLIKLARI_ANAHTARI = "adimadim.oturum.basliklar";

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

function aktifOdev(): Odev | null {
  const sonuc = odevSemasi.safeParse(jsonOku(AKTIF_ODEV_ANAHTARI));
  return sonuc.success ? sonuc.data : null;
}

function basliklariOku(): Record<string, unknown> {
  const veri = jsonOku(ODEV_BASLIKLARI_ANAHTARI);
  return veri && typeof veri === "object" && !Array.isArray(veri)
    ? (veri as Record<string, unknown>)
    : {};
}

function basligiKaydet(oturum: Oturum): void {
  const odev = aktifOdev();
  if (!odev || odev.ders !== oturum.ders) return;
  const kayitlar = [...Object.entries(basliklariOku()), [oturum.id, odev.baslik]];
  // Geçmiş + aktif oturumdan fazlası tutulmaz.
  hamYaz(
    ODEV_BASLIKLARI_ANAHTARI,
    JSON.stringify(Object.fromEntries(kayitlar.slice(-(EN_FAZLA_OTURUM + 1)))),
  );
}

/** Oturumun ödevi hâlâ aktif ödevse (başlık + ders) onu döndürür; emin değilse `undefined`. */
export function oturumunOdevi(oturum: Oturum): Odev | undefined {
  const odev = aktifOdev();
  if (!odev || odev.ders !== oturum.ders) return undefined;
  return basliklariOku()[oturum.id] === odev.baslik ? odev : undefined;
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
  basligiKaydet(oturum);
  return oturum;
}

/** Şemaya uymayan olay veya aktif oturum yoksa hiçbir şey yazmaz (`false`). */
export function olayEkle(olay: OturumOlayi): boolean {
  const sonuc = oturumOlayiSemasi.safeParse(olay);
  const ham = jsonOku(AKTIF_OTURUM_ANAHTARI);
  const oturumSonuc = oturumSemasi.safeParse(ham);
  if (!sonuc.success || !oturumSonuc.success) return false;

  const oturum = oturumSonuc.data;
  oturum.olaylar.push(sonuc.data);
  const kayit: Record<string, unknown> = { ...oturum };
  if (ham && typeof ham === "object" && !Array.isArray(ham)) {
    const hamKayit = ham as Record<string, unknown>;
    if (typeof hamKayit.odevImzasi === "string") {
      kayit.odevImzasi = hamKayit.odevImzasi;
    }
    if (typeof hamKayit.soruIndeks === "number") {
      kayit.soruIndeks = hamKayit.soruIndeks;
    }
  }
  hamYaz(AKTIF_OTURUM_ANAHTARI, JSON.stringify(kayit));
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
