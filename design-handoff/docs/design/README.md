# AdımAdım — Bağlayıcı Tasarım Sistemi Dokümanı (Option C + Kaydırmasız Tek Ekran)

Bu doküman, AdımAdım uygulamasının görsel dili, renk token'ları, tipografisi, bileşen davranışları, DEHB/Odak modu ilkeleri ve rota-ekran eşlemesi için tek doğruluk kaynağıdır.

---

## 1. Renk Token'ları (Standart Mod vs Odak / DEHB Modu)

Uygulama iki görsel mod sunar:
- **Standart Mod (`:root`):** Canlı, neşeli Duolingo / Khan Academy Kids enerjisi.
- **Odak / DEHB Modu (`html[data-mod="odak"]`):** Sıcak, düşük uyarımlı Pok Pok el yapımı kâğıt dinginliği.

| Token | Standart Mod (`:root`) | Odak / DEHB Modu (`html[data-mod="odak"]`) | Kullanım Alanı |
| --- | --- | --- | --- |
| `--bg-zemin` | `#FFF7E0` | `#F4F1E7` | Sayfa ana zemini |
| `--bg-kart` | `#FFFFFF` | `#FCFBF5` | Ana görev kartları |
| `--bg-kart-yumusak` | `#FFF0CC` | `#EFECE0` | İkincil kart ve paneller |
| `--bg-defter` | `#FFFDF7` | `#FAF8F0` | Defterimi Göster kâğıt yüzeyi |
| `--cizgi` | `#EED9B0` | `#E0DAC7` | Kart kenarlıkları ve gölge tabanı |
| `--cizgi-guclu` | `#DFC28C` | `#CBC4AE` | Vurgulu ayırıcılar |
| `--metin-ana` | `#2B2A4C` | `#2B2A4C` | Ana başlık ve gövde metni (yüksek kontrast) |
| `--metin-ikincil` | `#5E5D7E` | `#5A5A72` | Yardımcı açıklamalar ve alt başlıklar |
| `--metin-ters` | `#FFFFFF` | `#FCFBF5` | Renkli buton üstü metinler |
| `--yesil` | `#1FBF84` | `#3F927B` | Birincil eylem, doğru adım, ilerleme |
| `--yesil-koyu` | `#139565` | `#2C7360` | Birincil buton 3B alt kenar / gölge |
| `--yesil-acik` | `#D6F7E8` | `#E0EFE9` | Başarı ve pozitif geri bildirim zemini |
| `--sari` | `#FFB82E` | `#E6BF63` | Ödül, yıldız, dikkat vurgusu |
| `--sari-acik` | `#FFF0BE` | `#F7EED2` | Okuma cetveli ve ipucu zemini |
| `--mavi` | `#38A8F5` | `#6FAFD8` | Bilgi, mola sayacı çubuğu, fen/sosyal vurgusu |
| `--mavi-acik` | `#D8EFFF` | `#E5F0F7` | İkincil bilgi rozeti zemini |
| `--mercan` | `#FF8B70` | `#E89D8A` | Sıcak vurgu, mola hazır uyarısı, maskot bandanası |
| `--mercan-acik` | `#FFE5DE` | `#FAECE7` | Yumuşak uyarı / mola hazır zemini |
| `--lila` | `#8468F0` | `#7B6AC7` | Odak modu, okuma cetveli sol çizgisi, odak halkası |
| `--lila-acik` | `#EDE7FF` | `#ECE8F7` | Odak modu rozeti ve yumuşak vurgu |
| `--btn-gloss` | `inset 0 3px 0 rgba(255,255,255,0.45)` | `inset 0 1px 0 rgba(255,255,255,0.22)` | Buton üst ışık parlaklığı |
| `--card-shadow` | `0 12px 0 #E9D4AA, 0 24px 48px rgba(43,42,76,0.10)` | `0 8px 0 #E0DAC7, 0 16px 32px rgba(43,42,76,0.05)` | Dokunsal kart derinliği |
| `--backdrop-opacity` | `1` | `0.24` | Arka plan illüstrasyon yoğunluğu |

---

## 2. Tipografi

| Rol | Font Ailesi | CSS Sınıfı | Kullanım |
| --- | --- | --- | --- |
| Başlık & Vurgu | `Baloo 2` | `.font-display` | Ekran başlıkları, buton etiketleri, kutlama mesajları, rozetler |
| Arayüz & Gövde | `Nunito` | `.font-body` | Kart açıklamaları, veli paneli, seçenekler, genel metin |
| Okuma & Disleksi Dostu | `Andika` | `.font-reader` | Türkçe okuma parçaları, okuma cetveli içi metinler, uzun cümleler |

- Minimum çocuk etkileşim metni: `16px` (`text-base`); okuma parçalarında `18px–22px` ve geniş satır aralığı (`leading-relaxed`).

---

## 3. Güncellenmiş Bileşenler

1. **Dokunsal Buton (`.clay-btn` + `--btn-gloss`):**
   - Üstten yumuşak parlaklık (`--btn-gloss`), alttan koyu renkli 3B kenarlık, hover'da `-2px`, aktif basışta `+3px` çökme.
   - Odak göstergesi: `outline: 3px solid var(--lila); outline-offset: 3px;`.
2. **Kil Kart ve Odak Işığı (`.clay-card` + `.focus-spotlight`):**
   - `border: 3px solid var(--cizgi)`, `border-radius: 32px`, `box-shadow: var(--card-shadow)`.
   - `html[data-mod="odak"]` altında `.focus-spotlight` aktif görev kartına yumuşak lila hale (`rgba(123, 106, 199, 0.16)`) ekler.
3. **Adım Taşları (`SteppingStones`):**
   - Ders içi ilerlemeyi baskı kurmadan taşlar üzerinde gösterir; tamamlanan taşlar `--yesil`, aktif taş `--sari`, bekleyen taşlar `--cizgi` tonundadır.
4. **Stressiz Eriyen Dondurma (`MeltingIceCream` + `public/sayac/dondurma.svg`):**
   - Geri sayım rakamı veya kırmızı alarm **yoktur**.
   - Pastel çilek/şeftali dondurma topu süre aktıkça yumuşakça küçülür; mola yaklaştığında `"Mola hazır!"` mesajı `--mercan-acik` zeminle görünür.
5. **Adım Maskotu — 4 Duygu Durumu (`public/maskot/kaplumbaga-*.svg`):**
   - `mutlu`: Varsayılan karşılama ve rehberlik.
   - `sevincli`: Doğru adım ve ders bitişi kutlaması (`^^` gözler + ışıltılar).
   - `dusunen`: İpucu veya soru üzerine düşünme anı (düşünce balonu).
   - `sefkatli`: Yanlış deneme veya zorlanma anında yargısız destek (kalp rozeti).
6. **Okuma Cetveli (`.reading-ruler`):**
   - Türkçe dersinde aktif cümleyi `--sari-acik` zemin ve sol `6px solid var(--lila)` çizgiyle izole eder.
7. **Defterimi Göster (`.notebook-paper`):**
   - Çocuğun kâğıt defterindeki çözümü paylaşması için çizgili defter yüzeyi ve adım adım fotoğraf/kontrol akışı.
8. **Adım'a Anlat:**
   - Çocuğun kendi cümleleriyle anlatarak öğrenmesini (Feynman tekniği) destekleyen sesli/yazılı anlatım kartı.
9. **Cevap Kalkanı Rozeti:**
   - Doğrudan cevap vermek yerine ipucu ve adım adım rehberlik sunulduğunu veliye ve çocuğa şeffaf biçimde gösteren koruma rozeti.

---

## 4. Kaydırmasız Tek Ekran (`100dvh` + `FitViewport`) ve DEHB Hareket Kuralları

- **Kaydırmasız Tek Ekran:** Çocuk ekranları `.ekran-sigdir` (`height: 100dvh; width: 100%; overflow: hidden;`) içinde render edilir. İçerik, farklı ekran boylarında taşmaması için `FitViewport` (veya eşdeğer `ResizeObserver` ölçekleyici) ile tek bakışta görünür kalır.
- **Odak / DEHB Modu Kuralları:**
  - `html[data-mod="odak"]` aktifken arka plan illüstrasyonları `--backdrop-opacity: 0.24` değerine düşer.
  - Yalnızca aktif görev kartı `.focus-spotlight` ile vurgulanır; dikkat dağıtan süslemeler sadeleştirilir.
  - Hiçbir zaman baskı yaratan geri sayım sayacı veya keskin kırmızı hata uyarısı kullanılmaz.
- **Hareket Azaltma (`prefers-reduced-motion: reduce`):**
  - Kullanıcı sistem düzeyinde hareket azaltmayı açtığında tüm `transition` ve `animation` kuralları `none !important` olarak devre dışı kalır.

---

## 5. Tüm 10 Rota → Ekran Eşlemesi

| Rota | Ekran Adı | Ana Bileşenler ve Özellikler |
| --- | --- | --- |
| `/` | Ana Sayfa (Landing) | Hero maskot (`kaplumbaga-mutlu.svg`), Standart/Odak önizleme, Cevap Kalkanı rozeti, tek ekran düzeni |
| `/fiyatlar` | Fiyatlandırma | Şeffaf veli plan kartları (`.clay-card`), karşılaştırma, güven rozetleri |
| `/veli` | Veli Kurulum | Çocuk profili, sınıf/ders seçimi, varsayılan Standart / Odak modu tercihi |
| `/ozet` | Veli Özeti | Haftalık ilerleme, güçlü yönler, Cevap Kalkanı kullanım özeti |
| `/cocuk` | Çocuk Ana Ekranı | 4 ders kartı (Matematik, Türkçe, Fen, Sosyal), Adım maskotu, mola sayacı |
| `/cocuk/matematik` | Matematik Dersi | Adım Taşları, Defterimi Göster (`.notebook-paper`), Adım'a Anlat, Cevap Kalkanı |
| `/cocuk/turkce` | Türkçe Dersi | Okuma Cetveli (`.reading-ruler`), `Andika` (`.font-reader`) okuma metni, anlama soruları |
| `/cocuk/fen` | Fen Bilimleri Dersi | Keşif kartları, gözlem adımları, Adım'a Anlat, Adım Taşları |
| `/cocuk/sosyal` | Sosyal Bilgiler Dersi | Günlük yaşam senaryoları, harita/durum kartları, Adım Taşları |
| `/cocuk/bitti` | Ders Tamamlandı / Mola | Kutlama ekranı (`kaplumbaga-sevincli.svg`), eriyen dondurma mola önerisi, eve dönüş |
