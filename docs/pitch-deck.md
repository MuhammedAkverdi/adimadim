# AdımAdım — Pitch Deck içeriği (resmî format: 10 slayt, 5 dakika)

> Resmî sıra ve süreler (hackathon sunumu). Teslim: en fazla 15 slayt (8–15), pptx. Sunum 5 dk + 5 dk jüri soru-cevap.
> Jüri kriterleri: (1) Teknik uygulama ve çalışan demo · (2) Model kullanımının derinliği · (3) Tema uyumu ve problem anlayışı · (4) Etki ve iş modeli · (5) Kullanıcı deneyimi ve tasarım · (6) Sunum ve iletişim.
> Kural: yalnız ✅ doğrulanmış veriler (`docs/arastirma.md`). Teşhis/tedavi dili yok — "destekler, kolaylaştırır".
> Durum: ✅ hazır · ✏️ bilgi lazım · ⚠️ dikkat

| # | Slayt | Süre | Başlangıç |
|---|---|---|---|
| 1 | Kapak | 15 sn | 0:00 |
| 2 | Takım | 20 sn | 0:15 |
| 3 | Problem | 30 sn | 0:35 |
| 4 | Çözüm | 30 sn | 1:05 |
| 5 | Ürün & Demo | 90 sn | 1:35 |
| 6 | İş Modeli | 30 sn | 3:05 |
| 7 | Hedef Kitle | 20 sn | 3:35 |
| 8 | Pazar Analizi | 25 sn | 3:55 |
| 9 | Rakipler | 25 sn | 4:20 |
| 10 | Kapanış | 15 sn | 4:45 |
| Ek | Doğrulama (beklemede) · SWOT · Teknik mimari & güvenlik · Kaynaklar | jüri sorularında | — |

---

## 1. Kapak (15 sn) ✅ / ✏️ case kodu
- **AdımAdım** — Cevabı vermez, düşündürür.
- Uzun ödev, küçük adımlar · DEHB dostu ödev arkadaşı · 1–4. sınıf
- Takım: **TensorMinds** · Tema: Eğitim ve Öğrenme · ✏️ seçilen case kodu (ör. A3)
- Konuşma: "Biz TensorMinds. AdımAdım'ı anlatacağız: cevabı vermeyen, düşündüren bir ödev arkadaşı."

## 2. Takım (20 sn) ✅
| Kişi | Bölüm | Rol |
|---|---|---|
| Abdulsamet Arslan | Mekatronik Mühendisliği | Tasarımcı (UI/UX) |
| Muhammed Ali Akverdi | Mekatronik Mühendisliği | Geliştirici (yapay zekâ + uygulama) |
| Eren Kıraç | Matematik Mühendisliği | Ürün yöneticisi, sunum |
- Konuşma: "Tasarım, geliştirme ve ürün — üç kişilik, uçtan uca çalışan bir ekibiz."

## 3. Problem (30 sn) ✅
- Hikâye (ilk 15 sn): "Akşam 8. 3. sınıftaki Ece'nin önünde 20 soruluk bir bölme sayfası var. 4. soruda dikkati dağılıyor; sayfa gözünde büyüyor; ödev gözyaşıyla bitiyor."
- **Tek sayı:** Türkiye'de 2–4. sınıflarda DEHB yaygınlığı **%12,4 — her 8 çocuktan biri** (Ercan vd., 2022).
- **Neden:** DEHB'li çocukların **%62**'sinde çalışma belleği güçlüğü (Kofler vd., 2019) → uzun sayfa çalışma belleğini aşıyor.
- **Mevcut araçlar cevabı veriyor** (fotoğraftan çözüm uygulamaları, sohbet botları) → çocuk öğrenmiyor, veli her akşam yanında oturuyor.

## 4. Çözüm (30 sn) ✅
- **Özgün yaklaşım:** sayfayı **tek kartlara**, her soruyu **küçük adımlara** böler; çocuk **kâğıt-kalemle kendisi** çözer; yapay zekâ **cevabı asla vermez** — kodla denetlenir.
- 4 adımlı akış: **Veli fotoğraf çeker → Yapay zekâ sayfayı okur, kartlara böler → Çocuk tek kartla çalışır (ipucu, Adım'a anlat, Defterimi oku, sesli okuma, Odak modu) → Veli akşam 3 satırlık özet + 5 dk oyun önerisi alır.**
- Matematik · Türkçe · Fen · Sosyal.

## 5. Ürün & Demo (90 sn) ✅ → ✏️ prova + yedek video
Canlı akış:
1. (15 sn) Veli paneli → gerçek bölme sayfası fotoğrafı → ~20 sn → 7 kart (beklerken aşamalar: "Sorular okunuyor…").
2. (25 sn) Çocuk ekranı, **Odak modu** → tablolu soru → bilerek yanlış → **yanlışa özel ipucu** (sesli).
3. (25 sn) **Defterimi oku** → yanlış çözülmüş defter fotoğrafı → "Dörder saymayı hedefe varmadan bitirmişsin…" (cevabı söylemiyor).
4. (15 sn) Akşam özeti → **İçgörü al** → konuya özel oyun önerisi.
- Ölçülenler (gerçek model): sayfa → kartlar 20–50 sn · canlı ipucu ~5 sn · defter kontrolü ~8 sn · ses ~3 sn.
- Yedek: kayıtlı video + internetsiz demo modu.

## 6. İş Modeli (30 sn) ✅
- **Freemium B2C, ödeyen veli:** Ücretsiz (günde 1 ödev) · **Aile 299 TL/ay** · **Aile yıllık 2.590 TL** (günde 15 ödev).
- Karşılaştırma: Morpa Kampüs 12 ay 7.200 TL ✅ → AdımAdım yıllık 2.590 TL (≈ 2,8 kat daha uygun).
- Maliyet: hızlı ve düşük maliyetli model; fotoğraf saklanmadığı için depolama maliyeti yok, veri cihazda.
- Büyüme: 0–3 ay pilot (30 aile) → 3–6 ay DEHB veli toplulukları, rehber öğretmenler, okul aile birlikleri → 6–12 ay ücretli aile tabanı.

## 7. Hedef Kitle (20 sn) ✅
- **Kullanıcı:** 6–10 yaş, ilkokul (1–4. sınıf) çocuk. **Müşteri:** veli.
- Persona: "Akşamları çocuğunun ödevine yardım etmekte zorlanan, çalışan, 30–45 yaş, ilkokul velisi; çocuğunda dikkat dağınıklığı var ya da DEHB tanısı almış."
- İkincil: rehber öğretmenler ve uzmanların ailelere önerebileceği bir araç.

## 8. Pazar Analizi (25 sn) ⚠️
| | | Büyüklük |
|---|---|---|
| TAM | Türkiye ilkokul (1–4. sınıf) öğrencileri | ≈ 5,4 milyon ⚠️ (MEB 2025–26, basın aktarımı) |
| SAM | İlkokulda DEHB'li çocuklar (çekirdek kitle) | ≈ 670 bin ⚠️ (× %12,4; oran 2–4. sınıf örnekleminden, tüm ilkokula uygulandı) |
| SOM | İlk yıl hedefi: çekirdek kitlenin %1'i | ≈ 6.700 aile ⚠️ varsayım |
- Güvenli cümle: "Her 8 çocuktan biri — yüz binlerce aile."
- Fırsat: dünyada çocuklarda yaygınlık %5–7,6 → Türkçe başlayıp diğer dillere açılabilir.

## 9. Rakipler (25 sn) ✅
| | Fotoğraftan ödev | Cevabı verir | Tek karta böler | DEHB'e özel | Defterdeki adım hatası |
|---|---|---|---|---|---|
| Photomath | ✓ | **Evet** | ✗ | ✗ | ✗ |
| ChatGPT / Gemini sohbet | ✓ | **Evet** | ✗ | ✗ | ✗ |
| Morpa / Okulistik | ✗ | kendi içeriğinde | ✗ | ✗ | ✗ |
| Kunduz / Brainly | ✓ | çoğunlukla | ✗ | ✗ | ✗ |
| **AdımAdım** | ✓ | **Hayır (kodla)** | ✓ | ✓ | ✓ |
- Avantaj: "İncelediğimiz araçların hiçbiri ilkokul için cevabı vermeden ödev sayfasını tek kartlara bölmüyor."

## 10. Kapanış (15 sn) ✅
- "Her 8 çocuktan biri için ödev artık bir savaş değil, adım adım bir yolculuk."
- **TensorMinds · AdımAdım — Cevabı vermez, düşündürür.** · GitHub bağlantısı · QR kod.

---

## Ek slaytlar (15'e kadar; jüri sorularında açılır)
- **E1 Doğrulama** ✏️ (beklemede — OWNER dolduracak).
- **E2 SWOT** ✅ — Güçlü: kodla denetlenen cevap vermeyen yapay zekâ, gerçek fotoğrafla çalışıyor, DEHB'e özel tasarım, 500+ otomatik test · Zayıf: kullanıcı testi yok, el yazısı kalitesi · Fırsat: Türkçe ve müfredata uygun rakip yok · Tehdit: büyük oyuncuların benzer mod eklemesi, çocuk verisi düzenlemeleri (veri cihazda tutularak azaltıldı).
- **E3 Teknik mimari ve güvenlik** ✅ — model çağrıları (sayfa okuma, canlı ipucu, defter kontrolü, veli içgörüsü, ses), şema doğrulama, cevap sızıntısı denetimi, istek başına en fazla 2 çağrı, fotoğraf saklanmaz.
- **E4 Kaynaklar** ✅ — Ercan 2022; Kofler 2019; Luman 2005; Wood 2018; Song 2023; Polanczyk 2007.
