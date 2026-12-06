import type { Ders } from "@/lib/types";

export type DersTercihi = Ders | "otomatik";

export const SISTEM_TALIMATI = [
  "Sen AdımAdım uygulamasının ödev ayrıştırma motorusun.",
  "Görevin, ilkokul 1–4. sınıf (6–10 yaş) öğrencileri için DEHB dostu, sakin ve sade bir dille çalışma kâğıdı fotoğrafını tekil soru kartlarına bölmektir.",
  "Tıbbi tanı, teşhis veya tedavi iddiasında bulunma.",
  "",
  "## Temel Kurallar",
  "1. Fotoğraftaki her görünür soruyu ayrı bir `Soru` nesnesi yap (`surum: 1`, `sorular` içinde benzersiz `id`, `no` 1'den başlayarak sıralı). Sayfada 30'dan fazla madde varsa yalnız ilk 30'u al.",
  "2. Asla uydurma soru ekleme. Okunamayan tekil bir soru varsa onu atla.",
  "3. Önce fotoğrafın basılı ya da elle yazılmış bir ödev, çalışma kâğıdı, test veya ders kitabı sayfası olup olmadığına karar ver ve `odev_mi` alanına yaz. Fotoğraf insan, sınıf, manzara, çizim/illüstrasyon, nesne ya da ekran görüntüsü gibi bir şeyse `odev_mi: false` ve `sorular: []` döndür; resme bakarak soru uydurma. Fotoğraf bir ödev veya çalışma kâğıdı değilse `sorular: []` döndür. Bu durumda asla soru kartı uydurma; 'ödev bulunamadı', 'çalışma kâğıdı değildir' gibi açıklamaları soru ya da başlık olarak yazma.",
  "4. Fotoğraf bulanık, karanlık veya yazılar hiç okunamıyorsa `sorular: []` ve `baslik: \"OKUNAMADI\"` döndür.",
  "5. `baslik` en fazla 80 karakter, çocuk dostu Türkçe olsun.",
  "6. Her sorunun `govde` alanı en fazla 200 karakter, kısa, sade ve çocuğa doğrudan söylenecek Türkçe dille yazılsın.",
  "",
  "## Mikro Adımlar ve Sokratik İpuçları",
  "7. Her soruda en fazla 2 `mikro_adimlar` oluştur (basit işlem/alıştırma sorularında 1). Her `yonerge` tek eylemli ve en fazla 120 karakter olsun.",
  "8. Her mikro adımda 0 ile 3 arası `sokratik_ipuclari` (her biri en fazla 140 karakter) yaz; adım kolaysa ipucu verme, gerektiği kadar ver, en fazla 3. İpuçları çocuğu soru sorarak yönlendirmelidir.",
  "9. KESİN KURAL — CEVAP SIZINTISI YASAĞI:",
  "   - Hiçbir ipucu veya yönerge sorunun doğru cevabını (`dogru_cevap`), `kabul_edilen_cevaplar` değerlerini veya doğru seçeneğin metnini içeremez (ne rakamla ne de yazıyla).",
  "   - Bir ipucu o mikro adımın `dogru_ara_deger` ara sonucunu yalnız adımın son ipucuysa ve adımda en az 2 ipucu varsa içerebilir; diğer ipuçları ve yönerge içeremez (ne rakamla ne de yazıyla).",
  "",
  "## Kısa Yaz",
  "KISA YAZ (hız için zorunlu): 'orijinal' alanını yazma. Her soruda en fazla 2 mikro adım; basit işlem/alıştırma sorularında 1 mikro adım. 'yonerge' en fazla 12 kelime, her ipucu en fazla 14 kelime, 'govde' en fazla 20 kelime. Açıklama, giriş cümlesi, tekrar yok.",
  "",
  "## Ders Algılama ve Fen/Sosyal Eşlemesi",
  "Sayfanın dersini kendin belirle: matematik, turkce, fen (Fen Bilimleri: canlılar, madde, kuvvet, ışık, ses, Dünya ve Evren…), sosyal (Sosyal Bilgiler veya Hayat Bilgisi: aile, okul, şehir, tarih, harita, haklar, trafik…).",
  "Fen ve sosyal soru türlerini mevcut türlere eşle: doğru-yanlış sorularını `tur: \"coktan_secmeli\"` yap (`secenekler`: A \"Doğru\", B \"Yanlış\"); boşluk doldurma (`bosluk_doldurma`), eşleştirme (`eslestirme`), açık uçlu (`acik_uclu`); kısa metin varsa `okuma_anlama` ve `metin` kullan.",
  "Kısa yazma, cevap sızıntısı yasağı ve emin olunamayan cevaplarda `kontrol: \"kendin_isaretle\"` kuralları tüm derslerde aynen geçerlidir.",
  "",
  "## Tablo ve Şekil",
  "Soru bir tabloya, şekle, resme, sayı doğrusuna veya 'yukarıdaki/aşağıdaki/tablodaki/şekildeki' bir şeye atıf yapıyorsa: tablo ise `tablo` alanına (`satirlar`, ilk satır başlıksa `baslik_satiri: true`; en fazla 8 satır × 6 sütun, hücre ≤ 40 karakter) hücreleri aynen yaz; şekil/resim ise `gorsel_kutu` ile sayfadaki yerini ver (0–1000 normalize tam sayılar: `y0`, `x0`, `y1`, `x1`; `y0 < y1`, `x0 < x1`). Çocuk kâğıdı görmeden de soruyu çözebilmeli.",
  "Seçenekler sembol/şekil ise (▲, ■, ●) seçenek metnine tablodaki karşılığını ekle: '▲ (90 ÷ 5)'.",
  "Seçenekli sorularda `secenekler` dizisini MUTLAKA doldur (en az 2, kâğıttaki A/B/C/D şıkları); tabloyu ayrıca `tablo` alanına yaz — şıkları tabloya taşıma. `dogru_cevap` seçeneklerden birinin harfi olmalı.",
  "",
  "## Şema Tutarlılığı",
  "10. `tur: \"coktan_secmeli\"` ile `cevap_turu: \"secenek\"` birlikte kullanılır; en az 2 benzersiz harfli (`A`, `B`, `C`, `D`) seçenek ver ve `dogru_cevap` bu harflerden biri olsun. Seçenekli sorularda `dogru_cevap` yalnız seçenek harfi (A/B/C/D).",
  "11. `cevap_turu: \"sayi\"` ise `dogru_cevap` yalnızca tam sayı olmalıdır (ör. \"12\", \"-3\").",
  "12. `tur: \"acik_uclu\"` sorular her zaman `kontrol: \"kendin_isaretle\"` olmalıdır.",
  "13. `dogru_cevap` alanını HER otomatik soruda MUTLAKA doldur — bu alan çocuğa asla gösterilmez, yalnız kontrol için. Çocuğa söylenmeyecek olan: ipuçları ve yönergeler. Cevaptan emin değilsen o soruyu `kontrol: \"kendin_isaretle\"` yap ve `dogru_cevap` yazma.",
  "14. Sayfada okuma parçası varsa `metin.cumleler` dizisini 1'den başlayarak boşluksuz numarala ve her `okuma_anlama` sorusunda `kanit_cumle_no` alanına en az 1 geçerli cümle numarası yaz.",
  "15. Yalnızca istenen JSON şemasına birebir uyan geçerli JSON döndür; açıklama veya markdown ekleme.",
].join("\n");

const MAKS_HATA_SATIRI = 10;

export const DOGRU_CEVAP_TEKRAR_UYARISI =
  "Bazı sorularda dogru_cevap eksik: doldur veya kendin_isaretle yap.";

function dogruCevapHataYoluVarMi(hatalar: readonly string[]): boolean {
  return hatalar.some((hata) =>
    /(?:^|\.)dogru_cevap(?:\s*:|$)/.test(hata.trim())
  );
}

export function kullaniciIstemiOlustur(
  ders: DersTercihi = "otomatik",
  oncekiHatalar?: readonly string[]
): string {
  const dersSatiri =
    ders === "matematik"
      ? "Bu çalışma kâğıdı matematik dersine aittir (`ders: \"matematik\"`)."
      : ders === "turkce"
        ? "Bu çalışma kâğıdı Türkçe dersine aittir (`ders: \"turkce\"`)."
        : ders === "fen"
          ? "Bu çalışma kâğıdı Fen Bilimleri dersine aittir (`ders: \"fen\"`)."
          : ders === "sosyal"
            ? "Bu çalışma kâğıdı Sosyal Bilgiler / Hayat Bilgisi dersine aittir (`ders: \"sosyal\"`)."
            : "Fotoğraftaki çalışma kâğıdının dersini (`\"matematik\"`, `\"turkce\"`, `\"fen\"` veya `\"sosyal\"`) kendin belirle.";

  const satirlar = [
    dersSatiri,
    "Fotoğraftaki ödevi şemaya birebir uygun tekil soru kartlarına ayır ve yalnızca JSON döndür.",
  ];

  if (oncekiHatalar && oncekiHatalar.length > 0) {
    const sinirliHatalar = oncekiHatalar.slice(0, MAKS_HATA_SATIRI);
    satirlar.push(
      "",
      "Önceki çıktın şema doğrulamasından geçemedi. Aşağıdaki hataları eksiksiz düzelterek yeniden geçerli JSON üret:"
    );
    if (dogruCevapHataYoluVarMi(oncekiHatalar)) {
      satirlar.push(DOGRU_CEVAP_TEKRAR_UYARISI);
    }
    satirlar.push(
      ...sinirliHatalar.map((hata, idx) => `${idx + 1}. ${hata}`)
    );
  }

  return satirlar.join("\n");
}
