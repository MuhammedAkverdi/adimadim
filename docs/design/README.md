# AdımAdım — Tasarım sözleşmesi (web v1, OWNER onaylı 2026-12-05)

Kaynak: Figma "AdımAdım — Web Tasarım v1" (https://www.figma.com/design/JG2ZWpuqqnUU9qinrSqEZJ).
Ekran görselleri: `docs/design/ekranlar/*.png` (1440×900). Varlıklar: `public/maskot`, `public/ikon`, `public/sayac`.
Bu dosya bağlayıcıdır: renk, yazı ve ölçüleri buradan alın; uydurmayın.

## 1. Renk token'ları (CSS değişkeni → Standart / Odak (DEHB))
Odak modu `<html data-mod="odak">` ile açılır; aynı değişkenler yumuşak tonlara döner.

| Değişken | Kullanım | Standart | Odak |
|---|---|---|---|
| `--bg-zemin` | sayfa zemini | #FFF8EC | #F4F1EA |
| `--bg-kart` | kart, balon | #FFFFFF | #FFFFFF |
| `--cizgi` | kenarlık, boş taş | #EDE4D3 | #E2DED6 |
| `--metin-ana` | ana metin | #2B2A4C | #2F3140 |
| `--metin-ikincil` | açıklama | #6B6A88 | #6E7080 |
| `--metin-ters` | koyu zemin üstü | #FFFFFF | #FFFFFF |
| `--yesil` | ana buton, bitti taşı | #3DBE8B | #5BA889 |
| `--yesil-koyu` | logo, ana buton gölgesi | #23936A | #3F8A6E |
| `--yesil-acik` | yükleme alanı | #DDF6EA | #E6F0EA |
| `--sari` | ipucu butonu, şimdiki taş | #FFC94A | #E9C46A |
| `--sari-acik` | defter notu, vurgulu cümle | #FFF1C7 | #F7EED6 |
| `--mavi` | mola halkası | #5AB6F0 | #7FA9C9 |
| `--mavi-acik` | mola zemini, soru etiketi | #DFF1FD | #E8EEF3 |
| `--mercan` | sayaç çubuğu | #FF7A6B | #D99A8F |
| `--mercan-acik` | sayaç çubuğu zemini | #FFE3DE | #F3E6E3 |
| `--lila` | seçenek harfi, Odak anahtarı | #A78BFA | #A99CC9 |
| `--lila-acik` | Türkçe etiketi, Odak çipi | #EEE8FF | #EEEAF5 |

## 2. Yazı (next/font/google)
- **Baloo 2** 700/800 — başlıklar, buton etiketleri, büyük sayılar.
- **Nunito** 600/700/800 — arayüz ve kart metni.
- **Andika** 400/700 — çocuğun okuduğu metinler (okuma cümleleri, kanıt cümlesi).
- Ölçek (web): ekran başlığı 76–84, kart başlığı 46–50, kart metni 30–34, okuma 32–34 (satır yüksekliği %145–150), buton 26–28, etiket 18, küçük 14–16.

## 3. Bileşenler
| Bileşen | Ölçü / görünüm |
|---|---|
| **Buton** (`ana` / `ikincil` / `ipucu`) | Yükseklik ~76, köşe 30, sol 16 / sağ 32 iç boşluk, solda 48px yuvarlak beyaz rozet içinde 28px ikon. Gölge: 0 6px 0 (ana `--yesil-koyu`, ikincil `--cizgi`, ipucu #E0A82E) — "tombul" görünüm; basılınca 4px aşağı iner, gölge 2px olur. İkincil: beyaz zemin, 3px `--cizgi` kenar, yeşil-koyu yazı. İpucu: sarı zemin, koyu yazı. |
| **Kart** | Beyaz, köşe 44, 3px `--cizgi` kenar, gölge 0 10px 0 `--cizgi`, iç boşluk 40/56. |
| **Adım taşı** (`bitti` / `simdi` / `sirada`) | 64×48, köşe 24. Bitti: yeşil + beyaz onay. Şimdi: sarı + beyaz yıldız + 7px #FFE7A3 hale. Sırada: `--cizgi`. |
| **Dondurma sayaç** | Beyaz hap (köşe 28, 2px kenar): dondurma SVG + "Kalan süre" (13) + 150×12 çubuk (mercan / mercan-açık) + süre (Baloo 26). Çubuk zamanla erir (genişlik azalır). |
| **Maskot** | `kaplumbaga-mutlu` (varsayılan), `-sevincli` (doğru cevap, mola, kutlama), `-dusunen` (ipucu verirken). |
| **Konuşma balonu** | Beyaz, köşe 40, 4px `--sari` kenar; üstte "İpucu n / 3" sarı çip + 3 nokta. |
| **Defter notu** | `--sari-acik` zemin, 2px `--sari` kenar, köşe 18, kalem ikonu. |
| **Çip** | Köşe 20, iç boşluk 8/18, Nunito 800 18. |
| **Cevap kutusu** | 150×80, köşe 24, 3px kesikli `--yesil` kenar, %50 `--yesil-acik` zemin. |
| **Üst çubuk** | Logo (mini maskot + "AdımAdım" Baloo 800 34 yeşil-koyu) · adım taşları + "Adım 2 / 6" · "Odak modu" çipi + sayaç. |
| Dekor | Köşelerde büyük, soluk yuvarlak lekeler (açık token'lar). Okuma alanının arkasında dekor yok. |

## 4. Hareket kuralları (bağlayıcı — DEHB)
- Çocuk okurken/çözerken ekranda **hiçbir şey hareket etmez**. Sayaç çubuğu yalnızca yavaşça kısalır.
- Animasyon yalnızca: kart geçişi (fade + 12px kayma, 300–450 ms ease-out), buton basma, doğru cevap (maskot sevinçli + 6–8 yıldız patlaması, ≤ 900 ms), mola ve kutlama ekranları.
- `prefers-reduced-motion: reduce` ve Odak modunda: geçişler yalnızca fade, yıldız patlaması kapalı.
- Yanıp sönme, sallanma, sonsuz döngü animasyonu yok.

## 5. Ekran → sayfa eşlemesi
| Figma ekranı | Görsel | Rota |
|---|---|---|
| Çocuk 1 · Karşılama | `01-karsilama.png` | `/cocuk` |
| Çocuk 2 · Matematik tek kart | `02-matematik-kart.png` | `/cocuk/calis` (ders=matematik) |
| Çocuk 3 · İpucu | `03-ipucu.png` | `/cocuk/calis` içinde ipucu durumu |
| Çocuk 4 · Türkçe okuma | `04-turkce-okuma.png` | `/cocuk/calis` (ders=turkce, okuma aşaması) |
| Çocuk 4b · Türkçe soru | `04b-turkce-soru.png` | `/cocuk/calis` (ders=turkce, soru aşaması) |
| Çocuk 5 · Mola | `05-mola.png` | `/cocuk/calis` içinde mola durumu |
| Çocuk 6 · Kutlama | `06-kutlama.png` | `/cocuk/bitti` |
| Veli · Panel | `07-veli-paneli.png` | `/veli` |
| Tanıtım + Fiyat (henüz çizilmedi) | — | `/`, `/fiyatlar` — aynı token'larla |

## 6. Dil
Tüm metinler Türkçe, 7–10 yaş için kısa cümleler. Cevabı ele veren ifade yok. Teşhis/tedavi iddiası yok.
