const MAKS_KENAR_PX = 1600;
const JPEG_KALITE = 0.85;
const YUKLEME_ZAMAN_ASIMI_MS = 3000;

export const ODEV_FOTO_STORAGE_KEY = "adimadim.odev.foto";
export const MAKS_FOTO_DATA_URL_BAYT = Math.floor(1.5 * 1024 * 1024);

/**
 * Blob/File nesnesini data URL'e çevirir; limit aşılırsa veya okunamazsa null döner.
 */
export async function blobDataUrlYap(
  blob: Blob,
  maksUzunluk = MAKS_FOTO_DATA_URL_BAYT,
): Promise<string | null> {
  if (blob.size > maksUzunluk) {
    return null;
  }
  if (typeof FileReader === "undefined") {
    return null;
  }
  try {
    const sonuc = await new Promise<string | null>((resolve) => {
      const okuyucu = new FileReader();
      okuyucu.onload = () => {
        resolve(typeof okuyucu.result === "string" ? okuyucu.result : null);
      };
      okuyucu.onerror = () => resolve(null);
      okuyucu.onabort = () => resolve(null);
      okuyucu.readAsDataURL(blob);
    });
    if (!sonuc || sonuc.length > maksUzunluk) {
      return null;
    }
    return sonuc;
  } catch {
    return null;
  }
}

/**
 * Fotoğraf data URL'ini cihazdaki localStorage anahtarına yazar (≤ 1.5 MB).
 * Limit aşılırsa veya localStorage hata verirse sessizce atlar.
 */
export function odevFotoYaz(
  dataUrl: string,
  maksUzunluk = MAKS_FOTO_DATA_URL_BAYT,
): boolean {
  if (!dataUrl || dataUrl.length > maksUzunluk) {
    return false;
  }
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, dataUrl);
      return true;
    }
  } catch {
    // localStorage dolu veya kapalıysa sessizce geç
  }
  return false;
}

/** Cihazda saklanan önceki ödev fotoğrafını siler; hata fırlatmaz. */
export function odevFotoSil(): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(ODEV_FOTO_STORAGE_KEY);
    }
  } catch {
    // localStorage kapalıysa sessizce geç
  }
}

function dosyaAdiJpegYap(ad: string): string {
  const nokta = ad.lastIndexOf(".");
  const kok = nokta > 0 ? ad.slice(0, nokta) : ad || "odev";
  return `${kok}.jpg`;
}

/**
 * Gönderim öncesi tarayıcıda ödev fotoğrafını uzun kenar <= 1600 px ve JPEG 0.85 olacak şekilde küçültür.
 * Canvas desteği olmayan ortamlarda (ör. test/jsdom) özgün dosyayı olduğu gibi döndürür.
 */
export async function fotoKucult(dosya: File): Promise<File> {
  if (
    typeof document === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return dosya;
  }

  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D | null;
  try {
    canvas = document.createElement("canvas");
    ctx = typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
  } catch {
    return dosya;
  }

  if (!ctx || typeof canvas.toBlob !== "function") {
    return dosya;
  }

  let nesneUrl: string | null = null;
  try {
    nesneUrl = URL.createObjectURL(dosya);
    const gorsel = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      const zamanlayici = setTimeout(() => {
        reject(new Error("Görsel yükleme zaman aşımı"));
      }, YUKLEME_ZAMAN_ASIMI_MS);

      img.onload = () => {
        clearTimeout(zamanlayici);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(zamanlayici);
        reject(new Error("Görsel yüklenemedi"));
      };
      img.src = nesneUrl as string;
    });

    const kaynakGenislik = gorsel.naturalWidth || gorsel.width;
    const kaynakYukseklik = gorsel.naturalHeight || gorsel.height;
    if (kaynakGenislik <= 0 || kaynakYukseklik <= 0) {
      return dosya;
    }

    const uzunKenar = Math.max(kaynakGenislik, kaynakYukseklik);
    const olcek = uzunKenar > MAKS_KENAR_PX ? MAKS_KENAR_PX / uzunKenar : 1;
    const hedefGenislik = Math.max(1, Math.round(kaynakGenislik * olcek));
    const hedefYukseklik = Math.max(1, Math.round(kaynakYukseklik * olcek));

    canvas.width = hedefGenislik;
    canvas.height = hedefYukseklik;
    ctx.drawImage(gorsel, 0, 0, hedefGenislik, hedefYukseklik);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((sonuc) => resolve(sonuc), "image/jpeg", JPEG_KALITE);
    });

    if (!blob) {
      return dosya;
    }

    return new File([blob], dosyaAdiJpegYap(dosya.name), {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    return dosya;
  } finally {
    if (nesneUrl && typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(nesneUrl);
    }
  }
}
