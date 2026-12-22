# AdımAdım 🐢 — DEHB dostu, cevabı vermeyen ödev arkadaşı

**A1: Education & Learning** · YTU Startup House × Meta Yapay Zekâ Hackathonu 2026 · **TensorMinds**
İlkokul (1–4. sınıf) · Matematik, Türkçe, Fen ve Sosyal · Web uygulaması (Next.js)

Veli ödev sayfasının fotoğrafını çeker. Yapay zekâ sayfayı **tek seferde tek kart** olacak şekilde böler. Çocuk soruyu **kâğıt-kalemle kendisi** çözer; takıldığında cevabı değil, **3 kademeli Sokratik ipucu** alır. Akşam sonunda veliye 3 satırlık sakin bir özet düşer.

> AdımAdım bir eğitim destek aracıdır; teşhis koymaz, tedavi etmez.

[![AdımAdım tanıtım videosu (50 sn)](docs/ekran/00-video-kapak.jpg)](docs/sunum/AdimAdim-Tanitim-50sn.mp4)

**Tanıtım videosu (50 sn):** [`docs/sunum/AdimAdim-Tanitim-50sn.mp4`](docs/sunum/AdimAdim-Tanitim-50sn.mp4) (açılan sayfada "View raw" ile indirip izleyin, 37 MB) · **Sunum:** [`docs/sunum/AdimAdim-TensorMinds-Sunum.pptx`](docs/sunum/AdimAdim-TensorMinds-Sunum.pptx)

| Çocuk: tek kart | Türkçe okuma | Veli paneli |
|---|---|---|
| ![Matematik kartı](docs/ekran/04-matematik-kart.png) | ![Türkçe okuma](docs/ekran/05-turkce-okuma.png) | ![Veli paneli](docs/ekran/02-veli-paneli.png) |
| **Çocuk karşılama** | **Tanıtım** | **Fiyatlar** |
| ![Karşılama](docs/ekran/03-cocuk-karsilama.png) | ![Tanıtım](docs/ekran/01-tanitim.png) | ![Fiyatlar](docs/ekran/06-fiyatlar.png) |

## Neden?

- Türkiye'de 2–4. sınıf öğrencileriyle yapılan ulusal çalışmada DEHB yaygınlığı **%12,4**: her 8 çocuktan yaklaşık biri (Ercan vd., 2022, *J Atten Disord*). 5,4 milyon ilkokul öğrencisinden yaklaşık **670 bini** (MEB 2025–26).
- DEHB'li çocukların **%89**'unda en az bir yürütücü işlev alanında, **%62**'sinde çalışma belleğinde güçlük ölçülmüş (Kofler vd., 2019).
- Uzun bir ödev sayfası çalışma belleğini aşar. Mevcut araçlar (fotoğraftan çözüm uygulamaları, genel sohbet botları) ise **cevabı verir**.
- AdımAdım sayfayı küçük kartlara böler ve cevabı vermez; çocuğun kendi bulmasına eşlik eder.

Tüm kaynaklar ve doğrulama notları: [`docs/arastirma.md`](docs/arastirma.md).

## Nasıl çalışır?

1. **Veli** (`/veli`, demo veli kilidiyle korunur) ödev fotoğrafını yükler → fotoğraf tarayıcıda küçültülür → `/api/parse`.
2. **Gemini 3.8 Flash (Vertex AI)** sayfayı okur, dersi kendisi tanır, her soruyu mikro adımlara ve 3 ipucuna böler; çıktı **katı JSON şemasıyla** gelir.
3. Sunucu çıktıyı **zod ile doğrular**. Hiçbir ipucu doğru cevabı (rakamla ya da Türkçe yazıyla) içeremez; bunu **kod** denetler. Geçersizse bir kez yeniden denenir; yalnız tek tek sorular sorunluysa o sorular çıkarılır ve veliye söylenir; aksi hâlde net bir hata gösterilir. **İçerik asla onarılmaz ya da uydurulmaz.**
4. **Çocuk** (`/cocuk`) tek kartla çalışır: eriyen dondurma sayacı, sesli okuma, ipucu balonu, her 3 kartta bir hareket molası, Odak modu. Doğru cevapta kısa bir yıldız kutlaması; yanlışta sakin "Bir daha bakalım". 3 yanlıştan sonra bile cevap gösterilmez: "Velinle birlikte bakın."
5. **Türkçe, Fen ve Sosyal okuma-anlama**: önce metin (Andika yazı tipi, cümle cümle dinleme), sonra sorular; 3. ipucunda doğru **kanıt cümlesi** vurgulanır.
6. **Veli özeti** (`/ozet`): "Bugün 6 sorudan 5'ini kendi başına çözdü · En çok ipucu istediği soru · Toplam süre ve mola" ve yapay zekâ içgörüsü.

## Mimari

```mermaid
flowchart TB
  subgraph Tarayici["Tarayıcı (veli ve çocuk)"]
    direction LR
    V["/veli<br/>fotoğraf yükleme"]
    C["/cocuk/matematik · turkce · fen · sosyal<br/>tek kart akışı"]
    O["/ozet<br/>veli özeti"]
    LS[("localStorage<br/>oturum, ilerleme, plan")]
  end
  subgraph Sunucu["Next.js 16 sunucusu (App Router)"]
    direction LR
    PX["proxy.ts<br/>veli kilidi (çerez)"]
    API["API rotaları<br/>/api/parse · ipucu · defter · icgoru · ses"]
    AI["src/lib/ai<br/>istem + responseJsonSchema"]
    K["Cevap Kalkanı<br/>zod doğrulama + sızıntı denetimi<br/>1 tekrar, fail-closed"]
  end
  G["Vertex AI<br/>Gemini 3.8 Flash · Flash TTS"]
  V -- "küçültülmüş fotoğraf" --> API
  C -- "yanlış cevap, düşünce, defter fotoğrafı" --> API
  O -- "sayısal özet" --> API
  PX -.-> V & O
  API --> AI --> G
  G --> K --> API
  API -- "doğrulanmış JSON / WAV" --> Tarayici
  C <--> LS
  O <--> LS
```

- **İstemci:** React 19 bileşenleri (`src/components/{child,reading,parent,ui}`). Kart akışı, cevap kontrolü (`src/lib/check`), mola/sayaç ve ilerleme tamamen tarayıcıda çalışır; sayfa yenilenince kaldığı yerden devam eder.
- **Sunucu:** her yapay zekâ işi kendi API rotasında (`src/app/api/*`). Model çağrıları enjekte edilebilir istemci fonksiyonlarının (ör. `ModelCagirici`) arkasındadır; zaman aşımı ve istek başına en fazla 2 çağrı sınırı bu istemcilerde uygulanır. Vertex AI istemcisi tek yerde kurulur (`vertexIstemciOlustur`, `src/lib/ai/gemini.ts`).
- **Doğrulama katmanı:** veri sözleşmesi `src/lib/schema.ts` (zod), Türkçe normalleştirme ve sızıntı denetimi `src/lib/metin.ts`, teşhis dili filtresi `src/lib/ai/guvenlik.ts`. Model kararına bırakılmaz, testlerle korunur.
- **Veri:** fotoğraf sunucuda saklanmaz ve loglanmaz; kalıcı çocuk verisi yalnız cihazda (localStorage). Yapay zekâ özellikleri gerekli girdiyi (fotoğraf, cevap, metin) işlenmek üzere sunucu üzerinden Vertex AI'ye gönderir. Veritabanı yok.
- **Demo:** `DEMO_MODE=true` → API rotaları model çağırmaz, kayıtlı yanıtlar döner. Çocuk ekranlarında `?demo=1`, `fixtures/` altındaki elle doğrulanmış 4 örnek ödevden (matematik, Türkçe, fen, sosyal) ilgili dersinkini açar.

## Canlı yapay zekâ — çocukla birlikte düşünür

Gemini yalnız sayfayı bölmekle kalmaz; çocuk çalışırken de devrededir. Çocuğa ve veliye metin üreten özellikler **Cevap Kalkanı** yaklaşımıyla korunur: model çıktısı zod ile doğrulanır, çocuğa giden ve cevap veya ara değer içeren yanıt **kodla reddedilir**, en fazla 2 model çağrısı yapılır.

| Özellik | Ne yapar | Uç nokta | Ölçülen süre |
|---|---|---|---|
| **Defterimi göster** | Çocuk kâğıttaki çözümünün fotoğrafını çeker; Gemini **ilk hatalı adımı** bulur ve cevabı söylemeden tek bir Sokratik soru sorar | `/api/defter` | ~8 sn |
| **Yanlışa özel ipucu** | Yanlış cevaptan sonra, o yanlışa özel kısa bir yönlendirme | `/api/ipucu` | ~5 sn |
| **Adım'a anlat** | Çocuk nasıl düşündüğünü söyler (Türkçe konuşma tanıma) ya da yazar; Adım düşüncesindeki yanılgıya göre soru sorar | `/api/ipucu` | ~5 sn |
| **Veli içgörüsü** | Son oturumlardan güçlü yan, zorlanılan konu ve yarın evde 5 dakikalık oyun önerisi; teşhis dili kodla yasak | `/api/icgoru` | ~8 sn |
| **Doğal Türkçe ses** | Soruları ve okuma metnini sakin bir sesle okur; servis yanıt vermezse tarayıcı sesine düşer | `/api/ses` | ~3 sn |
| **Cevap Kalkanı rozeti** | Veliye gösterilir: "7 soru şemadan geçti · 21 ipucu kodla denetlendi · 0 sızıntı · Fotoğraf saklanmadı" | — | — |

Örnek (gerçek Vertex çıktısı): defterde `14 ÷ 7 = 3` yazan bir çözüm için → *"14 sayısını 7'ye bölme adımında bir işlem hatası görünüyor. Yedişer ritmik saydığında 14 sayısına kaçıncı adımda ulaşırsın?"*

Ayrıca: **Ödev sayfana bak** (soru "yukarıdaki tablo" gibi sayfaya atıf yapınca çocuk fotoğrafa bakabilir; fotoğraf yalnız cihazda), aşamalı bekleme ekranı, sürükle-bırak yükleme, yenilenince kaldığı yerden devam.

## Model Usage

Uygulamadaki tüm yapay zekâ işleri **Google Gemini** modelleriyle, **Vertex AI** üzerinden yapılır (`@google/genai`; kimlik doğrulama ADC ya da isteğe bağlı servis hesabı JSON'u; varsayılan konum `global`). Her çağrı sunucu tarafındaki bir API rotasından geçer; tarayıcıya anahtar gitmez.

| # | Özellik | Model | Girdi → Çıktı | Kod |
|---|---|---|---|---|
| 1 | **Ödev sayfasını okuma** | `gemini-3.8-flash` (çok kipli) | Ödev fotoğrafı → katı JSON şemasında ödev: ders (otomatik), sorular, tablolar / şekil kutuları, 1–2 mikro adım, 0–3 Sokratik ipucu | `src/lib/ai/parse.ts`, `src/lib/ai/istem.ts`, `src/app/api/parse` |
| 2 | **Yanlışa özel canlı ipucu / Adım'a anlat** | `gemini-3.8-flash` | Soru + çocuğun yanlış cevabı veya anlattığı düşünce → tek Sokratik yanıt + yanılgı türü | `src/lib/ai/ipucu.ts`, `src/app/api/ipucu` |
| 3 | **Defter kontrolü** | `gemini-3.8-flash` (çok kipli) | Defter fotoğrafı **veya** yazılı cevap → durum (tamam / hata_bulundu / doğru_yolda / okunamadı) + hatalı adım açıklaması + Sokratik soru | `src/lib/ai/defter.ts`, `src/app/api/defter` |
| 4 | **Veli içgörüsü** | `gemini-3.8-flash` | Son oturumların sayısal özeti + ödev başlığı → güçlü yan, zorlanılan konu, konuya özel 5 dk ekransız oyun | `src/lib/ai/icgoru.ts`, `src/app/api/icgoru` |
| 5 | **Doğal Türkçe ses** | `gemini-3.8-flash-tts` | Okunacak metin (en çok 1.200 karakter) → WAV (kadın: Aoede, erkek: Puck) | `src/lib/ai/ses.ts`, `src/app/api/ses` |

Yedek model: `GEMINI_MODEL_FALLBACK` tanımlıysa ve ana modele erişilemezse (403/404, `NOT_FOUND`, `PERMISSION_DENIED`) aynı istek yedek modelle denenir; istek başına toplam çağrı sınırı (2) değişmez. Seslendirmede yedek model yoktur.

**Kullanılan teknikler:**
- **Yapılandırılmış çıktı:** ses dışındaki her model çağrısı `responseJsonSchema` ile istenir ve sunucuda **zod** ile doğrulanır; geçersizse en fazla 1 tekrar (istek başına en fazla 2 model çağrısı).
- **İstem tasarımı:** derse göre ayrı yönergeler (matematik, Türkçe, fen, sosyal), Sokratik ipucu merdiveni (1–2. ipucu yön gösterir, 3. ipucu son adımı işaret eder), yanılgı türü sınıflandırması (`src/lib/ai/istem.ts`).
- **Çok kipli girdi:** ödev sayfası ve defter fotoğrafları doğrudan modele verilir; el yazısı ve tablolar okunur.
- **Fotoğraf sınıflandırması:** model önce fotoğrafın gerçekten bir ödev ya da çalışma kâğıdı olup olmadığını ayrı bir alanda (`odev_mi`) bildirir; "hayır" ise kod ödev oluşturmaz, veliye "Bu fotoğrafta ödev sorusu göremedik" denir ve günlük hak düşmez.
- **Cevap Kalkanı:** ipuçları, yönergeler ve canlı yanıtlar doğru cevabı veya ara değerleri (rakamla ya da Türkçe yazıyla) içeremez: `src/lib/metin.ts` (`cevabiIceriyorMu`). Sızan ipucu ayıklanır; içerik uydurulmaz.
- İçgörü metinlerinde teşhis/tedavi dili kodla yasaktır (`src/lib/ai/guvenlik.ts`).
- Fotoğraflar sunucuda saklanmaz ve loglanmaz; çalışma verisi yalnız cihazda (localStorage) tutulur. İşlenmek üzere gönderilen girdiler Vertex AI'ye iletilir.

**Neden Gemini?** Brief Meta'nın Muse Glimmer modelini tercih ediyor ve kullanım durumu gerektirdiğinde başka modellere izin veriyor. Bizim çekirdek akışımız üç şeye birden dayanıyor: Türkçe el yazısı ve tablo içeren ödev fotoğraflarını okumak, sonucu katı bir JSON şemasıyla döndürmek ve çocuğa doğal Türkçe sesle okumak. Hackathon süresinde bu üçünü tek bir sağlayıcıda, gerçek ödev fotoğraflarıyla ölçerek doğrulayabildiğimiz model Gemini oldu. Model çağrısı tek bir arayüzün arkasında olduğu ve doğrulama katmanı modelden bağımsız olduğu için başka bir modele (ör. Muse Glimmer ya da Llama) geçmek doğrulama katmanını değil, `src/lib/ai/` altındaki model istemcilerini (`gemini.ts`, `ipucu.ts`, `defter.ts`, `icgoru.ts`, `ses.ts`) değiştirmeyi gerektirir.

**Ölçülen süreler (gerçek Vertex):** sayfa → kartlar 20–50 sn · canlı ipucu ~5 sn · defter kontrolü ~8 sn · içgörü ~8–13 sn · ses ~3 sn.

## İş modeli

Veliye abonelik: **Ücretsiz** (günde 1 ödev) · **Aile** 299 TL/ay (günde 15 ödev) · **Aile yıllık** 2.590 TL (günde 15 ödev, aylığa göre %28 tasarruf). Demo sürümde ödeme simüle edilir (`/fiyatlar`); kart bilgisi alınmaz. Pazar, rakip ve büyüme planı: [sunum](docs/sunum/AdimAdim-TensorMinds-Sunum.pptx).

## Ürün kuralları (kodla ve testlerle korunur)

| Kural | Nerede |
|---|---|
| AI cevabı asla vermez; ipuçları doğru değeri içeremez | `src/lib/schema.ts`, `src/lib/metin.ts` (`cevabiIceriyorMu`) |
| Model çıktısı doğrulanır; geçersiz → 1 tekrar → soru düzeyinde fail-closed → açık hata | `src/lib/ai/parse.ts` |
| Fotoğraf sunucuda saklanmaz, loglanmaz; oturum verisi yalnız cihazda (localStorage) | `src/app/api/parse/route.ts`, `src/lib/session/*` |
| Sakin tasarım: çözerken hareket yok; Odak (DEHB) modu ve `prefers-reduced-motion` desteği | `src/components/ui/*`, `docs/design/README.md` |
| Teşhis/tedavi iddiası yok | tüm arayüz metinleri, `src/lib/ai/guvenlik.ts` |

## Çalıştırma

Gereksinimler: Node.js 20.9 veya üstü (v24 ile denendi), npm. Gerçek mod için Vertex AI etkin bir Google Cloud projesi ve `gcloud` CLI.

```bash
npm install
cp .env.example .env.local      # GOOGLE_CLOUD_PROJECT değerini girin
gcloud auth application-default login
npm run dev                     # http://localhost:3000
```

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `GOOGLE_CLOUD_PROJECT` | — | Vertex AI'nin açık olduğu proje; boşsa servis hesabı JSON'undaki `project_id` kullanılır |
| `GOOGLE_CLOUD_LOCATION` | `global` | Vertex konumu |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | — | İsteğe bağlı servis hesabı JSON'u (ham ya da base64; `client_email` ve `private_key` zorunlu). Boşsa ADC kullanılır |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Ana model |
| `GEMINI_MODEL_FALLBACK` | — (`.env.example`: `gemini-3-flash-preview`) | Ana modele erişilemezse yedek |
| `GEMINI_TTS_MODEL` | `gemini-3.8-flash-tts` | Seslendirme modeli |
| `ADIM_SES` | `Aoede` | İstekte ses belirtilmezse kullanılan ses |
| `DEMO_MODE` | `false` | `true`: model çağrısı yapılmaz, kayıtlı örnek ödev ve yanıtlarla çalışır |
| `VELI_KULLANICI` / `VELI_SIFRE` | `admin` / `admin` | Demo veli kilidi; gerçek kimlik doğrulama değildir, çocuğun veli ekranına yanlışlıkla girmesini önler |

- **İnternetsiz deneme:** Google Cloud hesabı olmadan `.env.local` içinde `DEMO_MODE=true` yapın. Bu modda yüklenen fotoğraf okunmaz (matematik ya da Türkçe örnek ödevi döner) ve doğal ses kapalıdır. `?demo=1` tek başına yalnız örnek ödevi açar; canlı ipucu, defter kontrolü ve ses yine modele istek gönderir.
- **Üretim:** `npm run build` ardından `npm start`.
- **Sunucusuz ortam (ör. Vercel):** `gcloud` oturumu yerine `GOOGLE_SERVICE_ACCOUNT_JSON` değişkenini ortam ayarlarına gizli değer olarak girin; anahtarı repoya koymayın. Herkese açık yayında `VELI_KULLANICI` / `VELI_SIFRE` varsayılanlarını değiştirin.

Komutlar: `npx vitest run` · `npm run typecheck` · `npm run lint` · `npm run build`

## Ölçümler ve testler

- Altı gerçek çalışma sayfasının altısı da kartlara bölündü (tipik 23–49 sn; Vertex yavaşken bir sayfa 148 sn). Üç sayfada, ipucu cevabı ele veren birkaç soru otomatik olarak çıkarıldı ve veliye bildirildi; hiçbir ipucu cevabı içermedi.
- **837 otomatik test** (Vitest + Testing Library): veri sözleşmesi, sızıntı kuralları (4 AI uç noktasının hepsi), cevap kontrolü, kart akışları, plan/kota, oturum ve devam, gizlilik, Türkçe dil kuralları, erişilebilirlik ve taşma/yerleşim regresyonları.
- Birden çok tur bağımsız yapay zekâ denetimi (salt okunur denetçi ajanlar) yapıldı: ürün kuralları, kota atlatma, uçtan uca akış, tasarım taşmaları. Bulunan her gerçek hata düzeltildi ve teste bağlandı.

## Proje yapısı

```
src/app/            sayfalar: / · /tanitim · /fiyatlar · /giris · /veli · /ozet · /cocuk
                    /cocuk/{matematik,turkce,fen,sosyal,bitti}
                    /api/{parse,ipucu,defter,icgoru,ses,veli-giris}
src/proxy.ts        veli ekranları için demo kilidi
src/lib/            schema (sözleşme) · metin (Türkçe normalleştirme, sızıntı) · ai · check · session · plan · ses
src/components/     ui (tasarım kiti) · child · reading · parent · ayarlar · giris
fixtures/           demo ödevleri (özgün içerik)
tests/              birim ve bileşen testleri
docs/               PLAN · veri-sozlesmesi · arastirma · design · ekran · sunum
```

## Teknoloji

Next.js 16 (App Router, TypeScript) · React 19 · Tailwind CSS 4 · `motion` · zod 4 · `@google/genai` (Vertex AI; ADC ya da servis hesabı) · Vitest + Testing Library · Tasarım: Figma (tasarım sözleşmesi `docs/design/`).

## Ekip

**TensorMinds**
- **Muhammed Ali Akverdi**: yapay zekâ ve geliştirme (Mekatronik Mühendisliği, 1. sınıf)
- **Abdulsamet Arslan**: UI/UX tasarım (Mekatronik Mühendisliği, hazırlık)
- **Eren Kıraç**: ürün yönetimi ve sunum (Matematik Mühendisliği, 4. sınıf)

Geliştirme, bir lider yapay zekâ ajanının koordinasyonunda birden çok kodlama ajanıyla yürütüldü; her iş birim testleri, gerçek API ölçümü ve tarayıcı kontrolüyle kabul edildi.

## Lisans

[MIT](LICENSE) © 2026 TensorMinds
