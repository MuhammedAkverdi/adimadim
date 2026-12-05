import { gruplaraBol } from "@/lib/schema";
import type { CevapTuru, IpucuSeviyesi, Soru } from "@/lib/types";
import type { CevapKontrolSonucu } from "./cevap";

export const MOLA_GRUP_BOYUTU = 3;
export const MAKS_YANLIS_DENEME = 3;
export const MAKS_IPUCU_SEVIYESI = 3;

export type AkisAsamasi = "kart" | "ipucu" | "dogru" | "mola" | "bitti";

export type MolaDonus = "sonraki" | "ayni";

export interface AkisDurumu {
  toplamSoru: number;
  grupBoyutlari: number[];
  soruMikroAdimSayilari: number[];
  soruAdimIpucuSayilari?: number[][];
  grupIndeks: number;
  grupIciIndeks: number;
  soruIndeks: number;
  mikroAdimIndeks: number;
  mikroAdimSayisi: number;
  asama: AkisAsamasi;
  ipucuSeviyesi: 0 | IpucuSeviyesi;
  yanlisSayisi: number;
  sonrakiMumkun: boolean;
  geriBildirimMesaji: string | null;
  molaDonus: MolaDonus;
  tamamlananSoruSayisi: number;
  cozulenSoruIndeksleri: number[];
  toplamIpucuSayisi: number;
  toplamMolaSayisi: number;
}

export type AkisEylemi =
  | { tip: "IPUCU_ISTE"; maksIpucu?: number }
  | { tip: "IPUCU_KAPAT" }
  | { tip: "MIKRO_ADIM_ILERLE" }
  | { tip: "CEVAP_SONUCU"; sonuc: CevapKontrolSonucu; cevapTuru?: CevapTuru }
  | { tip: "KENDIN_ISARETLE" }
  | { tip: "SONRAKI_KART" }
  | { tip: "KARTA_GIT"; indeks: number }
  | { tip: "MOLA_ISTE" }
  | { tip: "MOLA_BITIR" };

/**
 * Verilen soru listesi için matematik akışı başlangıç durumunu oluşturur.
 * Durum nesnesi hiçbir doğru cevap ya da ara değer barındırmaz.
 */
export function akisBaslat(
  sorular: readonly Soru[],
  baslangicSoruIndeks = 0,
  cozulenler?: readonly number[],
): AkisDurumu {
  if (!Array.isArray(sorular) || sorular.length === 0) {
    throw new Error("Akış başlatmak için en az bir soru gereklidir.");
  }

  const gruplar = gruplaraBol(sorular, MOLA_GRUP_BOYUTU);
  const grupBoyutlari = gruplar.map((grup) => grup.length);
  const soruMikroAdimSayilari = sorular.map((s) =>
    Math.max(1, s.mikro_adimlar.length),
  );
  const soruAdimIpucuSayilari = sorular.map((s) =>
    s.mikro_adimlar.map((a: Soru["mikro_adimlar"][number]) =>
      Math.max(0, Math.min(a.sokratik_ipuclari.length, MAKS_IPUCU_SEVIYESI)),
    ),
  );
  const guvenliIndeks = Number.isFinite(baslangicSoruIndeks)
    ? Math.max(0, Math.min(Math.floor(baslangicSoruIndeks), sorular.length - 1))
    : 0;
  const guvenliCozulenler = Array.isArray(cozulenler)
    ? Array.from(
        new Set(
          cozulenler.filter(
            (i) => Number.isInteger(i) && i >= 0 && i < sorular.length,
          ),
        ),
      ).sort((a, b) => a - b)
    : [];

  return {
    toplamSoru: sorular.length,
    grupBoyutlari,
    soruMikroAdimSayilari,
    soruAdimIpucuSayilari,
    grupIndeks: Math.floor(guvenliIndeks / MOLA_GRUP_BOYUTU),
    grupIciIndeks: guvenliIndeks % MOLA_GRUP_BOYUTU,
    soruIndeks: guvenliIndeks,
    mikroAdimIndeks: 0,
    mikroAdimSayisi: soruMikroAdimSayilari[guvenliIndeks] ?? 1,
    asama: "kart",
    ipucuSeviyesi: 0,
    yanlisSayisi: 0,
    sonrakiMumkun: false,
    geriBildirimMesaji: null,
    molaDonus: "sonraki",
    tamamlananSoruSayisi: guvenliCozulenler.length,
    cozulenSoruIndeksleri: guvenliCozulenler,
    toplamIpucuSayisi: 0,
    toplamMolaSayisi: 0,
  };
}

function yeniKartDurumu(
  durum: AkisDurumu,
  yeniSoruIndeks: number,
  yeniGrupIndeks: number,
  yeniGrupIciIndeks: number,
): AkisDurumu {
  const cozulmusMu = durum.cozulenSoruIndeksleri.includes(yeniSoruIndeks);
  return {
    ...durum,
    grupIndeks: yeniGrupIndeks,
    grupIciIndeks: yeniGrupIciIndeks,
    soruIndeks: yeniSoruIndeks,
    mikroAdimIndeks: 0,
    mikroAdimSayisi: durum.soruMikroAdimSayilari[yeniSoruIndeks] ?? 1,
    asama: cozulmusMu ? "dogru" : "kart",
    ipucuSeviyesi: 0,
    yanlisSayisi: 0,
    sonrakiMumkun: cozulmusMu,
    geriBildirimMesaji: cozulmusMu ? "Harika!" : null,
    molaDonus: "sonraki",
  };
}

function soruTamamlandiIsaretle(durum: AkisDurumu): {
  cozulenSoruIndeksleri: number[];
  tamamlananSoruSayisi: number;
} {
  if (durum.cozulenSoruIndeksleri.includes(durum.soruIndeks)) {
    return {
      cozulenSoruIndeksleri: durum.cozulenSoruIndeksleri,
      tamamlananSoruSayisi: durum.tamamlananSoruSayisi,
    };
  }
  return {
    cozulenSoruIndeksleri: [...durum.cozulenSoruIndeksleri, durum.soruIndeks],
    tamamlananSoruSayisi: durum.tamamlananSoruSayisi + 1,
  };
}

/**
 * Matematik tek kart akışı için saf durum makinesi reducer'ı.
 */
export function akisReducer(
  durum: AkisDurumu,
  eylem: AkisEylemi,
  maksIpucu?: number,
): AkisDurumu {
  switch (eylem.tip) {
    case "IPUCU_ISTE": {
      if (
        (durum.asama !== "kart" && durum.asama !== "ipucu") ||
        durum.yanlisSayisi >= MAKS_YANLIS_DENEME
      ) {
        return durum;
      }
      const hamTavan =
        eylem.maksIpucu ??
        maksIpucu ??
        durum.soruAdimIpucuSayilari?.[durum.soruIndeks]?.[
          durum.mikroAdimIndeks
        ] ??
        MAKS_IPUCU_SEVIYESI;
      const tavan = Number.isFinite(hamTavan)
        ? Math.max(0, Math.min(Math.floor(hamTavan), MAKS_IPUCU_SEVIYESI))
        : MAKS_IPUCU_SEVIYESI;

      if (tavan <= 0) {
        return durum;
      }
      if (durum.ipucuSeviyesi >= tavan) {
        return {
          ...durum,
          asama: "ipucu",
          ipucuSeviyesi: tavan as IpucuSeviyesi,
        };
      }
      const yeniSeviye = (durum.ipucuSeviyesi + 1) as IpucuSeviyesi;
      return {
        ...durum,
        asama: "ipucu",
        ipucuSeviyesi: yeniSeviye,
        toplamIpucuSayisi: durum.toplamIpucuSayisi + 1,
      };
    }

    case "IPUCU_KAPAT": {
      if (durum.asama !== "ipucu") {
        return durum;
      }
      return {
        ...durum,
        asama: "kart",
      };
    }

    case "MIKRO_ADIM_ILERLE": {
      if (durum.asama !== "kart" && durum.asama !== "ipucu") {
        return durum;
      }
      if (durum.mikroAdimIndeks >= durum.mikroAdimSayisi - 1) {
        return durum;
      }
      return {
        ...durum,
        mikroAdimIndeks: durum.mikroAdimIndeks + 1,
        ipucuSeviyesi: 0,
        asama: "kart",
      };
    }

    case "CEVAP_SONUCU": {
      if (
        (durum.asama !== "kart" && durum.asama !== "ipucu") ||
        durum.yanlisSayisi >= MAKS_YANLIS_DENEME
      ) {
        return durum;
      }
      if (eylem.sonuc === "gecersiz") {
        return {
          ...durum,
          asama: "kart",
          geriBildirimMesaji:
            eylem.cevapTuru === "secenek"
              ? "Önce bir seçenek seç, sonra kontrol edelim."
              : "Kutuya geçerli bir cevap yazıp tekrar deneyelim.",
        };
      }
      if (eylem.sonuc === "dogru") {
        return {
          ...durum,
          asama: "dogru",
          sonrakiMumkun: true,
          geriBildirimMesaji: "Harika!",
          ...soruTamamlandiIsaretle(durum),
        };
      }
      // sonuc === "yanlis"
      const yeniYanlis = durum.yanlisSayisi + 1;
      if (yeniYanlis >= MAKS_YANLIS_DENEME) {
        return {
          ...durum,
          asama: "kart",
          yanlisSayisi: yeniYanlis,
          sonrakiMumkun: true,
          geriBildirimMesaji: "Bu soruya velinle birlikte bakın.",
        };
      }
      return {
        ...durum,
        asama: "kart",
        yanlisSayisi: yeniYanlis,
        geriBildirimMesaji: "Bir daha bakalım.",
      };
    }

    case "KENDIN_ISARETLE": {
      if (durum.asama !== "kart" && durum.asama !== "ipucu") {
        return durum;
      }
      return {
        ...durum,
        asama: "dogru",
        sonrakiMumkun: true,
        geriBildirimMesaji: "Harika!",
        ...soruTamamlandiIsaretle(durum),
      };
    }

    case "SONRAKI_KART": {
      const gecebilir =
        durum.asama === "dogru" ||
        (durum.asama === "kart" && durum.sonrakiMumkun);
      if (!gecebilir) {
        return durum;
      }

      const sonSoruMu = durum.soruIndeks >= durum.toplamSoru - 1;
      if (sonSoruMu) {
        return {
          ...durum,
          asama: "bitti",
          sonrakiMumkun: false,
          geriBildirimMesaji: null,
        };
      }

      const mevcutGrupBoyutu = durum.grupBoyutlari[durum.grupIndeks] ?? MOLA_GRUP_BOYUTU;
      const grupBittiMi = durum.grupIciIndeks >= mevcutGrupBoyutu - 1;
      const sonrakiGrupVarMi = durum.grupIndeks < durum.grupBoyutlari.length - 1;

      if (grupBittiMi && sonrakiGrupVarMi) {
        return {
          ...durum,
          asama: "mola",
          molaDonus: "sonraki",
          sonrakiMumkun: false,
          geriBildirimMesaji: null,
          toplamMolaSayisi: durum.toplamMolaSayisi + 1,
        };
      }

      return yeniKartDurumu(
        durum,
        durum.soruIndeks + 1,
        durum.grupIndeks,
        durum.grupIciIndeks + 1,
      );
    }

    case "KARTA_GIT": {
      if (
        durum.asama !== "kart" &&
        durum.asama !== "ipucu" &&
        durum.asama !== "dogru"
      ) {
        return durum;
      }
      if (
        !Number.isInteger(eylem.indeks) ||
        eylem.indeks < 0 ||
        eylem.indeks >= durum.toplamSoru ||
        eylem.indeks === durum.soruIndeks
      ) {
        return durum;
      }
      let kalan = eylem.indeks;
      let yeniGrupIndeks = 0;
      while (
        yeniGrupIndeks < durum.grupBoyutlari.length - 1 &&
        kalan >= durum.grupBoyutlari[yeniGrupIndeks]
      ) {
        kalan -= durum.grupBoyutlari[yeniGrupIndeks];
        yeniGrupIndeks += 1;
      }
      return yeniKartDurumu(durum, eylem.indeks, yeniGrupIndeks, kalan);
    }

    case "MOLA_ISTE": {
      if (durum.asama !== "kart") {
        return durum;
      }
      return {
        ...durum,
        asama: "mola",
        molaDonus: "ayni",
        toplamMolaSayisi: durum.toplamMolaSayisi + 1,
      };
    }

    case "MOLA_BITIR": {
      if (durum.asama !== "mola") {
        return durum;
      }
      if (durum.molaDonus === "ayni") {
        return {
          ...durum,
          asama: "kart",
          molaDonus: "sonraki",
        };
      }
      const yeniSoruIndeks = durum.soruIndeks + 1;
      if (yeniSoruIndeks >= durum.toplamSoru) {
        return {
          ...durum,
          asama: "bitti",
          sonrakiMumkun: false,
          geriBildirimMesaji: null,
        };
      }
      return yeniKartDurumu(durum, yeniSoruIndeks, durum.grupIndeks + 1, 0);
    }
  }
}
