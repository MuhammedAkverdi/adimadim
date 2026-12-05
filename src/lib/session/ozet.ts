import type { Ders, Odev, Oturum } from "@/lib/types";

export const BOS_OZET = "Henüz tamamlanan bir çalışma yok.";

export interface OturumSayilari {
  /** Toplam soru (ödev verilmediyse oturumda görülen soru sayısı). */
  soru: number;
  /** Doğru cevaplanan veya "kendin işaretle" ile tamamlanan soru. */
  dogru: number;
  /** `dogru` içinden hiç ipucu açılmadan tamamlananlar. */
  kendiBasina: number;
  enCokIpucu: { soruNo: number; adet: number } | null;
  /** Molalar hariç çalışma süresi (dakika, yuvarlanmış). */
  dakika: number;
  mola: number;
}

export function oturumSayilari(oturum: Oturum, odev?: Odev): OturumSayilari {
  const gorulen: string[] = [];
  const cozulen = new Set<string>();
  const ipuclari = new Map<string, Set<number>>();
  let mola = 0;
  let molaBasi: number | null = null;
  let molaSuresi = 0;
  let sonZaman = oturum.baslangic;

  for (const olay of oturum.olaylar) {
    sonZaman = Math.max(sonZaman, olay.zaman);

    if ("soru_id" in olay && !gorulen.includes(olay.soru_id)) {
      gorulen.push(olay.soru_id);
    }

    if (olay.tip === "kendin_isaretledi") {
      cozulen.add(olay.soru_id);
    } else if (olay.tip === "cevap_verildi" && olay.dogru) {
      cozulen.add(olay.soru_id);
    } else if (olay.tip === "ipucu_acildi") {
      const seviyeler = ipuclari.get(olay.soru_id) ?? new Set<number>();
      seviyeler.add(olay.seviye);
      ipuclari.set(olay.soru_id, seviyeler);
    } else if (olay.tip === "mola_basladi") {
      mola += 1;
      molaBasi = olay.zaman;
    } else if (olay.tip === "mola_bitti" && molaBasi !== null) {
      molaSuresi += Math.max(0, olay.zaman - molaBasi);
      molaBasi = null;
    }
  }
  if (molaBasi !== null) molaSuresi += Math.max(0, sonZaman - molaBasi);

  // Ödev yalnızca oturumdaki bütün sorular onda varsa kullanılır.
  const uyanOdev =
    odev && gorulen.every((id) => odev.sorular.some((s) => s.id === id))
      ? odev
      : undefined;
  const soruNo = (id: string) =>
    uyanOdev?.sorular.find((s) => s.id === id)?.no ?? gorulen.indexOf(id) + 1;

  let enCokIpucu: OturumSayilari["enCokIpucu"] = null;
  for (const [id, seviyeler] of ipuclari) {
    if (!enCokIpucu || seviyeler.size > enCokIpucu.adet) {
      enCokIpucu = { soruNo: soruNo(id), adet: seviyeler.size };
    }
  }

  return {
    soru: uyanOdev?.sorular.length ?? gorulen.length,
    dogru: cozulen.size,
    kendiBasina: [...cozulen].filter((id) => !ipuclari.has(id)).length,
    enCokIpucu,
    dakika: Math.round(Math.max(0, sonZaman - oturum.baslangic - molaSuresi) / 60000),
    mola,
  };
}

/** `oturum_bitti` olayı olmayan oturum yarım kalmıştır. */
export function yarimMi(oturum: Oturum): boolean {
  return !oturum.olaylar.some((o) => o.tip === "oturum_bitti");
}

/**
 * Kutlama ekranı için çocuğa dönük cümle. `oturumlar` en yeni başta gelir.
 * Bugün başlayıp tamamlanmış oturum yoksa `null`.
 */
export function kutlamaMesaji(oturumlar: Oturum[], simdi: number): string | null {
  const son = oturumlar.find((o) => o.olaylar.some((e) => e.tip === "oturum_bitti"));
  if (!son || new Date(son.baslangic).toDateString() !== new Date(simdi).toDateString()) {
    return null;
  }

  const s = oturumSayilari(son);
  if (s.kendiBasina > 0) return `Bugün ${s.kendiBasina} soruyu kendin çözdün!`;
  if (s.dogru > 0) return `Bugün ${s.dogru} soruyu ipuçlarıyla çözdün!`;
  return "Bugün sorularının üzerinde çalıştın!";
}

const BIRLER_EKI =["", "ini", "sini", "ünü", "ünü", "ini", "sını", "sini", "ini", "unu"];
const ONLAR_EKI: Record<number, string> = { 10: "unu", 20: "sini", 30: "unu" };

/** 1–39 arası sayıya belirtme eki: 5 → "5'ini". */
function sayiyaEk(n: number): string {
  const ek = n % 10 === 0 ? ONLAR_EKI[n] : BIRLER_EKI[n % 10];
  return ek ? `${n}'${ek}` : `${n} tane soruyu`;
}

/**
 * Veli için sayıma dayalı özet (AI yok, değerlendirme dili yok).
 * Olay varsa tam 3 satır, yoksa tek satır döner.
 * `simdi` verilir ve oturum başka bir güne aitse "Bugün" denmez.
 */
export function ozetCikar(
  oturum: Oturum | null | undefined,
  odev?: Odev,
  simdi?: number,
): string[] {
  if (!oturum || !oturum.olaylar.some((o) => o.tip !== "oturum_bitti")) {
    return [BOS_OZET];
  }

  const s = oturumSayilari(oturum, odev);
  const bugunMu =
    simdi === undefined ||
    new Date(simdi).toDateString() === new Date(oturum.baslangic).toDateString();
  const bas = bugunMu ? "Bugün" : "Bu çalışmada";

  // Ödevin tamamı görülmediyse toplam sayı "üzerinde çalışıldı" diye yazılmaz.
  const gorulen = oturumSayilari(oturum).soru;
  const cozum =
    s.kendiBasina > 0
      ? `${bas} ${s.soru} sorudan ${sayiyaEk(s.kendiBasina)} kendi başına çözdü.`
      : gorulen < s.soru
        ? `${bas} ${s.soru} sorudan ${gorulen} tanesi üzerinde çalıştı.`
        : `${bas} ${s.soru} soru üzerinde çalıştı.`;
  const ipucu = s.enCokIpucu
    ? `En çok ipucu istediği soru: ${s.enCokIpucu.soruNo}. soru (${s.enCokIpucu.adet} ipucu).`
    : "Hiç ipucu istemedi.";
  const sure = s.dakika < 1 ? "1 dakikadan az" : `${s.dakika} dakika`;
  const mola = s.mola > 0 ? `${s.mola} mola verdi` : "mola vermedi";

  return [cozum, ipucu, `Toplam ${sure} çalıştı, ${mola}.`];
}

export const ICGORU_MAKS_OTURUM = 10;
export const ICGORU_MAKS_ODEV_BASLIGI = 80;
export const ICGORU_MAKS_SORU_GOVDESI = 120;
export const ICGORU_MAKS_ZOR_SORU = 2;

export interface IcgoruOturumOzeti {
  ders: Ders;
  tarih: string;
  odevBasligi?: string;
  soruSayisi: number;
  kendiCozdugu: number;
  ipucuSayisi: number;
  enCokIpucuSorusu?: string;
  zorSorular?: string[];
  sureDakika: number;
  molaSayisi: number;
}

function metniKisalt(metin: string, maks: number): string {
  return metin.replace(/\s+/g, " ").trim().slice(0, maks).trim();
}

function gunFormati(zaman: number): string {
  const tarih = new Date(zaman);
  if (Number.isNaN(tarih.getTime())) return "1970-01-01";
  const yil = tarih.getFullYear();
  const ay = String(tarih.getMonth() + 1).padStart(2, "0");
  const gun = String(tarih.getDate()).padStart(2, "0");
  return `${yil}-${ay}-${gun}`;
}

/**
 * Tek bir oturumdan AI içgörüsü için yalnız sayısal/kısa özet çıkarır (kişisel veri, kimlik veya ham olay listesi yok).
 */
export function icgoruOturumOzetiCikar(
  oturum: Oturum,
  odev?: Odev,
): IcgoruOturumOzeti {
  const s = oturumSayilari(oturum, odev);
  const gorulen: string[] = [];
  const ipuclari = new Map<string, Set<number>>();
  const yanlislar = new Map<string, number>();

  for (const olay of oturum.olaylar) {
    if ("soru_id" in olay && !gorulen.includes(olay.soru_id)) {
      gorulen.push(olay.soru_id);
    }
    if (olay.tip === "ipucu_acildi") {
      const seviyeler = ipuclari.get(olay.soru_id) ?? new Set<number>();
      seviyeler.add(olay.seviye);
      ipuclari.set(olay.soru_id, seviyeler);
    } else if (olay.tip === "cevap_verildi" && !olay.dogru) {
      yanlislar.set(olay.soru_id, (yanlislar.get(olay.soru_id) ?? 0) + 1);
    }
  }

  let ipucuSayisi = 0;
  let enCokSoruId: string | null = null;
  let enCokAdet = 0;
  for (const [id, seviyeler] of ipuclari) {
    ipucuSayisi += seviyeler.size;
    if (seviyeler.size > enCokAdet) {
      enCokAdet = seviyeler.size;
      enCokSoruId = id;
    }
  }

  const uyanOdev =
    odev && gorulen.every((id) => odev.sorular.some((soru) => soru.id === id))
      ? odev
      : undefined;

  const temizBaslik = uyanOdev
    ? metniKisalt(uyanOdev.baslik, ICGORU_MAKS_ODEV_BASLIGI)
    : "";

  const hamGovde =
    enCokSoruId && uyanOdev
      ? uyanOdev.sorular.find((soru) => soru.id === enCokSoruId)?.govde
      : undefined;
  const temizGovde = hamGovde
    ? metniKisalt(hamGovde, ICGORU_MAKS_SORU_GOVDESI)
    : "";

  const zorSorular: string[] = [];
  if (uyanOdev) {
    const zorlukSirasi = gorulen
      .map((id, indeks) => {
        const ipucuAdet = ipuclari.get(id)?.size ?? 0;
        const yanlisAdet = yanlislar.get(id) ?? 0;
        return {
          id,
          indeks,
          ipucuAdet,
          yanlisAdet,
          puan: ipucuAdet + yanlisAdet,
        };
      })
      .filter((kayit) => kayit.puan > 0)
      .sort(
        (a, b) =>
          b.puan - a.puan ||
          b.ipucuAdet - a.ipucuAdet ||
          b.yanlisAdet - a.yanlisAdet ||
          a.indeks - b.indeks,
      );

    for (const kayit of zorlukSirasi) {
      if (zorSorular.length >= ICGORU_MAKS_ZOR_SORU) break;
      const govde = uyanOdev.sorular.find((soru) => soru.id === kayit.id)?.govde;
      const temiz = govde ? metniKisalt(govde, ICGORU_MAKS_SORU_GOVDESI) : "";
      if (temiz.length > 0 && !zorSorular.includes(temiz)) {
        zorSorular.push(temiz);
      }
    }
  }

  const ozet: IcgoruOturumOzeti = {
    ders: oturum.ders,
    tarih: gunFormati(oturum.baslangic),
    soruSayisi: s.soru,
    kendiCozdugu: s.kendiBasina,
    ipucuSayisi,
    sureDakika: s.dakika,
    molaSayisi: s.mola,
  };

  if (temizBaslik.length > 0) {
    ozet.odevBasligi = temizBaslik;
  }

  if (temizGovde.length > 0) {
    ozet.enCokIpucuSorusu = temizGovde;
  }

  if (zorSorular.length > 0) {
    ozet.zorSorular = zorSorular;
  }

  return ozet;
}

/**
 * En güncel en fazla 10 oturumun AI içgörü girdisini çıkarır.
 */
export function icgoruGirdisiCikar(
  oturumlar: readonly Oturum[],
  odevBul?: (oturum: Oturum) => Odev | undefined,
): IcgoruOturumOzeti[] {
  return [...oturumlar]
    .filter((oturum) => oturum.olaylar.length > 0)
    .sort((a, b) => b.baslangic - a.baslangic)
    .slice(0, ICGORU_MAKS_OTURUM)
    .map((oturum) => icgoruOturumOzetiCikar(oturum, odevBul?.(oturum)));
}
