export type ErimeAsama = "tam" | "eriyor" | "birikinti";
export type SabitSeviye = 0 | 25 | 50 | 75 | 100;

export interface ErimeSecenekleri {
  /** Odak modu veya prefers-reduced-motion aktifken true */
  sabit?: boolean;
}

export interface ErimeDurumu {
  /** 0..1 arası etkin kalan süre oranı (sabit modda 4 basamağa yuvarlanır) */
  oran: number;
  /** Topun dikey ölçeği (0..1) */
  olcekY: number;
  /** Topun yatay ölçeği (0..1.12); eridikçe alttan hafif yayılır */
  olcekX: number;
  /** Külah kenarındaki damla sayısı (0..3; sabit modda her zaman 0) */
  damlaSayisi: number;
  /** Son %20'de veya süre bitince küçük birikinti görünümü */
  birikinti: boolean;
  /** Görsel aşama */
  asama: ErimeAsama;
  /** 4 sabit basamak (100/75/50/25) ve bitiş (0) seviyesi */
  seviye: SabitSeviye;
}

/**
 * Kalan süre oranını (0..1) 4 sabit basamağa (100/75/50/25) veya bitişte 0'a indirger.
 * Örnek: 0.62 -> 50 (0.5 seviyesi).
 */
export function basamakliSeviye(oran: number): SabitSeviye {
  if (!Number.isFinite(oran) || oran <= 0) return 0;
  const kisitli = Math.min(1, oran);
  const yuvarlanmis = Math.round(kisitli * 4) * 25;
  if (yuvarlanmis <= 25) return 25;
  if (yuvarlanmis === 50) return 50;
  if (yuvarlanmis === 75) return 75;
  return 100;
}

/**
 * Kalan süre oranından (0..1) dondurmanın erime durumunu hesaplar.
 * Saf fonksiyondur; yan etkisi yoktur.
 */
export function erimeDurumu(
  oran: number,
  secenekler: ErimeSecenekleri = {},
): ErimeDurumu {
  const sabit = Boolean(secenekler.sabit);
  const guvenli = Number.isFinite(oran) ? Math.max(0, Math.min(1, oran)) : 0;
  const seviye = basamakliSeviye(guvenli);

  if (sabit) {
    const sabitOran = seviye / 100;
    if (seviye === 0) {
      return {
        oran: 0,
        olcekY: 0,
        olcekX: 0,
        damlaSayisi: 0,
        birikinti: true,
        asama: "birikinti",
        seviye: 0,
      };
    }

    return {
      oran: sabitOran,
      olcekY: sabitOran,
      olcekX: Number((1 + (1 - sabitOran) * 0.1).toFixed(3)),
      damlaSayisi: 0,
      birikinti: false,
      asama: seviye === 100 ? "tam" : "eriyor",
      seviye,
    };
  }

  if (guvenli === 0) {
    return {
      oran: 0,
      olcekY: 0,
      olcekX: 0,
      damlaSayisi: 0,
      birikinti: true,
      asama: "birikinti",
      seviye: 0,
    };
  }

  const birikinti = guvenli <= 0.2;
  const olcekY = birikinti
    ? Number((guvenli * 1.25).toFixed(3))
    : Number((0.1 + guvenli * 0.9).toFixed(3));
  const olcekX = birikinti
    ? Number((1.05 + (0.2 - guvenli) * 0.35).toFixed(3))
    : Number((1 + (1 - guvenli) * 0.12).toFixed(3));

  let damlaSayisi = 0;
  if (birikinti) {
    damlaSayisi = 1;
  } else if (guvenli >= 0.95) {
    damlaSayisi = 0;
  } else if (guvenli >= 0.7) {
    damlaSayisi = 1;
  } else if (guvenli >= 0.45) {
    damlaSayisi = 2;
  } else {
    damlaSayisi = 3;
  }

  const asama: ErimeAsama =
    guvenli >= 0.999 ? "tam" : birikinti ? "birikinti" : "eriyor";

  return {
    oran: guvenli,
    olcekY,
    olcekX,
    damlaSayisi,
    birikinti,
    asama,
    seviye,
  };
}
