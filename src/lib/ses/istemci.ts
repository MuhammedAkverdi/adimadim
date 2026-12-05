import type { IzinliSes } from "@/lib/ai/ses";

export const MAKS_SES_ONBELLEK_KAYDI = 40;
export const SES_ISTEK_ZAMAN_ASIMI_MS = 8_000;

export interface SesliOkuSecenekleri {
  ses?: IzinliSes;
}

const onbellek = new Map<string, string>();
const devamEdenYuklemeler = new Map<string, Promise<string | null>>();

let sesElemani: HTMLAudioElement | null = null;
let okumaKimligi = 0;
let aktifMetin: string | null = null;
const durumDinleyicileri = new Set<() => void>();

function durumBildir(): void {
  for (const dinleyici of durumDinleyicileri) {
    dinleyici();
  }
}

function aktifMetniAyarla(metin: string | null): void {
  if (aktifMetin === metin) return;
  aktifMetin = metin;
  durumBildir();
}

export function okunanMetin(): string | null {
  return aktifMetin;
}

export function sesDurumunaAboneOl(dinleyici: () => void): () => void {
  durumDinleyicileri.add(dinleyici);
  return () => {
    durumDinleyicileri.delete(dinleyici);
  };
}

function onbellekAnahtari(metin: string, ses?: IzinliSes): string {
  return `${ses ?? ""}\0${metin}`;
}

function audioKullanilabilirMi(): boolean {
  return (
    typeof globalThis !== "undefined" &&
    typeof globalThis.Audio === "function"
  );
}

function objectUrlKullanilabilirMi(): boolean {
  return (
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function"
  );
}

function urlSerbestBirak(url: string): void {
  if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Yoksay
    }
  }
}

function onbellektenAl(anahtar: string): string | undefined {
  const url = onbellek.get(anahtar);
  if (url === undefined) return undefined;
  // Son kullanılanı öne al (LRU)
  onbellek.delete(anahtar);
  onbellek.set(anahtar, url);
  return url;
}

function onbellegeEkle(anahtar: string, url: string): void {
  if (onbellek.has(anahtar)) {
    const eski = onbellek.get(anahtar);
    onbellek.delete(anahtar);
    if (eski && eski !== url) {
      urlSerbestBirak(eski);
    }
  } else if (onbellek.size >= MAKS_SES_ONBELLEK_KAYDI) {
    const enEskiAnahtar = onbellek.keys().next().value;
    if (enEskiAnahtar !== undefined) {
      const enEskiUrl = onbellek.get(enEskiAnahtar);
      onbellek.delete(enEskiAnahtar);
      if (enEskiUrl) {
        urlSerbestBirak(enEskiUrl);
      }
    }
  }
  onbellek.set(anahtar, url);
}

function tekSesElemaniniAl(): HTMLAudioElement | null {
  if (!audioKullanilabilirMi()) return null;
  if (!sesElemani) {
    sesElemani = new globalThis.Audio();
  }
  return sesElemani;
}

function speechSynthesisAl(): SpeechSynthesis | null {
  if (
    typeof globalThis === "undefined" ||
    typeof globalThis.speechSynthesis !== "object" ||
    globalThis.speechSynthesis === null
  ) {
    return null;
  }
  return globalThis.speechSynthesis;
}

function aktifOynatmayiDurdur(): void {
  if (sesElemani) {
    try {
      sesElemani.onended = null;
      sesElemani.onerror = null;
      sesElemani.pause();
      sesElemani.currentTime = 0;
    } catch {
      // Yoksay
    }
  }

  const synth = speechSynthesisAl();
  if (synth && typeof synth.cancel === "function") {
    try {
      synth.cancel();
    } catch {
      // Yoksay
    }
  }
}

function tarayiciSesiyleOku(metin: string, buOkuma: number): void {
  const synth = speechSynthesisAl();
  const UtteranceCtor =
    typeof globalThis !== "undefined"
      ? globalThis.SpeechSynthesisUtterance
      : undefined;

  if (!synth || typeof synth.speak !== "function" || typeof UtteranceCtor !== "function") {
    if (buOkuma === okumaKimligi) {
      aktifMetniAyarla(null);
    }
    return;
  }

  try {
    if (typeof synth.cancel === "function") {
      synth.cancel();
    }

    const ifade = new UtteranceCtor(metin);
    ifade.lang = "tr-TR";
    ifade.onend = () => {
      if (buOkuma === okumaKimligi) {
        aktifMetniAyarla(null);
      }
    };
    ifade.onerror = () => {
      if (buOkuma === okumaKimligi) {
        aktifMetniAyarla(null);
      }
    };

    if (typeof synth.getVoices === "function") {
      const sesler = synth.getVoices();
      const turkceSes = sesler.find((s) => /^tr\b/i.test(s.lang));
      if (turkceSes) {
        ifade.voice = turkceSes;
      }
    }

    synth.speak(ifade);
  } catch {
    if (buOkuma === okumaKimligi) {
      aktifMetniAyarla(null);
    }
  }
}

async function sunucudanSesGetir(
  metin: string,
  ses?: IzinliSes
): Promise<string | null> {
  if (
    typeof fetch !== "function" ||
    !audioKullanilabilirMi() ||
    !objectUrlKullanilabilirMi()
  ) {
    return null;
  }

  const anahtar = onbellekAnahtari(metin, ses);
  const onbellekte = onbellektenAl(anahtar);
  if (onbellekte) {
    return onbellekte;
  }

  const mevcut = devamEdenYuklemeler.get(anahtar);
  if (mevcut) {
    return mevcut;
  }

  const istekSozu = (async (): Promise<string | null> => {
    const controller =
      typeof AbortController === "function" ? new AbortController() : undefined;
    let zamanlayici: ReturnType<typeof setTimeout> | undefined;

    if (controller) {
      zamanlayici = setTimeout(() => {
        controller.abort();
      }, SES_ISTEK_ZAMAN_ASIMI_MS);
    }

    try {
      const govde = ses ? { metin, ses } : { metin };
      const yanit = await fetch("/api/ses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(govde),
        signal: controller?.signal,
      });

      if (yanit.status === 204 || !yanit.ok) {
        return null;
      }

      const icerikTipi = yanit.headers?.get?.("content-type")?.toLowerCase() ?? "";
      if (!icerikTipi.startsWith("audio/")) {
        return null;
      }

      const blob = await yanit.blob();
      if (!blob || blob.size === 0) {
        return null;
      }

      const url = URL.createObjectURL(blob);
      onbellegeEkle(anahtar, url);
      return url;
    } catch {
      return null;
    } finally {
      if (zamanlayici !== undefined) {
        clearTimeout(zamanlayici);
      }
      devamEdenYuklemeler.delete(anahtar);
    }
  })();

  devamEdenYuklemeler.set(anahtar, istekSozu);
  return istekSozu;
}

export function durdur(): void {
  okumaKimligi += 1;
  aktifOynatmayiDurdur();
  aktifMetniAyarla(null);
}

export function sesHazirMi(): boolean {
  return audioKullanilabilirMi() || speechSynthesisAl() !== null;
}

export async function onYukle(
  metin: string,
  secenekler?: SesliOkuSecenekleri
): Promise<void> {
  const temizMetin = metin.trim();
  if (!temizMetin) return;

  const anahtar = onbellekAnahtari(temizMetin, secenekler?.ses);
  if (onbellek.has(anahtar)) return;

  await sunucudanSesGetir(temizMetin, secenekler?.ses);
}

export async function sesliOku(
  metin: string,
  secenekler?: SesliOkuSecenekleri
): Promise<void> {
  const buOkuma = ++okumaKimligi;
  aktifOynatmayiDurdur();

  const temizMetin = metin.trim();
  if (!temizMetin) {
    aktifMetniAyarla(null);
    return;
  }

  aktifMetniAyarla(temizMetin);

  const anahtar = onbellekAnahtari(temizMetin, secenekler?.ses);
  let url = onbellektenAl(anahtar);

  if (!url) {
    url = (await sunucudanSesGetir(temizMetin, secenekler?.ses)) ?? undefined;
  }

  if (buOkuma !== okumaKimligi) {
    return;
  }

  if (!url) {
    tarayiciSesiyleOku(temizMetin, buOkuma);
    return;
  }

  const eleman = tekSesElemaniniAl();
  if (!eleman) {
    tarayiciSesiyleOku(temizMetin, buOkuma);
    return;
  }

  try {
    eleman.onended = () => {
      if (buOkuma === okumaKimligi) {
        aktifMetniAyarla(null);
      }
    };
    eleman.onerror = () => {
      if (buOkuma === okumaKimligi) {
        aktifMetniAyarla(null);
      }
    };
    eleman.src = url;
    const oynatma = eleman.play();
    if (oynatma && typeof oynatma.then === "function") {
      await oynatma;
    }
  } catch {
    if (buOkuma === okumaKimligi) {
      tarayiciSesiyleOku(temizMetin, buOkuma);
    }
  }
}

export function sesIstemcisiniSifirla(): void {
  durdur();
  for (const url of onbellek.values()) {
    urlSerbestBirak(url);
  }
  onbellek.clear();
  devamEdenYuklemeler.clear();
  sesElemani = null;
}
