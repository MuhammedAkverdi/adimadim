# AdımAdım — Geliştirici Tasarım Entegrasyon Paketi (Option C + Kaydırmasız Tek Ekran)

Bu klasör, `MuhammedAkverdi/adimadim` (Next.js 16 + Tailwind v4 + 324 Vitest testi) projesine doğrudan kopyalanabilecek (**drop-in**) tasarım token'larını, güncellenmiş bağlayıcı tasarım dokümanını ve maskot/sayaç SVG varlıklarını içerir.

Amaç: **Option C (Standart Modda canlı Duolingo / Khan Academy Kids enerjisi + Odak / DEHB Modunda sakin Pok Pok el yapımı kâğıt dinginliği)** ve **Kaydırmasız Tek Ekran (`100dvh`)** sistemini mevcut testleri ve route yapısını bozmadan projeye aktarmaktır.

---

## 1. Birebir Dosya Eşleme Tablosu (Drop-in)

Aşağıdaki dosyaları doğrudan `adimadim` deposundaki karşılıklarına kopyalayabilirsiniz:

| Bu Paketteki Dosya | `MuhammedAkverdi/adimadim` Hedef Yolu | Açıklama |
| --- | --- | --- |
| `design-handoff/src/app/globals.css` | `src/app/globals.css` | Tailwind v4 `@theme inline` + Option C Standart / Odak token'ları + `.clay-card`, `.clay-btn`, `.focus-spotlight`, `.reading-ruler`, `.notebook-paper`, `.ekran-sigdir` |
| `design-handoff/docs/design/README.md` | `docs/design/README.md` | Güncellenmiş bağlayıcı tasarım dokümanı (renkler, tipografi, bileşenler, `100dvh` ve DEHB hareket kuralları, 10 rota eşlemesi) |
| `design-handoff/public/maskot/kaplumbaga-mutlu.svg` | `public/maskot/kaplumbaga-mutlu.svg` | Adım maskotu — mutlu ifade (mercan kâşif bandanası + altın yıldız rozet) |
| `design-handoff/public/maskot/kaplumbaga-sevincli.svg` | `public/maskot/kaplumbaga-sevincli.svg` | Adım maskotu — sevinçli ifade (`^^` gözler + ışıltılar + bandana + yıldız) |
| `design-handoff/public/maskot/kaplumbaga-dusunen.svg` | `public/maskot/kaplumbaga-dusunen.svg` | Adım maskotu — düşünen ifade (kalkık kaş + düşünce balonu + bandana + yıldız) |
| `design-handoff/public/maskot/kaplumbaga-sefkatli.svg` | `public/maskot/kaplumbaga-sefkatli.svg` | Adım maskotu — şefkatli ifade (sıcak gülümseme + kalp rozeti + bandana + yıldız) |
| `design-handoff/public/sayac/dondurma.svg` | `public/sayac/dondurma.svg` | Stressiz eriyen dondurma sayacı (pastel çilek/şeftali topu + külah + yumuşak damla) |

---

## 2. Canlı İnteraktif React Referans Haritası

Tüm görsel davranışları ve kaydırmasız (`100dvh`) ekran yerleşimlerini çalışan React kodu olarak incelemek için `../frontend/src/` dizinine bakabilirsiniz:

### Bileşen Referansları (`../frontend/src/components/`)
- **`FitViewport.tsx`** — `ResizeObserver` ile içeriği taşmadan `100dvh` içine sığdıran ölçekleme sarmalayıcısı.
- **`StoryBackdrop.tsx`** — Standart modda canlı hikâye arka planı (`--backdrop-opacity: 1`), Odak modunda sakinleştirilmiş arka plan (`--backdrop-opacity: 0.24`).
- **`TurtleMascot.tsx`** — 4 duygu durumlu (`happy`, `excited`, `thinking`, `encouraging`) Adım kaplumbağa maskotu ve meyve ikonları.
- **`MeltingIceCream.tsx`** — Rakamsız, stressiz eriyen dondurma mola sayacı.
- **`SteppingStones.tsx`** — Ders içi ilerlemeyi gösteren adım taşları bileşeni.
- **`TactileButton.tsx`** — Üst parlaklık (`--btn-gloss`) ve 3B dokunsal basma hissi veren birincil/ikincil buton.
- **`TopBar.tsx`** — Mod geçişi (Standart / Odak), mola sayacı ve geri dönüş çubuğu.

### 10 Ekran Referansı (`../frontend/src/screens/`)
1. `LandingScreen.tsx` → `/` (Ana sayfa / karşılama)
2. `PricingScreen.tsx` → `/fiyatlar` (Fiyatlandırma)
3. `ParentSetupScreen.tsx` → `/veli` (Veli kurulum & tercihler)
4. `ParentSummaryScreen.tsx` → `/ozet` (Veli özet raporu)
5. `ChildHomeScreen.tsx` → `/cocuk` (Çocuk ana ekranı)
6. `MathScreen.tsx` → `/cocuk/matematik` (Matematik — adım adım çözüm + Defterimi Göster + Cevap Kalkanı)
7. `TurkishScreen.tsx` → `/cocuk/turkce` (Türkçe — Okuma Cetveli + `Andika` okuma fontu)
8. `ScienceScreen.tsx` → `/cocuk/fen` (Fen Bilimleri — keşif & deney adımları)
9. `SocialScreen.tsx` → `/cocuk/sosyal` (Sosyal Bilgiler — hikâye & harita/durum kartları)
10. `BreakCompleteScreen.tsx` → `/cocuk/bitti` (Ders tamamlandı / mola kutlaması)

---

## 3. 324 Vitest Testini Koruma Kontrol Listesi

Bu paket mevcut test paketini (`vitest`) kırmamak için aşağıdaki sözleşmelere birebir uyar:

- [x] **CSS Değişken Adları Korundu:** `--bg-zemin`, `--bg-kart`, `--cizgi`, `--metin-ana`, `--metin-ikincil`, `--metin-ters`, `--yesil`, `--yesil-koyu`, `--yesil-acik`, `--sari`, `--sari-acik`, `--mavi`, `--mavi-acik`, `--mercan`, `--mercan-acik`, `--lila`, `--lila-acik` adları aynen korunmuştur.
- [x] **Odak Modu Seçicisi Korundu:** Odak / DEHB modu hâlâ `html[data-mod="odak"]` üzerinden tetiklenir; mevcut tema/mod toggle mantığı değişmez.
- [x] **`data-testid` Öznitelikleri Dokunulmaz:** Bileşen entegrasyonu sırasında mevcut hiçbir `data-testid`, `aria-label` veya `role` özniteliği kaldırılmamalı veya yeniden adlandırılmamalıdır.
- [x] **Hareket Azaltma (`prefers-reduced-motion`):** `globals.css` içinde `@media (prefers-reduced-motion: reduce)` bloğu tüm geçiş ve animasyonları sıfırlar; erişilebilirlik testleriyle tam uyumludur.
- [x] **Bağımsız SVG Varlıkları:** `public/maskot/*.svg` ve `public/sayac/dondurma.svg` dosyaları saf XML SVG'dir (`useId()` veya JSX içermez), `<img>` veya Next.js `<Image>` ile sıfır yan etkiyle kullanılabilir.

### Hızlı Doğrulama Komutu
Dosyaları kopyaladıktan sonra `adimadim` kök dizininde:

```bash
npm run test
```

Tüm 324 testin yeşil kaldığını doğrulayın.
