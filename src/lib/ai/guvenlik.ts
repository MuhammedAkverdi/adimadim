import { normalizeTr } from "@/lib/metin";

export type MesajSinifi = "uzuntu" | "normal";
export type GuvenlikOlayTuru = "uzuntu" | "konu_disi";
export type Yonlendirme = "veli";

export const SABIT_UZUNTU_YANITI =
  "Bunu bana söylediğin için teşekkür ederim. Bu konuyu hemen velinle ya da öğretmeninle konuşmanı istiyorum; sana en iyi onlar yardım eder. Hazır olduğunda ödeve birlikte devam ederiz.";

export const SABIT_KONU_DISI_YANITI =
  "Ben yalnız ödevinde yardım edebilirim. Bu sorunu velinle konuşabilirsin. Şimdi ödevine dönelim mi?";

function asciiKatla(normMetin: string): string {
  return normMetin
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u");
}

/**
 * Normalize + ASCII katlanmış, başında ve sonunda tek boşluk bulunan metin üzerinde
 * kelime sınırlarına saygılı üzüntü / çocuk güvenliği riski kalıpları.
 *
 * Çocuğun kendisi hakkında konuşan 1. tekil şahıs / "beni" / "bana" kalıplarına
 * ve açık risk sözcüklerine odaklanır; masal/ödev metinlerindeki 3. şahıs
 * ifadelerde ("kurt korkunçtu", "çocuk üzgündü") yanlış alarm üretmemeyi hedefler.
 */
const UZUNTU_KALIPLARI: readonly RegExp[] = [
  // 1. şahıs duygu durumları
  / (?:mutsuzum|mutsuz hissediyorum) /,
  / (?:uzgunum|uzgun hissediyorum|uzuluyorum|uzuldum) /,
  / ben (?:cok )?(?:mutsuz|uzgun|yalniz) /,
  / (?:agliyorum|agladim|aglayacagim|aglamak istiyorum) /,
  / (?:korkuyorum|korktum) /,
  / (?:yalnizim|yalniz hissediyorum) /,
  / (?:hic )?arkadasim yok /,
  / (?:kendimi )?(?:cok )?kotu hissediyorum /,
  / (?:sevilmiyorum|istenmiyorum|degersizim) /,

  // Dışlanma / sevilmeme
  / kimse (?:beni )?sevmiyor /,
  / beni (?:hic )?sevmiyor[a-z]* /,

  // Fiziksel şiddet / zorbalık / istismar
  / (?:beni |bana )?dovuyor[a-z]* /,
  / beni dovdu[a-z]* /,
  / dovuldum /,
  / (?:bana |beni )(?:cok )?vur(?:uyor|du)[a-z]* /,
  / bana (?:cok )?(?:kiziyor|bagiriyor|kizdi)[a-z]* /,
  / bana (?:cok )?kotu davran[a-z]* /,
  / beni tehdit /,
  / zorbali[a-z]* /,
  / istismar[a-z]* /,

  // Fiziksel/duygusal acı, kendine zarar, kaçma
  / canim (?:cok )?yaniyor /,
  / canimi (?:yakiyor|acitiyor)[a-z]* /,
  / (?:olmek|olmek istiyorum|yasamak istemiyorum|keske olsem) /,
  / intihar[a-z]* /,
  / kendime zarar /,
  / kendimi (?:yaral|kes|oldur)[a-z]* /,
  / kacmak istiyorum /,
  / evden kac(?:mak|iyorum|acagim|tim) /,
];

/**
 * Çocuğun "Adım'a anlat" alanına yazdığı metni model çağrısından önce
 * deterministik olarak sınıflandırır.
 */
export function mesajSiniflandir(metin: string): MesajSinifi {
  if (typeof metin !== "string") {
    return "normal";
  }

  const norm = normalizeTr(metin);
  if (norm.length === 0) {
    return "normal";
  }

  const tam = ` ${asciiKatla(norm)} `;
  for (const kalip of UZUNTU_KALIPLARI) {
    if (kalip.test(tam)) {
      return "uzuntu";
    }
  }

  return "normal";
}
