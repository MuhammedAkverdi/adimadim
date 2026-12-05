# AdımAdım — Veri Sözleşmesi (v1)

Bu belge AI ayrıştırma motoru (`T2`), Matematik ekranı (`T3`), Veli akışı (`T4`) ve Türkçe/oturum modülü (`T5`) arasındaki bağlayıcı veri sözleşmesini tanımlar. Tüm şemalar `src/lib/schema.ts` içinde **Zod v4** ile tanımlanmış, tüm TypeScript tipleri `src/lib/types.ts` içinde `z.infer` ile türetilmiştir.

## 1. Ana Veri Yapıları ve Alan Tablosu

| Yapı | Alan | Tip / Kısıt | Açıklama |
|---|---|---|---|
| **Odev** | `surum` | `1` (literal) | Sözleşme sürümü |
| | `ders` | `"matematik" \| "turkce" \| "fen" \| "sosyal"` | Ödevin dersi (Hayat Bilgisi sayfaları `sosyal` sayılır) |
| | `sinif?` | `2 \| 3 \| 4` | Hedef sınıf düzeyi |
| | `baslik` | `string` (1–80 kr.) | Kısa, çocuk dostu ödev başlığı |
| | `metin?` | `OkumaMetni` | Okuma parçası (`baslik?`, `cumleler: { no, metin }[]`) |
| | `sorular` | `Soru[]` (1–30 eleman) | Parçalanmış tekil soru kartları |
| **Soru** | `id` | `string` (benzersiz) | Ödev içinde tekil soru kimliği |
| | `no` | `number` (tam sayı ≥ 1) | Sayfadaki sıra numarası |
| | `tur` | `"coktan_secmeli" \| "islem" \| "bosluk_doldurma" \| "eslestirme" \| "okuma_anlama" \| "acik_uclu"` | Soru türü |
| | `govde` | `string` (1–200 kr.) | Çocuğa gösterilecek/okunacak sade soru kökü |
| | `orijinal?` | `string` | Çalışma kâğıdındaki ham metin |
| | `tablo?` | `{ baslik_satiri?: boolean, satirlar: string[][] }` | Soruya ait tablo verisi (1–8 satır × 1–6 sütun, hücre ≤ 40 kr.; ilk satır başlık olabilir) |
| | `gorsel_kutu?` | `{ y0, x0, y1, x1 }` | Sayfadaki şekil/resim/sayı doğrusu bölgesi (0–1000 normalize tam sayılar, `y0 < y1`, `x0 < x1`) |
| | `secenekler?` | `{ harf: "A"\|"B"\|"C"\|"D", metin }[]` | Şıklar (harfler benzersiz) |
| | `kontrol` | `"otomatik" \| "kendin_isaretle"` | Cevabın uygulama tarafından mı çocukla mı işaretleneceği |
| | `cevap_turu` | `"sayi" \| "secenek" \| "metin"` | Beklenen cevabın biçimi |
| | `dogru_cevap?` | `string` | Otomatik kontrolde ana doğru cevap |
| | `kabul_edilen_cevaplar?` | `string[]` | Eşdeğer kabul edilen yazımlar (ör. `"ke-le-bek"`, `"ke le bek"`) |
| | `kanit_cumle_no?` | `number[]` | `metin.cumleler` içindeki kanıt cümle numaraları |
| | `mikro_adimlar` | `MikroAdim[]` (1–5) | Çocuğu kağıt üzerinde çözüme götüren küçük adımlar |
| **MikroAdim** | `yonerge` | `string` (1–120 kr.) | Tek eylemli kısa yönerge |
| | `sokratik_ipuclari` | `string[]` (0–3 eleman, ≤140 kr.) | 0–3 kademeli yönlendirici ipucu (kolay adımda boş dizi `[]` geçerli) |
| | `dogru_ara_deger?` | `string` | Adımın ara sonucu (yalnız adımda ≥ 2 ipucu varsa son ipucunda geçebilir) |
| **Oturum** | `id`, `ders`, `baslangic`, `olaylar` | `OturumOlayi[]` | Cihaz içi (`localStorage`) oturum izi; olay tipleri: `kart_basladi`, `ipucu_acildi` (`seviye: 1\|2\|3`), `cevap_verildi` (`dogru`), `kendin_isaretledi`, `mola_basladi`, `mola_bitti`, `oturum_bitti` (`zaman` ≥ 0 epoch ms) |
| **ParseYaniti** | `durum` | `"tamam" \| "hata"` | `{ durum: "tamam", odev }` veya `{ durum: "hata", kod: "okunamadi" \| "odev_degil" \| "gecersiz_cikti" \| "kota" \| "ag", mesaj }` |

## 2. Çapraz Doğrulama Kuralları (`superRefine`)

1. **Kontrol tutarlılığı:** `kontrol: "otomatik"` ise `dogru_cevap` zorunludur. `tur: "acik_uclu"` olan sorular her zaman `kontrol: "kendin_isaretle"` olmalıdır.
2. **Cevap türü ve seçenekler:** `cevap_turu: "sayi"` ise `dogru_cevap` yalnızca tam sayı (`/^-?\d+$/`) olabilir. `tur: "coktan_secmeli"` ⇔ `cevap_turu: "secenek"` çift yönlü zorunludur; bu durumda en az 2 benzersiz harfli seçenek bulunmalı ve `dogru_cevap` bu harflerden biri olmalıdır.
3. **Okuma metni ve kanıt cümleleri:** `metin.cumleler` içindeki `no` değerleri `1`'den başlayarak boşluksuz ve benzersiz artmalıdır (`1..N`). Ödevde `okuma_anlama` sorusu varsa `metin` zorunludur ve her `okuma_anlama` sorusunda `kanit_cumle_no` en az 1 geçerli cümle numarası içermelidir.
4. **Benzersiz soru kimliği:** `odev.sorular` içindeki tüm `id` değerleri benzersiz olmalıdır.

## 3. Cevap Sızıntısı Yasağı (`src/lib/metin.ts`)

- **Nihai cevap yasağı:** Bir sorudaki **hiçbir yönerge veya ipucu (0–3)** sorunun `dogru_cevap` değerini, `kabul_edilen_cevaplar` öğelerini veya (seçenekliyse) doğru seçeneğin `metin` değerini içeremez. `tablo` sorunun kendi verisi olduğundan sızıntı denetimi `tablo` hücrelerine uygulanmaz.
- **Ara değer yasağı:** Bir ipucu, içinde bulunduğu mikro adımın `dogru_ara_deger` değerini yalnız **adımın son ipucuysa ve adımda en az 2 ipucu varsa** içerebilir; diğer tüm ipuçları ve `yonerge` içeremez.
- **Ayıklama (`sizanIpuclariniAyikla`):** Ayrıştırma akışı doğrulamadan önce kurala aykırı ipuçlarını siler (sıra korunur), yönergesi sızan adımları siler (hiç adım kalmazsa sabit yönergeli ve boş ipuçlu tek adım koyar) ve `kontrol: "otomatik"` olup `dogru_cevap` alanı boş/eksik soruları `kontrol: "kendin_isaretle"` yapar; böylece sorular gereksiz yere atılmaz.
- **Eşleşme mantığı (`cevabiIceriyorMu`):** Sayısal değerler hem başka rakama bitişik olmayan rakam biçimiyle (`"4'e böl"` → sızıntı, `"14"` → temiz) hem de Türkçe yazı karşılığıyla (`sayiyiYaziyaCevir`: `"dört"`, `"on iki"` tam kelime/öbek olarak → sızıntı, `"dörtgen"` → temiz) denetlenir. Metin değerleri `normalizeTr` (`I→ı`, `İ→i`, noktalama temizliği) sonrası tam kelime/öbek olarak aranır. Boş veya geçersiz aranan değer hata fırlatır (fail-closed).

## 4. Kısa Geçerli Örnek

```json
{
  "surum": 1,
  "ders": "matematik",
  "sinif": 3,
  "baslik": "Bölme Kartı",
  "sorular": [
    {
      "id": "ornek-1",
      "no": 1,
      "tur": "islem",
      "govde": "20 ÷ 5 = ?",
      "kontrol": "otomatik",
      "cevap_turu": "sayi",
      "dogru_cevap": "4",
      "mikro_adimlar": [
        {
          "yonerge": "Defterine 20 ÷ 5 yazıp beşer ritmik say.",
          "sokratik_ipuclari": [
            "20 nesneyi beşerli gruplara ayırmak için kaçar kaçar sayarız?",
            "Üç kere beş 15 eder; 20'ye varmak için kaç beşlik daha gerekir?",
            "15'in üzerine son bir beşlik eklediğinde kaçıncı adıma ulaşırsın?"
          ]
        }
      ]
    }
  ]
}
```
