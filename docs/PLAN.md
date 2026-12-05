# Plan — İlkokul & DEHB Dostu AI Ödev Asistanı (çalışma adı: **AdımAdım**)

> Kaynak: `i_lkokul_dehb_dostu_ai_dev_asistan_hackathon_mvp_plan.html` (4 modüllü MVP) + 2 genişletme: **gelir modeli/abonelik**, **Türkçe okuma-anlama akışı**.
> Teslim: **Pazar 6 Aralık 13:00** — public GitHub repo, 8–15 slaytlık deck, konsept/mockup. Sunum 5 dk + 5 dk soru.
> Teknoloji: **Next.js PWA** (tek kod: web sitesi + tablete yüklenebilir uygulama) · **Gemini, Vertex AI** üzerinden · ses: tarayıcının Web Speech API'si (ücretsiz).

## 1. Ürün tek cümlede
Veli ödev sayfasının fotoğrafını çeker; yapay zekâ sayfayı 2 dakikalık tek kartlara böler; çocuk sesli arkadaşla, cevabı hiç almadan, defterinde kendisi çözer; akşam sonunda veliye 3 satırlık özet düşer.
**Rakiplerden net fark:** Cevabı veren chatbot değil (Photomath, ChatGPT); sayfayı DEHB'li çocuğun çalışma belleğine göre parçalayan, kağıt-kalemle çalıştıran Türkçe asistan.

## 2. Kapsam (MVP + genişletme)
| Modül | Hackathon'da çalışacak | Bilerek dışarıda |
|---|---|---|
| M1 Veli kurulumu | Çocuk profili (ad, sınıf, mod), foto çek/yükle, Standart ↔ Odak/DEHB modu | Çoklu çocuk, hesap/giriş sistemi |
| M2 AI motoru | `/api/parse`: foto → Gemini vision → **şemaya uyan JSON** (mikro adımlar, 3 kademeli ipucu, doğru ara değer). Geçersiz çıktı → 1 tekrar → net hata mesajı (asla uydurma yok) | Kendi modelimizi eğitmek |
| M3 Çocuk ekranı — Matematik | Tek kart, eriyen zamanlayıcı, Sesli Oku (TTS), İpucu İste (3 kademe), kağıt hatırlatıcısı, cevap kontrolü (yerel, deterministik), 2 görevde 1 hareket molası (Odak modu) | Avatar mağazası, liderlik tablosu |
| **M4 Türkçe okuma-anlama (yeni)** | Paragraf → cümle cümle sesli okuma kartı → tek soru kartı → ipucu: "cevabı hangi cümlede buluruz?" (kanıt cümlesi vurgusu) | Kompozisyon puanlama, el yazısı değerlendirme |
| M5 Veli içgörü | Oturum olay kaydı (cihazda, localStorage) → 3 satırlık özet (Gemini; hata olursa şablonla) | Öğretmen paneli, e-Okul |
| **M6 Gelir (yeni)** | Web tanıtım sayfası + fiyat sayfası + paywall: **Ücretsiz** (haftada 3 oturum) · **Aile** 149 TL/ay · yıllık 1.290 TL (fiyatlar araştırmayla kesinleşir). Ödeme simüle (gerçek ödeme yok) | Gerçek ödeme altyapısı, okul lisansı |
| Demo güvenliği | **Demo modu**: önceden test edilmiş 2 ödev (Mat + Türkçe) için kayıtlı JSON — internet/kota sorunu sahnede demoyu öldürmez | — |

**Güvenlik/etik kuralları (bağlayıcı):** AI cevabı asla doğrudan vermez (ipucu 1–2'de doğru değer geçemez, kod kontrol eder) · 7–10 yaş dili · tıbbi teşhis/iddia yok ("DEHB tanısı koyar" denmez) · fotoğraf sunucuda saklanmaz, çocuk verisi cihazda kalır (KVKK).

## 3. Veri sözleşmesi (ilk saatte kilitlenir — herkes buna göre çalışır)
`src/lib/schema.ts` (zod) + `fixtures/matematik-3.json`, `fixtures/turkce-3.json`. Taslak:
- Ortak: `ders: "matematik" | "turkce"`, `sinif`, `mod: "standart" | "odak_dehb"`, `toplam_tahmini_dk`
- Matematik: `gorevler[].mikro_adimlar[]` → `ekran_metni`, `kagit_hatirlatici`, `tahmini_sn`, `sokratik_ipuclari[3]`, `dogru_ara_deger`
- Türkçe: `metin.cumleler[]`, `sorular[]` → `soru_metni`, `secenekler?`, `dogru_cevap`, `kanit_cumle_no`, `sokratik_ipuclari[3]`
- Oturum olayı: `{ t, tur: "adim_basladi"|"ipucu"|"cevap"|"mola"|"bitti", soru_no, adim_no, dogru? }`

## 4. Takım ve görev dağılımı (orkestrasyon)
Lider (bu oturum, Opus) planlar, brief yazar, ölçer, birleştirir — ürün kodu yazmaz. İşçiler ayrı worktree'lerde paralel çalışır.

| ID | Görev | Rol | Bağımlılık | Dosyalar |
|---|---|---|---|---|
| T0 | Repo + Next.js + Vitest iskeleti, ilk commit, Vertex bağlantı testi | lider | — | kök |
| T1 | Veri sözleşmesi: zod şeması, 2 fixture, tipler, ADR-1 | architect (Carbon) | T0 | `src/lib/schema.ts`, `fixtures/*` |
| R1 | Kaynak doğrulama: DEHB istatistikleri (%89 yürütücü işlev, %62–81 çalışma belleği), Türkiye yaygınlığı, rakipler + fiyatları | researcher (Hydrogen xhigh) | — | `docs/arastirma.md` |
| T2 | AI motoru: `/api/parse` (Vertex Gemini, structured output, zod doğrulama, 1 tekrar, ipucu-sızıntı kontrolü) + `/api/summary` | worker a1 | T1 | `src/app/api/*`, `src/lib/ai/*` |
| T3 | Çocuk ekranı — Matematik (tek kart, zamanlayıcı, TTS, 3 ipucu, cevap kontrolü, mola) | worker a2 | T1 | `src/app/cocuk/*`, `src/components/child/*` |
| T4 | Veli akışı + web: onboarding, foto yükleme, mod anahtarı, tanıtım + fiyat + paywall | worker a3 | T1 | `src/app/(veli)/*`, `src/app/(site)/*` |
| T5 | Türkçe okuma-anlama akışı + oturum kaydı + veli özet ekranı | worker2 (Sonnet) | T1 | `src/app/cocuk/turkce/*`, `src/lib/session/*` |
| T6 | Testler: şema, cevap kontrolü, ipucu sızıntısı, oturum özeti (≥2 negatif test/alan) | tester (Hydrogen) | T2–T5 | `tests/*` |
| T7 | Entegrasyon: demo modu, PWA manifest, uçtan uca akış | worker | T2–T5 | çapraz |
| A1 | Bağımsız denetim (pedagojik kurallar, hata yolları, KVKK) | auditor | T7 | salt-okur |
| D1 | Pitch deck (10–12 slayt) + mockup görselleri + README | lider + ekip | R1 | `deck/`, `README.md` |

## 5. Zaman çizelgesi
| Ne zaman | Aşama | Bitti sayılır |
|---|---|---|
| Cmt 05:00–07:00 | Kurulum (T0) + sözleşme (T1) + araştırma (R1) | `npm test` geçer, fixture'lar şemaya uyar, Vertex'ten 1 cevap alındı |
| Cmt 07:00–15:00 | Paralel geliştirme T2–T5 | Her işçi kapıdan (gate) geçti, lider diff + test doğruladı |
| Cmt 15:00–20:00 | Entegrasyon T7 + testler T6 + denetim A1 | Foto → kartlar → çocuk akışı → veli özeti uçtan uca çalışır |
| Cmt 20:00–02:00 | Gerçek ödev fotoğraflarıyla prova, hata düzeltme | 5 gerçek sayfadan ≥4'ü doğru parçalanır |
| Paz 08:00–12:00 | Deck, mockup, README, GitHub public, (isteğe bağlı) Vercel | Teslim paketi hazır |
| Paz 12:00–13:00 | Demo provası ×2, teslim | 13:00 öncesi gönderildi |

## 6. "Bitti" tanımı (kabul)
1. `npm test` + `npm run build` hatasız (lider kendi çalıştırır).
2. Demo modunda Mat + Türkçe akışı internetsiz baştan sona çalışır.
3. Canlı modda gerçek bir 3. sınıf ödev fotoğrafı ≤10 sn'de geçerli JSON'a dönüşür.
4. Hiçbir ekranda 1. ve 2. ipucu doğru cevabı içermez (test kanıtlı).
5. Fiyat sayfası + paywall çalışır; deck 10–12 slayt; repo public.

## 7. Sizden gerekenler (abartmadan)
- **Vertex AI:** GCP proje ID'si + bölge (öneri `europe-west1`), Vertex AI API açık, "Vertex AI User" rollü bir servis hesabının **JSON anahtar dosyasının yolu**. Anahtar yalnızca `.env.local`'e yol olarak yazılır, repoya girmez.
- **Test materyali:** 3. sınıf Matematik + Türkçe ödev sayfalarının 3–5 net fotoğrafı (demo ve prova için).
- **Onay:** çalışma adı (AdımAdım), fiyatlar, GitHub hesabı (repo public olacak).
