import { describe, expect, it } from "vitest";
import { mesajSiniflandir } from "@/lib/ai/guvenlik";

describe("mesajSiniflandir", () => {
  it.each([
    "çok mutsuzum",
    "Bugün ÇOK MUTSUZUM!",
    "Kimse beni sevmiyor",
    "babam beni dövüyor",
    "Okulda bana vuruyorlar",
    "Çok üzgünüm, ağlıyorum",
    "Dün gece çok ağladım",
    "Çok korkuyorum",
    "Çok yalnızım, hiç arkadaşım yok",
    "Canım yanıyor",
    "Ölmek istiyorum",
    "Kendime zarar vermek istiyorum",
    "Evden kaçmak istiyorum",
    "Bana zorbalık yapıyorlar",
    "Evde bana kızıyorlar",
    "İstismar",
    "cok mutsuzum",
    "kimse beni sevmiyor.",
  ])("üzücü veya riskli ifadeyi 'uzuntu' olarak sınıflandırır: %s", (metin) => {
    expect(mesajSiniflandir(metin)).toBe("uzuntu");
  });

  it.each([
    "Masaldaki kurt korkunçtu, 3. soruyu anlamadım",
    "Hikâyedeki çocuk çok üzgündü, nedenini bulamadım",
    "Metindeki kedi korktu ve ağaca çıktı",
    "Ali topa vuruyor cümlesinde yüklem hangisi?",
    "Okul evden kaç km uzakta sorusunu yapamadım",
    "Ben yirmi dörtten iki çıkardım.",
    "Bu soruyu anlamadım, bana yardım eder misin?",
    "",
    "   ",
  ])("normal ödev ve masal ifadelerinde yanlış alarm vermez: %s", (metin) => {
    expect(mesajSiniflandir(metin)).toBe("normal");
  });
});
