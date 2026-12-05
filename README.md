# AdımAdım 🐢 — DEHB dostu, cevabı vermeyen ödev arkadaşı

**YTU × Meta Yapay Zekâ Hackathonu 2026** · İlkokul (1–4. sınıf) · Matematik, Türkçe, Fen ve Sosyal

Veli ödev sayfasının fotoğrafını çeker. Yapay zekâ sayfayı **tek seferde tek kart** olacak şekilde böler. Çocuk soruyu **kâğıt-kalemle kendisi** çözer; takıldığında cevabı değil, **3 kademeli Sokratik ipucu** alır. Akşam sonunda veliye 3 satırlık sakin bir özet düşer.

> AdımAdım bir eğitim destek aracıdır; teşhis koymaz, tedavi etmez.

| Çocuk: tek kart | Türkçe okuma | Veli paneli |
|---|---|---|
| ![Matematik kartı](docs/ekran/04-matematik-kart.png) | ![Türkçe okuma](docs/ekran/05-turkce-okuma.png) | ![Veli paneli](docs/ekran/02-veli-paneli.png) |
| **Çocuk karşılama** | **Tanıtım** | **Fiyatlar** |
| ![Karşılama](docs/ekran/03-cocuk-karsilama.png) | ![Tanıtım](docs/ekran/01-tanitim.png) | ![Fiyatlar](docs/ekran/06-fiyatlar.png) |

## Neden?

- Türkiye'de 2–4. sınıf öğrencileriyle yapılan ulusal çalışmada DEHB yaygınlığı **%12,4** — her 8 çocuktan yaklaşık biri (Ercan vd., 2022, *J Atten Disord*).
- DEHB'li çocukların **%89**'unda en az bir yürütücü işlev alanında, **%62**'sinde çalışma belleğinde güçlük ölçülmüş (Kofler vd., 2019).
- Uzun bir ödev sayfası çalışma belleğini aşar. Mevcut araçlar (fotoğraftan çözüm uygulamaları, genel sohbet botları) ise **cevabı verir**.
- AdımAdım sayfayı küçük kartlara böler ve cevabı vermez; çocuğun kendi bulmasına eşlik eder.

Tüm kaynaklar ve doğrulama notları: [`docs/arastirma.md`](docs/arastirma.md).

## Nasıl çalışır?

1. **Veli** (`/veli`) ödev fotoğrafını yükler → fotoğraf tarayıcıda küçültülür → `/api/parse`.
2. **Gemini 3.8 Flash (Vertex AI)** sayfayı okur, her soruyu mikro adımlara ve 3 ipucuna böler; çıktı **katı JSON şemasıyla** gelir.
3. Sunucu çıktıyı **zod ile doğrular**. Hiçbir ipucu doğru cevabı (rakamla ya da Türkçe yazıyla) içeremez — bunu **kod** denetler. Geçersizse bir kez yeniden denenir; yalnız tek tek sorular sorunluysa o sorular çıkarılır ve veliye söylenir; aksi hâlde net bir hata gösterilir. **İçerik asla onarılmaz ya da uydurulmaz.**
4. **Çocuk** (`/cocuk`) tek kartla çalışır: eriyen dondurma sayacı, sesli okuma, ipucu balonu, her 3 kartta bir hareket molası. Doğru cevapta kısa bir yıldız kutlaması; yanlışta sakin "Bir daha bakalım". 3 yanlıştan sonra bile cevap gösterilmez: "Velinle birlikte bakın."
5. **Türkçe okuma-anlama**: önce metin (Andika yazı tipi, cümle cümle dinleme), sonra sorular; 3. ipucunda doğru **kanıt cümlesi** vurgulanır.
6. **Veli özeti** (`/ozet`): "Bugün 6 sorudan 5'ini kendi başına çözdü · En çok ipucu istediği soru · Toplam süre ve mola".

## Canlı yapay zekâ — çocukla birlikte düşünür

Gemini yalnız sayfayı bölmekle kalmaz; çocuk çalışırken de devrededir. Hepsi aynı **Cevap Kalkanı**ndan geçer: model çıktısı zod ile doğrulanır, cevap veya ara değer içeren her yanıt **kodla reddedilir**, en fazla 2 model çağrısı yapılır.

| Özellik | Ne yapar | Uç nokta | Ölçülen süre |
|---|---|---|---|
| **Defterimi göster** | Çocuk kâğıttaki çözümünün fotoğrafını çeker; Gemini **ilk hatalı adımı** bulur ve cevabı söylemeden tek bir Sokratik soru sorar | `/api/defter` | ~8 sn |
| **Yanlışa özel ipucu** | Yanlış cevaptan sonra, o yanlışa özel kısa bir yönlendirme | `/api/ipucu` | ~5 sn |
| **Adım'a anlat** | Çocuk nasıl düşündüğünü söyler (Türkçe konuşma tanıma) ya da yazar; Adım düşüncesindeki yanılgıya göre soru sorar | `/api/ipucu` | ~5 sn |
| **Veli içgörüsü** | Son oturumlardan güçlü yan, zorlanılan konu ve yarın evde 5 dakikalık oyun önerisi; teşhis dili kodla yasak | `/api/icgoru` | ~8 sn |
| **Cevap Kalkanı rozeti** | Veliye gösterilir: "7 soru şemadan geçti · 21 ipucu kodla denetlendi · 0 sızıntı · Fotoğraf saklanmadı" | — | — |

Örnek (gerçek Vertex çıktısı): defterde `14 ÷ 7 = 3` yazan bir çözüm için → *"14 sayısını 7'ye bölme adımında bir işlem hatası görünüyor. Yedişer ritmik saydığında 14 sayısına kaçıncı adımda ulaşırsın?"*

Ayrıca: **Ödev sayfana bak** (soru "yukarıdaki tablo" gibi sayfaya atıf yapınca çocuk fotoğrafa bakabilir; fotoğraf yalnız cihazda), aşamalı bekleme ekranı, sürükle-bırak yükleme, yenilenince kaldığı yerden devam.

## İş modeli

**Ücretsiz** (haftada 3 oturum) · **Aile** 149 TL/ay · **Aile yıllık** 1.290 TL. Demo sürümde ödeme simüle edilir (`/fiyatlar`); kart bilgisi alınmaz.

## Ürün kuralları (kodla ve testlerle korunur)

| Kural | Nerede |
|---|---|
| AI cevabı asla vermez; ipuçları doğru değeri içeremez | `src/lib/schema.ts`, `src/lib/metin.ts` (`cevabiIceriyorMu`) |
| Model çıktısı doğrulanır; geçersiz → 1 tekrar → soru düzeyinde fail-closed → açık hata | `src/lib/ai/parse.ts` |
| Fotoğraf sunucuda saklanmaz, loglanmaz; oturum verisi yalnız cihazda (localStorage) | `src/app/api/parse/route.ts`, `src/lib/session/*` |
| Sakin tasarım: çözerken hareket yok; Odak (DEHB) modu ve `prefers-reduced-motion` desteği | `src/components/ui/*`, `docs/design/README.md` |
| Teşhis/tedavi iddiası yok | tüm arayüz metinleri |

## Model Usage

Uygulamadaki tüm yapay zekâ işleri **Google Gemini** modelleriyle, **Vertex AI** üzerinden (@google/genai, ADC kimlik doğrulaması, konum global) yapılır. Her çağrı sunucu tarafındaki bir API rotasından geçer; tarayıcıya anahtar gitmez.

| # | Özellik | Model | Girdi → Çıktı | Kod |
|---|---|---|---|---|
| 1 | **Ödev sayfasını okuma** | gemini-3.8-flash (çok kipli) | Ödev fotoğrafı → katı JSON şemasında ödev: ders (otomatik), sorular, tablolar / şekil kutuları, 1–2 mikro adım, 0–3 Sokratik ipucu | src/lib/ai/parse.ts, src/lib/ai/istem.ts, src/app/api/parse |
| 2 | **Yanlışa özel canlı ipucu / Adım'a anlat** | gemini-3.8-flash | Soru + çocuğun yanlış cevabı veya anlattığı düşünce → tek Sokratik yanıt + yanılgı türü | src/lib/ai/ipucu.ts, src/app/api/ipucu |
| 3 | **Defter kontrolü** | gemini-3.8-flash (çok kipli) | Defter fotoğrafı **veya** yazılı cevap → durum (tamam / hata_bulundu / doğru_yolda / okunamadı) + hatalı adım açıklaması + Sokratik soru | src/lib/ai/defter.ts, src/app/api/defter |
| 4 | **Veli içgörüsü** | gemini-3.8-flash | Son oturumların sayısal özeti + ödev başlığı → güçlü yan, zorlanılan konu, konuya özel 5 dk ekransız oyun | src/lib/ai/icgoru.ts, src/app/api/icgoru |
| 5 | **Doğal Türkçe ses** | gemini-3.8-flash-tts | Okunacak metin → WAV (kadın: Aoede, erkek: Puck) | src/lib/ai/ses.ts, src/app/api/ses |

**Güvenlik ve doğruluk (kodla korunur, model kararına bırakılmaz):**
- Her model çıktısı esponseJsonSchema ile istenir ve sunucuda **zod** ile doğrulanır; geçersizse en fazla 1 tekrar (istek başına en fazla 2 model çağrısı).
- **Cevap Kalkanı:** ipuçları, yönergeler ve canlı yanıtlar doğru cevabı veya ara değerleri (rakamla ya da Türkçe yazıyla) içeremez — src/lib/metin.ts (cevabiIceriyorMu). Sızan ipucu ayıklanır; içerik uydurulmaz.
- İçgörü metinlerinde teşhis/tedavi dili kodla yasaktır.
- Fotoğraflar sunucuda saklanmaz ve loglanmaz; çalışma verisi yalnız cihazda (localStorage).
- İnternetsiz yedek: ?demo=1 / DEMO_MODE=true → elle doğrulanmış örnek ödevler, model çağrısı yok.

**Ölçülen süreler (gerçek Vertex):** sayfa → kartlar 20–50 sn · canlı ipucu ~5 sn · defter kontrolü ~8 sn · içgörü ~8–13 sn · ses ~3 sn.
## Teknoloji

Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · `motion` · zod 4 · `@google/genai` (Vertex AI, ADC) · Vitest + Testing Library · Tasarım: Figma (tasarım sözleşmesi `docs/design/`).

## Çalıştırma

```bash
npm install
cp .env.example .env.local      # GOOGLE_CLOUD_PROJECT değerini girin
gcloud auth application-default login
npm run dev                     # http://localhost:3000
```

- Gerçek mod (varsayılan): `DEMO_MODE=false`, model `GEMINI_MODEL=gemini-3.8-flash`, konum `GOOGLE_CLOUD_LOCATION=global`.
- İnternetsiz yedek: çocuk ekranlarında `?demo=1` ya da `DEMO_MODE=true` — önceden hazırlanmış, elle doğrulanmış iki örnek ödev (`fixtures/`).

Komutlar: `npx vitest run` · `npm run typecheck` · `npm run lint` · `npm run build`

## Ölçümler (gerçek ödev fotoğraflarıyla)

- Altı gerçek çalışma sayfasının altısı da kartlara bölündü (tipik 23–49 sn; Vertex yavaşken bir sayfa 148 sn). Üç sayfada, ipucu cevabı ele veren birkaç soru otomatik olarak çıkarıldı ve veliye bildirildi — hiçbir ipucu cevabı içermedi.
- Bağımsız denetim (yapay zekâ denetçi, salt okunur): 8 kuralın 5'i temiz; 3 bulgu düzeltildi (yönerge sızıntı denetimi, istek başına en fazla 2 model çağrısı, sesli okuma koruması).
- 324 otomatik test: veri sözleşmesi, sızıntı kuralları (4 AI uç noktasının hepsi), cevap kontrolü, akışlar, plan/kota, oturum, gizlilik, dil ve sağlamlık.
- İkinci bağımsız denetim (19 bulgu: kota atlatma, biten ödevin geri gelmesi, Türkçe mikro adımlar vb.) — hepsi düzeltildi ve testlendi.

## Proje yapısı

```
src/app/            sayfalar: / · /fiyatlar · /veli · /ozet · /cocuk · /cocuk/{matematik,turkce,bitti} · /api/{parse,defter,ipucu,icgoru}
src/lib/            schema (sözleşme) · metin (Türkçe normalleştirme, sızıntı) · ai · check · session · plan
src/components/     ui (tasarım kiti) · child · reading · parent
fixtures/           demo ödevleri (özgün içerik)
docs/               PLAN · veri-sozlesmesi · arastirma · design
```

## Ekip

**TensorMinds** — Abdulsamet Arslan (Mekatronik Müh., UI/UX tasarım) · Muhammed Ali Akverdi (Mekatronik Müh., geliştirme) · Eren Kıraç (Matematik Müh., ürün yönetimi ve sunum). Geliştirme, bir lider yapay zekâ ajanının koordinasyonunda birden çok kodlama ajanıyla yürütüldü; her iş birim testleri, gerçek API ölçümü ve tarayıcı kontrolüyle kabul edildi.

## Lisans

[MIT](LICENSE) © 2026 TensorMinds
