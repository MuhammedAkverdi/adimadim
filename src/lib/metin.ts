const BIRLER = [
  "",
  "bir",
  "iki",
  "üç",
  "dört",
  "beş",
  "altı",
  "yedi",
  "sekiz",
  "dokuz",
] as const;

const ONLAR = [
  "",
  "on",
  "yirmi",
  "otuz",
  "kırk",
  "elli",
  "altmış",
  "yetmiş",
  "seksen",
  "doksan",
] as const;

/**
 * Türkçe metni karşılaştırma için normalleştirir:
 * tr-TR küçük harfe çevirir (I→ı, İ→i), noktalama işaretlerini ve fazla boşlukları temizler.
 */
export function normalizeTr(s: string): string {
  return s
    .normalize("NFC")
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLocaleLowerCase("tr-TR")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 0–1000 aralığındaki tam sayıları Türkçe yazı karşılığına çevirir (ör. 12 → "on iki", 100 → "yüz").
 */
export function sayiyiYaziyaCevir(n: number): string {
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 1000) {
    throw new RangeError(
      "sayiyiYaziyaCevir yalnızca 0 ile 1000 arasındaki tam sayıları kabul eder."
    );
  }

  if (n === 0) return "sıfır";
  if (n === 1000) return "bin";

  const parcalar: string[] = [];
  const yuzler = Math.floor(n / 100);
  const onlar = Math.floor((n % 100) / 10);
  const birler = n % 10;

  if (yuzler === 1) {
    parcalar.push("yüz");
  } else if (yuzler > 1) {
    parcalar.push(BIRLER[yuzler], "yüz");
  }

  if (onlar > 0) {
    parcalar.push(ONLAR[onlar]);
  }

  if (birler > 0) {
    parcalar.push(BIRLER[birler]);
  }

  return parcalar.join(" ");
}

function kelimeObegiGeciyorMu(kaynakNorm: string, arananNorm: string): boolean {
  if (!kaynakNorm || !arananNorm) return false;
  const kaynakKelimeler = kaynakNorm.split(" ");
  const arananKelimeler = arananNorm.split(" ");

  if (arananKelimeler.length > kaynakKelimeler.length) return false;

  const sonBaslangic = kaynakKelimeler.length - arananKelimeler.length;
  for (let i = 0; i <= sonBaslangic; i++) {
    let hepsiEsit = true;
    for (let j = 0; j < arananKelimeler.length; j++) {
      if (kaynakKelimeler[i + j] !== arananKelimeler[j]) {
        hepsiEsit = false;
        break;
      }
    }
    if (hepsiEsit) return true;
  }

  return false;
}

/**
 * Verilen ipucu/metin içinde hedef cevabın (rakam veya yazı/kelime öbeği olarak)
 * sızıp sızmadığını denetler. Boş veya geçersiz değerde hata fırlatır.
 */
export function cevabiIceriyorMu(metin: string, deger: string | number): boolean {
  if (typeof metin !== "string") {
    throw new Error("Metin geçerli bir dizge olmalıdır.");
  }

  if (typeof deger === "number") {
    if (!Number.isFinite(deger) || !Number.isInteger(deger)) {
      throw new Error("Aranan sayısal değer geçerli bir tam sayı olmalıdır.");
    }
  } else if (typeof deger === "string") {
    if (deger.trim().length === 0) {
      throw new Error("Aranan değer boş veya geçersiz olamaz.");
    }
  } else {
    throw new Error("Aranan değer boş veya geçersiz olamaz.");
  }

  // Sayıya kesme işaretiyle gelen çekim eklerinin (ör. "10'a") tek harfli şıkla karışmasını önle
  const metinKelimeIcin = normalizeTr(metin.replace(/(\d)['’](\p{L}+)/gu, "$1$2"));
  const tamSayiMi =
    typeof deger === "number" || /^-?\d+$/.test(deger.trim());

  if (tamSayiMi) {
    const sayi = typeof deger === "number" ? deger : Number(deger.trim());
    if (!Number.isSafeInteger(sayi)) {
      throw new Error("Aranan sayısal değer güvenli tam sayı aralığında değil.");
    }

    const rakamDeseni =
      sayi >= 0
        ? new RegExp(`(?<!\\d)${sayi}(?!\\d)`)
        : new RegExp(`(?<!\\d)-${Math.abs(sayi)}(?!\\d)`);

    if (rakamDeseni.test(metin)) {
      return true;
    }

    const mutlak = Math.abs(sayi);
    if (mutlak <= 1000) {
      const mutlakYazi = sayiyiYaziyaCevir(mutlak);
      const yaziHali = sayi < 0 ? `eksi ${mutlakYazi}` : mutlakYazi;

      if (yaziHali !== "bir" && kelimeObegiGeciyorMu(metinKelimeIcin, yaziHali)) {
        return true;
      }

      if (yaziHali.includes(" ")) {
        const bitisikYazi = yaziHali.replace(/\s+/g, "");
        if (kelimeObegiGeciyorMu(metinKelimeIcin, bitisikYazi)) {
          return true;
        }
      }
    }

    return false;
  }

  const normDeger = normalizeTr(deger);
  if (normDeger.length === 0) {
    return metin.includes(deger.trim());
  }
  if (kelimeObegiGeciyorMu(metinKelimeIcin, normDeger)) {
    return true;
  }

  // "8 elma" gibi sayı + kelime içeren seçeneklerin "sekiz elma" olarak yazılmasını da yakala
  const yaziliDeger = normDeger
    .split(" ")
    .map((kelime) =>
      /^\d+$/.test(kelime) && Number(kelime) <= 1000
        ? sayiyiYaziyaCevir(Number(kelime))
        : kelime
    )
    .join(" ");

  if (yaziliDeger !== normDeger && kelimeObegiGeciyorMu(metinKelimeIcin, yaziliDeger)) {
    return true;
  }

  return false;
}
