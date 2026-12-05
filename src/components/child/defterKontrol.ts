import { cevapKontrol } from "@/lib/check";
import type { Soru } from "@/lib/types";
import {
  DEFTER_FALLBACK_MESAJ,
  DEFTER_OKUNAMADI_MESAJ,
  defterKontrolIste,
  type DefterIstemciSonucu,
} from "./canliAi";

export const DEFTER_KONTROL_ZAMAN_ASIMI_MS = 20_000;
export const DEFTER_BEKLEME_MESAJ = "Adım defterine bakıyor…";
export const CEVAP_BEKLEME_MESAJ = "Adım cevabına bakıyor…";
export const BOS_CEVAP_MESAJ = "Cevabı kutuya yazar mısın?";
export const DEFTER_VELI_MESAJ = "Bu soruya velinle birlikte bakın.";
export const DEFTER_KAMERA_YOK_MESAJ =
  "Şu an kamera açılamadı. Velinle birlikte kontrol edebilirsin.";
export const DEFTER_VELI_BUTON_METNI = "Velimle kontrol ettik";
export const DEFTER_BUTON_METNI = "Defterimi kontrol et";
export const DEFTER_YONERGE_METNI =
  "Cevabını defterine yaz, sonra buraya da yaz.";
export const DEFTER_OKU_BUTON_METNI = "Defterimi oku";
export const DEFTER_OKU_BEKLEME_MESAJ = "Adım defterini okuyor…";
export const DEFTER_OKU_TAMAM_EK =
  "Şimdi sonucu kutuya yaz ve Kontrol et'e bas.";
export const DEFTER_OKU_HATA_MESAJ =
  "Şu an defterine bakamadım, kutuya yazarak devam edebilirsin.";

export type DefterKontrolKarari =
  | {
      tip: "tamam";
      tesvik: string;
    }
  | {
      tip: "yanlis";
      mesaj: string;
      altMesaj: string | null;
    }
  | {
      tip: "okunamadi";
      mesaj: string;
    }
  | {
      tip: "hata";
      mesaj: string;
    };

export function defterSonucunuYorumla(
  sonuc: DefterIstemciSonucu,
): DefterKontrolKarari {
  if (!sonuc.tamam) {
    const mesaj = sonuc.mesaj.trim();
    return {
      tip: "hata",
      mesaj: mesaj.length > 0 ? mesaj : DEFTER_FALLBACK_MESAJ,
    };
  }

  const { yanit } = sonuc;
  if (yanit.durum === "tamam") {
    return {
      tip: "tamam",
      tesvik: yanit.tesvik.trim(),
    };
  }

  if (yanit.durum === "okunamadi") {
    return {
      tip: "okunamadi",
      mesaj: DEFTER_OKUNAMADI_MESAJ,
    };
  }

  // hata_bulundu | dogru_yolda
  const aciklama = yanit.adim_aciklamasi.trim();
  const soruMetni = yanit.sokratik_soru.trim();
  const tesvik = yanit.tesvik.trim();

  if (aciklama.length > 0) {
    return {
      tip: "yanlis",
      mesaj: aciklama,
      altMesaj: soruMetni.length > 0 ? soruMetni : null,
    };
  }

  if (soruMetni.length > 0) {
    return {
      tip: "yanlis",
      mesaj: soruMetni,
      altMesaj: null,
    };
  }

  return {
    tip: "yanlis",
    mesaj: tesvik.length > 0 ? tesvik : "Bir daha bakalım.",
    altMesaj: null,
  };
}

export interface KendinDefterKontrolSecenekleri {
  soru: Soru;
  dosya: File;
  signal?: AbortSignal;
  zamanAsimiMs?: number;
}

export async function kendinDefterKontrolEt(
  secenekler: KendinDefterKontrolSecenekleri,
): Promise<DefterKontrolKarari> {
  const sonuc = await defterKontrolIste({
    soru: secenekler.soru,
    dosya: secenekler.dosya,
    signal: secenekler.signal,
    zamanAsimiMs: secenekler.zamanAsimiMs ?? DEFTER_KONTROL_ZAMAN_ASIMI_MS,
  });

  return defterSonucunuYorumla(sonuc);
}

export function yerelKendinCevapKontrol(
  soru: Soru,
  cevap: string,
): "dogru" | "belirsiz" {
  if (!soru.dogru_cevap?.trim()) {
    return "belirsiz";
  }
  const sonuc = cevapKontrol({ ...soru, kontrol: "otomatik" }, cevap);
  return sonuc === "dogru" ? "dogru" : "belirsiz";
}

export interface KendinCevapKontrolSecenekleri {
  soru: Soru;
  cevap: string;
  signal?: AbortSignal;
  zamanAsimiMs?: number;
}

export async function kendinCevapKontrolEt(
  secenekler: KendinCevapKontrolSecenekleri,
): Promise<DefterKontrolKarari> {
  const temiz = secenekler.cevap.trim();
  if (yerelKendinCevapKontrol(secenekler.soru, temiz) === "dogru") {
    return { tip: "tamam", tesvik: "" };
  }

  const sonuc = await defterKontrolIste({
    soru: secenekler.soru,
    cevap: temiz,
    signal: secenekler.signal,
    zamanAsimiMs: secenekler.zamanAsimiMs ?? DEFTER_KONTROL_ZAMAN_ASIMI_MS,
  });

  return defterSonucunuYorumla(sonuc);
}

export function defterOkuMesajiniOlustur(sonuc: DefterIstemciSonucu): string {
  if (!sonuc.tamam) {
    return DEFTER_OKU_HATA_MESAJ;
  }

  const { yanit } = sonuc;
  const aciklama = yanit.adim_aciklamasi.trim();
  const sokratik = yanit.sokratik_soru.trim();
  const tesvik = yanit.tesvik.trim();

  if (yanit.durum === "tamam") {
    return [tesvik, DEFTER_OKU_TAMAM_EK].filter(Boolean).join(" ");
  }

  if (yanit.durum === "okunamadi") {
    return DEFTER_OKUNAMADI_MESAJ;
  }

  if (yanit.durum === "hata_bulundu") {
    return (
      [aciklama, sokratik].filter(Boolean).join(" ") || "Bir daha bakalım."
    );
  }

  return (
    [tesvik, sokratik].filter(Boolean).join(" ") ||
    "Harika gidiyorsun, bir adım daha bakalım."
  );
}
