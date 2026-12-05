import { fotoKucult } from "@/components/parent/fotoKucult";
import type { Soru } from "@/lib/types";

export const CANLI_IPUCU_ZAMAN_ASIMI_MS = 8_000;
export const DEFTER_ISTEMCI_ZAMAN_ASIMI_MS = 25_000;
export const MAKS_ANLATIM_UZUNLUGU = 300;

export interface IpucuSoruYuk {
  govde: string;
  dogru_cevap: string;
  ara_degerler?: string[];
  secenekler?: string[];
}

export interface DefterSoruYuk {
  govde: string;
  dogru_cevap?: string;
  ara_degerler?: string[];
  secenekler?: string[];
}

export interface DefterYanitiVeri {
  durum: "tamam" | "hata_bulundu" | "dogru_yolda" | "okunamadi";
  adim_aciklamasi: string;
  sokratik_soru: string;
  tesvik: string;
}

export type DefterIstemciSonucu =
  | { tamam: true; yanit: DefterYanitiVeri }
  | { tamam: false; mesaj: string };

export const DEFTER_FALLBACK_MESAJ =
  "Şu an defterine bakamadım. Biraz sonra tekrar deneyebilirsin.";

export const CEVAP_FALLBACK_MESAJ =
  "Şu an cevabına bakamadım. Biraz sonra tekrar deneyebilirsin.";

export const DEFTER_OKUNAMADI_MESAJ =
  "Fotoğraf net değil, biraz yaklaştırıp tekrar çeker misin?";

function araDegerleriTopla(soru: Soru): string[] {
  const degerler: string[] = [];
  for (const adim of soru.mikro_adimlar) {
    const temiz = adim.dogru_ara_deger?.trim();
    if (temiz && temiz.length > 0) {
      degerler.push(temiz.slice(0, 100));
    }
  }
  return degerler.slice(0, 10);
}

export function ipucuSorusuHazirla(soru: Soru): IpucuSoruYuk | null {
  const dogruCevap = soru.dogru_cevap?.trim();
  const govde = soru.govde.trim();
  if (!dogruCevap || !govde) {
    return null;
  }

  const araDegerler = araDegerleriTopla(soru);
  const secenekler = soru.secenekler
    ?.map((s) => `${s.harf}) ${s.metin}`.trim())
    .filter((s) => s.length > 0)
    .slice(0, 10);

  return {
    govde: govde.slice(0, 500),
    dogru_cevap: dogruCevap.slice(0, 200),
    ...(araDegerler.length > 0 ? { ara_degerler: araDegerler } : {}),
    ...(secenekler && secenekler.length > 0 ? { secenekler } : {}),
  };
}

export function defterSorusuHazirla(soru: Soru): DefterSoruYuk | null {
  const govde = soru.govde.trim();
  if (!govde) {
    return null;
  }

  const dogruCevap = soru.dogru_cevap?.trim();
  const araDegerler = araDegerleriTopla(soru);
  const secenekler = soru.secenekler
    ?.map((s) => `${s.harf}) ${s.metin}`.trim())
    .filter((s) => s.length > 0)
    .slice(0, 10);

  return {
    govde: govde.slice(0, 500),
    ...(dogruCevap ? { dogru_cevap: dogruCevap.slice(0, 200) } : {}),
    ...(araDegerler.length > 0 ? { ara_degerler: araDegerler } : {}),
    ...(secenekler && secenekler.length > 0 ? { secenekler } : {}),
  };
}

function zamanAsimliSinyalOlustur(
  zamanAsimiMs: number,
  disSinyal?: AbortSignal,
): { signal: AbortSignal; temizle: () => void } {
  const controller = new AbortController();

  const iptalEt = () => {
    controller.abort();
  };

  if (disSinyal) {
    if (disSinyal.aborted) {
      controller.abort();
    } else {
      disSinyal.addEventListener("abort", iptalEt, { once: true });
    }
  }

  const zamanlayici = setTimeout(() => {
    controller.abort();
  }, zamanAsimiMs);

  return {
    signal: controller.signal,
    temizle: () => {
      clearTimeout(zamanlayici);
      disSinyal?.removeEventListener("abort", iptalEt);
    },
  };
}

export type IpucuYonlendirme = "veli";

export interface CanliIpucuSonucu {
  yanit: string;
  yonlendirme?: IpucuYonlendirme;
}

export interface CanliIpucuIstekSecenekleri {
  soru: Soru;
  cocugunCevabi?: string;
  cocugunAnlattigi?: string;
  oncekiIpuclari?: readonly string[];
  signal?: AbortSignal;
  zamanAsimiMs?: number;
}

const veliYonlendirmeMetinleri = new Set<string>();

function yonlendirmeOku(deger: unknown): IpucuYonlendirme | undefined {
  return deger === "veli" ? "veli" : undefined;
}

export function veliYonlendirmesiMi(mesaj: string | null | undefined): boolean {
  const temiz = mesaj?.trim();
  return Boolean(temiz && veliYonlendirmeMetinleri.has(temiz));
}

export function veliYonlendirmeTemizle(): void {
  veliYonlendirmeMetinleri.clear();
}

export async function canliIpucuDetayliIste(
  secenekler: CanliIpucuIstekSecenekleri,
): Promise<CanliIpucuSonucu | null> {
  const soruYuk = ipucuSorusuHazirla(secenekler.soru);
  if (!soruYuk) return null;

  const cocugunCevabi = secenekler.cocugunCevabi?.trim().slice(0, 200);
  const cocugunAnlattigi = secenekler.cocugunAnlattigi
    ?.trim()
    .slice(0, MAKS_ANLATIM_UZUNLUGU);

  if (!cocugunCevabi && !cocugunAnlattigi) {
    return null;
  }

  const oncekiIpuclari = (secenekler.oncekiIpuclari ?? [])
    .map((s) => s.trim().slice(0, 300))
    .filter((s) => s.length > 0)
    .slice(0, 10);

  const govde: Record<string, unknown> = {
    soru: soruYuk,
    ...(cocugunCevabi ? { cocugunCevabi } : {}),
    ...(cocugunAnlattigi ? { cocugunAnlattigi } : {}),
    ...(oncekiIpuclari.length > 0 ? { oncekiIpuclari } : {}),
  };

  const { signal, temizle } = zamanAsimliSinyalOlustur(
    secenekler.zamanAsimiMs ?? CANLI_IPUCU_ZAMAN_ASIMI_MS,
    secenekler.signal,
  );

  try {
    const yanit = await fetch("/api/ipucu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(govde),
      signal,
    });

    if (!yanit.ok) {
      return null;
    }

    const veri: unknown = await yanit.json();
    if (
      veri &&
      typeof veri === "object" &&
      (veri as { tamam?: unknown }).tamam === true &&
      typeof (veri as { yanit?: unknown }).yanit === "string"
    ) {
      const temizYanit = (veri as { yanit: string }).yanit.trim();
      if (temizYanit.length === 0) {
        return null;
      }

      const yonlendirme = yonlendirmeOku(
        (veri as { yonlendirme?: unknown }).yonlendirme,
      );
      if (yonlendirme === "veli") {
        if (veliYonlendirmeMetinleri.size >= 50) {
          veliYonlendirmeMetinleri.clear();
        }
        veliYonlendirmeMetinleri.add(temizYanit);
      } else {
        veliYonlendirmeMetinleri.delete(temizYanit);
      }

      return yonlendirme
        ? { yanit: temizYanit, yonlendirme }
        : { yanit: temizYanit };
    }

    return null;
  } catch {
    return null;
  } finally {
    temizle();
  }
}

export async function canliIpucuIste(
  secenekler: CanliIpucuIstekSecenekleri,
): Promise<string | null> {
  const sonuc = await canliIpucuDetayliIste(secenekler);
  return sonuc ? sonuc.yanit : null;
}

export type DefterKontrolIstekSecenekleri =
  | {
      soru: Soru;
      dosya: File;
      cevap?: undefined;
      signal?: AbortSignal;
      zamanAsimiMs?: number;
    }
  | {
      soru: Soru;
      cevap: string;
      dosya?: undefined;
      signal?: AbortSignal;
      zamanAsimiMs?: number;
    };

function gecerliDefterYanitiMi(deger: unknown): deger is DefterYanitiVeri {
  if (!deger || typeof deger !== "object") return false;
  const kayit = deger as Record<string, unknown>;
  const durum = kayit.durum;
  if (
    durum !== "tamam" &&
    durum !== "hata_bulundu" &&
    durum !== "dogru_yolda" &&
    durum !== "okunamadi"
  ) {
    return false;
  }
  return (
    typeof kayit.adim_aciklamasi === "string" &&
    typeof kayit.sokratik_soru === "string" &&
    typeof kayit.tesvik === "string"
  );
}

export async function defterKontrolIste(
  secenekler: DefterKontrolIstekSecenekleri,
): Promise<DefterIstemciSonucu> {
  const yaziliCevapModu = typeof secenekler.cevap === "string";
  const yedekMesaj = yaziliCevapModu
    ? CEVAP_FALLBACK_MESAJ
    : DEFTER_FALLBACK_MESAJ;

  const soruYuk = defterSorusuHazirla(secenekler.soru);
  if (!soruYuk) {
    return { tamam: false, mesaj: yedekMesaj };
  }

  const form = new FormData();
  if (yaziliCevapModu) {
    const temizCevap = secenekler.cevap.trim().slice(0, 200);
    if (temizCevap.length === 0) {
      return { tamam: false, mesaj: yedekMesaj };
    }
    form.append("cevap", temizCevap);
  } else {
    let gonderilecekDosya: File;
    try {
      gonderilecekDosya = await fotoKucult(secenekler.dosya);
    } catch {
      gonderilecekDosya = secenekler.dosya;
    }
    form.append("gorsel", gonderilecekDosya);
  }
  form.append("soru", JSON.stringify(soruYuk));

  const { signal, temizle } = zamanAsimliSinyalOlustur(
    secenekler.zamanAsimiMs ?? DEFTER_ISTEMCI_ZAMAN_ASIMI_MS,
    secenekler.signal,
  );

  try {
    const yanit = await fetch("/api/defter", {
      method: "POST",
      body: form,
      signal,
    });

    let veri: unknown = null;
    try {
      veri = await yanit.json();
    } catch {
      return { tamam: false, mesaj: yedekMesaj };
    }

    if (
      yanit.ok &&
      veri &&
      typeof veri === "object" &&
      (veri as { tamam?: unknown }).tamam === true &&
      gecerliDefterYanitiMi((veri as { yanit?: unknown }).yanit)
    ) {
      return {
        tamam: true,
        yanit: (veri as { yanit: DefterYanitiVeri }).yanit,
      };
    }

    if (
      veri &&
      typeof veri === "object" &&
      typeof (veri as { mesaj?: unknown }).mesaj === "string" &&
      (veri as { mesaj: string }).mesaj.trim().length > 0
    ) {
      return { tamam: false, mesaj: (veri as { mesaj: string }).mesaj.trim() };
    }

    return { tamam: false, mesaj: yedekMesaj };
  } catch {
    return { tamam: false, mesaj: yedekMesaj };
  } finally {
    temizle();
  }
}
