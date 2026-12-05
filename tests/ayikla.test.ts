import { describe, expect, it, vi } from "vitest";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula } from "@/lib/schema";
import type { ModelCagirici } from "@/lib/ai/gemini";
import {
  SABIT_MIKRO_ADIM,
  parseOdev,
  sizanIpuclariniAyikla,
  soruKurtar,
} from "@/lib/ai/parse";

const ORNEK_GORSEL = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x12, 0x34]);

function ornekOdev(ozel?: Record<string, unknown>) {
  return {
    surum: 1,
    ders: "matematik",
    sinif: 3,
    baslik: "Bölme Çalışması",
    sorular: [
      {
        id: "s-1",
        no: 1,
        tur: "islem",
        govde: "36 ÷ 4 = ?",
        kontrol: "otomatik",
        cevap_turu: "sayi",
        dogru_cevap: "9",
        mikro_adimlar: [
          {
            yonerge: "Defterine 36 ÷ 4 yazıp dörder ritmik say.",
            dogru_ara_deger: "20",
            sokratik_ipuclari: [
              "Dörder sayarken ilk beş adımda kaça ulaşırsın?",
              "Beş adım sonunda bulduğun sayı 36'dan ne kadar küçük?",
              "Beş kere dört 20 eder; 36'ya ulaşana kadar dörder saymaya devam et.",
            ],
          },
        ],
      },
    ],
    ...ozel,
  };
}

describe("sizanIpuclariniAyikla — saf ayıklama işlevi", () => {
  it("girdi nesnesini mutasyona uğratmaz ve temiz ödevde 0 ayıklama döndürür", () => {
    const ham = ornekOdev();
    const kopya = JSON.stringify(ham);

    const sonuc = sizanIpuclariniAyikla(ham);
    expect(sonuc.ayiklananIpucu).toBe(0);
    expect(sonuc.ayiklananAdim).toBe(0);
    expect(JSON.stringify(ham)).toBe(kopya);
    expect(odevDogrula(sonuc.odev).ok).toBe(true);
  });

  it("ipucu sorunun cevabını içeriyorsa yalnız o ipucunu siler, sıra korunur ve soru kalır", () => {
    const ham = ornekOdev();
    ham.sorular[0].mikro_adimlar[0].sokratik_ipuclari = [
      "İlk temiz ipucu: dörder saymaya başla.",
      "Sonuç 9 çıktığına göre cevabı buldun!",
      "Üçüncü temiz ipucu: kaç adım saydığını kontrol et.",
    ];

    const sonuc = sizanIpuclariniAyikla(ham);
    expect(sonuc.ayiklananIpucu).toBe(1);
    expect(sonuc.ayiklananAdim).toBe(0);

    const dogrulama = odevDogrula(sonuc.odev);
    expect(dogrulama.ok).toBe(true);
    if (!dogrulama.ok) return;

    expect(dogrulama.odev.sorular).toHaveLength(1);
    expect(dogrulama.odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari).toEqual([
      "İlk temiz ipucu: dörder saymaya başla.",
      "Üçüncü temiz ipucu: kaç adım saydığını kontrol et.",
    ]);
  });

  it("ara değer: 3 ipuçlu adımda son ipucu ara değeri içerebilir; 1. ipucu içerirse ayıklanır", () => {
    const ham = ornekOdev();
    ham.sorular[0].mikro_adimlar[0].sokratik_ipuclari = [
      "Beş kere dört 20 eder.",
      "Kalanını dörder sayarak bulabilir misin?",
      "İlk beş adım 20 ettiğine göre devamında kaç adım daha gerekir?",
    ];

    const sonuc = sizanIpuclariniAyikla(ham);
    expect(sonuc.ayiklananIpucu).toBe(1);
    expect(sonuc.ayiklananAdim).toBe(0);

    const dogrulama = odevDogrula(sonuc.odev);
    expect(dogrulama.ok).toBe(true);
    if (!dogrulama.ok) return;

    // 1. ipucu silindi, kalan 2 ipucundan sonuncusu ara değeri içerebilir
    expect(dogrulama.odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari).toEqual([
      "Kalanını dörder sayarak bulabilir misin?",
      "İlk beş adım 20 ettiğine göre devamında kaç adım daha gerekir?",
    ]);
  });

  it("ara değer: tek ipuçlu adımda ara değer geçerse ayıklanır ve 0 ipucu kalır", () => {
    const ham = ornekOdev();
    ham.sorular[0].mikro_adimlar[0].sokratik_ipuclari = [
      "Beş kere dört 20 eder.",
    ];

    const sonuc = sizanIpuclariniAyikla(ham);
    expect(sonuc.ayiklananIpucu).toBe(1);
    expect(sonuc.ayiklananAdim).toBe(0);

    const dogrulama = odevDogrula(sonuc.odev);
    expect(dogrulama.ok).toBe(true);
    if (!dogrulama.ok) return;

    expect(dogrulama.odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari).toEqual(
      []
    );
  });

  it("2 ipuçlu adımda 1. ipucu cevabı sızdırıp 2. ipucu ara değeri içeriyorsa ikisi de ayıklanır", () => {
    const ham = ornekOdev();
    ham.sorular[0].mikro_adimlar[0].sokratik_ipuclari = [
      "Cevap dokuz olur.",
      "İlk beş adım 20 eder.",
    ];

    const sonuc = sizanIpuclariniAyikla(ham);
    expect(sonuc.ayiklananIpucu).toBe(2);

    const dogrulama = odevDogrula(sonuc.odev);
    expect(dogrulama.ok).toBe(true);
    if (!dogrulama.ok) return;

    expect(dogrulama.odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari).toEqual(
      []
    );
  });

  it("yönerge cevabı veya ara değeri içeriyorsa o adım silinir; tek adımsa sabit adım konur ve sabit yönerge cevabı içermez", () => {
    const tekAdimli = ornekOdev();
    tekAdimli.sorular[0].mikro_adimlar[0].yonerge =
      "Defterine 36 ÷ 4 = 9 yaz ve kontrol et.";

    const tekSonuc = sizanIpuclariniAyikla(tekAdimli);
    expect(tekSonuc.ayiklananAdim).toBe(1);

    const tekDogrulama = odevDogrula(tekSonuc.odev);
    expect(tekDogrulama.ok).toBe(true);
    if (!tekDogrulama.ok) return;

    const adimlar = tekDogrulama.odev.sorular[0].mikro_adimlar;
    expect(adimlar).toHaveLength(1);
    expect(adimlar[0]).toEqual({
      yonerge: SABIT_MIKRO_ADIM.yonerge,
      sokratik_ipuclari: [],
    });
    expect(cevabiIceriyorMu(adimlar[0].yonerge, "9")).toBe(false);

    // İki adımlı soruda yalnız sızan adım silinir, temiz adım korunur
    const ikiAdimli = ornekOdev();
    ikiAdimli.sorular[0].mikro_adimlar.push({
      yonerge: "Bulduğun sonucu defterinde çarpma yaparak doğrula.",
      dogru_ara_deger: "20",
      sokratik_ipuclari: ["Hangi iki sayıyı çarparak kontrol edebilirsin?"],
    });
    ikiAdimli.sorular[0].mikro_adimlar[0].yonerge =
      "İlk beş adımda 20 sayısına ulaş.";

    const ikiSonuc = sizanIpuclariniAyikla(ikiAdimli);
    expect(ikiSonuc.ayiklananAdim).toBe(1);

    const ikiDogrulama = odevDogrula(ikiSonuc.odev);
    expect(ikiDogrulama.ok).toBe(true);
    if (!ikiDogrulama.ok) return;

    expect(ikiDogrulama.odev.sorular[0].mikro_adimlar).toHaveLength(1);
    expect(ikiDogrulama.odev.sorular[0].mikro_adimlar[0].yonerge).toBe(
      "Bulduğun sonucu defterinde çarpma yaparak doğrula."
    );
  });

  it("kontrol 'otomatik' ama dogru_cevap yok veya boşsa 'kendin_isaretle' yapılır ve soru kalır", () => {
    for (const bosDeger of [undefined, "", "   "]) {
      const ham = ornekOdev();
      if (bosDeger === undefined) {
        delete (ham.sorular[0] as { dogru_cevap?: string }).dogru_cevap;
      } else {
        ham.sorular[0].dogru_cevap = bosDeger;
      }

      const sonuc = sizanIpuclariniAyikla(ham);
      const dogrulama = odevDogrula(sonuc.odev);
      expect(dogrulama.ok).toBe(true);
      if (!dogrulama.ok) continue;

      expect(dogrulama.odev.sorular).toHaveLength(1);
      expect(dogrulama.odev.sorular[0].kontrol).toBe("kendin_isaretle");
      expect(dogrulama.odev.sorular[0].dogru_cevap).toBeUndefined();
    }
  });
});

describe("parseOdev — ayıklama entegrasyonu", () => {
  it("sızan ipucu, sızan yönerge ve eksik dogru_cevap bulunan soruları atmadan tek çağrıda tamam döner", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const odev = {
      surum: 1,
      ders: "matematik",
      sinif: 3,
      baslik: "Karma Çalışma",
      sorular: [
        {
          id: "s-1",
          no: 1,
          tur: "islem",
          govde: "20 ÷ 5 = ?",
          kontrol: "otomatik",
          cevap_turu: "sayi",
          dogru_cevap: "4",
          mikro_adimlar: [
            {
              yonerge: "20 sayısını beşer say.",
              sokratik_ipuclari: [
                "Cevap 4 olur.",
                "Kaçar kaçar saymamız gerekiyor?",
                "Üç beşlik 15 eder; bir beşlik daha eklersen nereye varırsın?",
              ],
            },
          ],
        },
        {
          id: "s-2",
          no: 2,
          tur: "islem",
          govde: "18 ÷ 3 = ?",
          kontrol: "otomatik",
          cevap_turu: "sayi",
          dogru_cevap: "6",
          mikro_adimlar: [
            {
              yonerge: "Sonuç 6 çıktığını gör ve deftere yaz.",
              sokratik_ipuclari: ["Üçer sayarak kontrol et."],
            },
          ],
        },
        {
          id: "s-3",
          no: 3,
          tur: "islem",
          govde: "15 ÷ 3 = ?",
          kontrol: "otomatik",
          cevap_turu: "sayi",
          mikro_adimlar: [
            {
              yonerge: "Defterine 15 ÷ 3 yaz ve üçer ritmik say.",
              sokratik_ipuclari: [],
            },
          ],
        },
      ],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(odev));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect(yanit.atlanan_soru_sayisi).toBe(0);
      expect(yanit.odev.sorular).toHaveLength(3);
      expect(yanit.odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari).toHaveLength(
        2
      );
      expect(yanit.odev.sorular[1].mikro_adimlar[0]).toEqual({
        yonerge: SABIT_MIKRO_ADIM.yonerge,
        sokratik_ipuclari: [],
      });
      expect(yanit.odev.sorular[2].kontrol).toBe("kendin_isaretle");

      // Ayıklama sonrası hiçbir çocuk metninde cevap yok
      for (const soru of yanit.odev.sorular) {
        if (!soru.dogru_cevap) continue;
        for (const adim of soru.mikro_adimlar) {
          expect(cevabiIceriyorMu(adim.yonerge, soru.dogru_cevap)).toBe(false);
          for (const ipucu of adim.sokratik_ipuclari) {
            expect(cevabiIceriyorMu(ipucu, soru.dogru_cevap)).toBe(false);
          }
        }
      }
    }

    const warnLog = warnSpy.mock.calls.flat().join(" ");
    expect(warnLog).toContain("ayiklanan_ipucu=1 ayiklanan_adim=1");
    expect(warnLog).not.toContain("Cevap 4");
    expect(warnLog).not.toContain("Sonuç 6");
    warnSpy.mockRestore();
  });
});

describe("T44 — seçeneği eksik veya uyumsuz soru atılmaz, kendin_isaretle olur", () => {
  const ORNEK_TABLO = {
    baslik_satiri: true,
    satirlar: [
      ["Sembol", "İşlem"],
      ["▲", "90 ÷ 5"],
      ["■", "74 ÷ 3"],
      ["●", "87 ÷ 3"],
    ],
  };

  function tabloluSecenekSorusu(ozel?: Record<string, unknown>) {
    return {
      surum: 1,
      ders: "matematik",
      sinif: 3,
      baslik: "Kalanlı Bölme",
      sorular: [
        {
          id: "s-tablo-1",
          no: 1,
          tur: "coktan_secmeli",
          govde: "Yukarıdaki tabloda hangi işlem kalanlıdır?",
          tablo: ORNEK_TABLO,
          kontrol: "otomatik",
          cevap_turu: "secenek",
          dogru_cevap: "B",
          mikro_adimlar: [
            {
              yonerge: "Tablodaki üç bölmeyi defterinde tek tek yap.",
              sokratik_ipuclari: [
                "Her bölmenin sonunda kalan sıfır mı değil mi kontrol et.",
              ],
            },
          ],
          ...ozel,
        },
      ],
    };
  }

  it("cevap_turu: secenek, secenekler yok, tablo var → soru korunur, kendin_isaretle, atlanan_soru_sayisi=0", async () => {
    const ham = tabloluSecenekSorusu();
    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(ham));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum !== "tamam") return;

    expect(yanit.atlanan_soru_sayisi).toBe(0);
    expect(yanit.odev.sorular).toHaveLength(1);
    const soru = yanit.odev.sorular[0];
    expect(soru.kontrol).toBe("kendin_isaretle");
    expect(soru.cevap_turu).toBe("metin");
    expect(soru.dogru_cevap).toBeUndefined();
    expect(soru.secenekler).toBeUndefined();
    expect(soru.tablo).toEqual(ORNEK_TABLO);
    expect(soru.mikro_adimlar).toHaveLength(1);
  });

  it("secenekler tek öğe ise aynı dönüşüm uygulanır ve atlanan_soru_sayisi=0 olur", async () => {
    const ham = tabloluSecenekSorusu({
      secenekler: [{ harf: "A", metin: "▲ (90 ÷ 5)" }],
      dogru_cevap: "A",
    });
    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(ham));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum !== "tamam") return;

    expect(yanit.atlanan_soru_sayisi).toBe(0);
    const soru = yanit.odev.sorular[0];
    expect(soru.kontrol).toBe("kendin_isaretle");
    expect(soru.cevap_turu).toBe("metin");
    expect(soru.dogru_cevap).toBeUndefined();
    expect(soru.secenekler).toBeUndefined();
    expect(soru.tablo).toEqual(ORNEK_TABLO);
  });

  it("dogru_cevap 'D' ama seçenekler A–C ise kendin_isaretle olur, seçenekler kalır ve atlanan_soru_sayisi=0", async () => {
    const secenekler = [
      { harf: "A", metin: "▲ (90 ÷ 5)" },
      { harf: "B", metin: "■ (74 ÷ 3)" },
      { harf: "C", metin: "● (87 ÷ 3)" },
    ];
    const ham = tabloluSecenekSorusu({
      secenekler,
      dogru_cevap: "D",
    });
    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(ham));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum !== "tamam") return;

    expect(yanit.atlanan_soru_sayisi).toBe(0);
    const soru = yanit.odev.sorular[0];
    expect(soru.kontrol).toBe("kendin_isaretle");
    expect(soru.dogru_cevap).toBeUndefined();
    expect(soru.secenekler).toEqual(secenekler);
    expect(soru.tablo).toEqual(ORNEK_TABLO);
  });

  it("negatif: geçerli seçenekli soru değişmeden kalır", async () => {
    const secenekler = [
      { harf: "A", metin: "▲ (90 ÷ 5)" },
      { harf: "B", metin: "■ (74 ÷ 3)" },
      { harf: "C", metin: "● (87 ÷ 3)" },
    ];
    const ham = tabloluSecenekSorusu({
      secenekler,
      dogru_cevap: "B",
    });
    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(ham));

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum !== "tamam") return;

    expect(yanit.atlanan_soru_sayisi).toBe(0);
    const soru = yanit.odev.sorular[0];
    expect(soru.tur).toBe("coktan_secmeli");
    expect(soru.kontrol).toBe("otomatik");
    expect(soru.cevap_turu).toBe("secenek");
    expect(soru.dogru_cevap).toBe("B");
    expect(soru.secenekler).toEqual(secenekler);
  });

  it("dönüşüm sonrası hiçbir çocuk metninde sızan cevap kalmaz", () => {
    const ham = tabloluSecenekSorusu({
      dogru_cevap: "B",
      mikro_adimlar: [
        {
          yonerge: "Tablodaki işlemleri defterinde yap.",
          sokratik_ipuclari: [
            "Doğru şık B olduğuna göre onu işaretle.",
            "Hangi bölmede kalan sıfırdan farklı çıkıyor?",
          ],
        },
      ],
    });

    const sonuc = sizanIpuclariniAyikla(ham);
    expect(sonuc.ayiklananIpucu).toBe(1);

    const dogrulama = odevDogrula(sonuc.odev);
    expect(dogrulama.ok).toBe(true);
    if (!dogrulama.ok) return;

    const soru = dogrulama.odev.sorular[0];
    expect(soru.kontrol).toBe("kendin_isaretle");
    for (const adim of soru.mikro_adimlar) {
      expect(cevabiIceriyorMu(adim.yonerge, "B")).toBe(false);
      for (const ipucu of adim.sokratik_ipuclari) {
        expect(cevabiIceriyorMu(ipucu, "B")).toBe(false);
      }
    }
  });

  it("son çare kurtarma: soruKurtar atmadan önce yapısal dönüşümü uygular ve soruyu atmadan kurtarır", () => {
    const ham = tabloluSecenekSorusu();
    const dogrulama = odevDogrula(ham);
    expect(dogrulama.ok).toBe(false);
    if (dogrulama.ok) return;

    const kurtarilan = soruKurtar(ham, dogrulama.hatalar);
    expect(kurtarilan).not.toBeNull();
    if (!kurtarilan) return;

    expect(kurtarilan.atlanan).toBe(0);
    expect(kurtarilan.toplam).toBe(1);
    expect(kurtarilan.odev.sorular[0].kontrol).toBe("kendin_isaretle");
    expect(kurtarilan.odev.sorular[0].tablo).toEqual(ORNEK_TABLO);
  });
});
