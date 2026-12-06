import { describe, expect, it, vi } from "vitest";
import { SISTEM_TALIMATI } from "@/lib/ai/istem";
import type { ModelCagirici } from "@/lib/ai/gemini";
import { odevDegilIsaretiMi, parseOdev } from "@/lib/ai/parse";
import {
  odevJsonSemasi,
  odevSemasi,
  parseYanitiSemasi,
} from "@/lib/schema";
import fenFixture from "../fixtures/fen-canlilar.json";
import matematikFixture from "../fixtures/matematik-bolme.json";
import sosyalFixture from "../fixtures/sosyal-trafik.json";
import turkceFixture from "../fixtures/turkce-okuma.json";

const ORNEK_GORSEL = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x12, 0x34]);

function acikUcluSoru(id: string, no: number, govde: string) {
  return {
    id,
    no,
    tur: "acik_uclu",
    govde,
    kontrol: "kendin_isaretle",
    cevap_turu: "metin",
    mikro_adimlar: [
      {
        yonerge: "Soruyu dikkatlice oku ve defterine kısa bir yanıt yaz.",
        sokratik_ipuclari: ["Soruda bizden tam olarak ne istendiğine odaklan."],
      },
    ],
  };
}

function bolmeSorusu(id: string, no: number, bolunen: number, bolen: number) {
  return {
    id,
    no,
    tur: "islem",
    govde: `${bolunen} ÷ ${bolen} = ?`,
    kontrol: "otomatik",
    cevap_turu: "sayi",
    dogru_cevap: String(bolunen / bolen),
    mikro_adimlar: [
      {
        yonerge: `Defterine ${bolunen} ÷ ${bolen} yaz ve ritmik sayarak bul.`,
        sokratik_ipuclari: [
          `${bolunen} sayısına ulaşana kadar kaçar kaçar saymalısın?`,
        ],
      },
    ],
  };
}

describe("T84 — Ödev olmayan fotoğraf sahte ödeve dönüşmez", () => {
  it("istem.ts kural 3 yeni sıkılaştırma cümlesini içerir", () => {
    expect(SISTEM_TALIMATI).toContain(
      "Fotoğraf bir ödev veya çalışma kâğıdı değilse `sorular: []` döndür. Bu durumda asla soru kartı uydurma; 'ödev bulunamadı', 'çalışma kâğıdı değildir' gibi açıklamaları soru ya da başlık olarak yazma."
    );
  });

  it("canlıdaki birebir hata çıktısı (Ödev Bulunamadı + çalışma kâğıdı değildir) → odev_degil", async () => {
    const sahteOdev = {
      surum: 1,
      ders: "sosyal",
      sinif: 3,
      baslik: "Ödev Bulunamadı",
      sorular: [
        acikUcluSoru("s-1", 1, "Görsel bir ödev veya çalışma kâğıdı değildir."),
      ],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(sahteOdev)
    );

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(parseYanitiSemasi.safeParse(yanit).success).toBe(true);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("odev_degil");
    }
  });

  it.each([
    "Bu fotoğrafta ödev bulunamadı.",
    "Fotoğraf bir çalışma kâğıdı içermiyor.",
    "Soru bulunamadı.",
  ])("varyant '%s' tek soru olarak döndüğünde → odev_degil", async (govde) => {
    const sahteOdev = {
      surum: 1,
      ders: "matematik",
      sinif: 2,
      baslik: "Sayfa Özeti",
      sorular: [acikUcluSoru("s-1", 1, govde)],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(sahteOdev)
    );

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(parseYanitiSemasi.safeParse(yanit).success).toBe(true);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("odev_degil");
    }
  });

  it("negatif: Başlık 'Ödev: Bölme' ve soru '36 ÷ 4 = ?' geçer (durum: tamam)", async () => {
    const odev = {
      surum: 1,
      ders: "matematik",
      sinif: 3,
      baslik: "Ödev: Bölme",
      sorular: [bolmeSorusu("s-1", 1, 36, 4)],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(odev));
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
  });

  it("negatif: Fen sorusu 'Görseldeki canlılardan hangisi bitki değildir?' geçer (durum: tamam)", async () => {
    const odev = {
      surum: 1,
      ders: "fen",
      sinif: 3,
      baslik: "Canlıları Tanıyalım",
      sorular: [
        {
          id: "s-1",
          no: 1,
          tur: "coktan_secmeli",
          govde: "Görseldeki canlılardan hangisi bitki değildir?",
          secenekler: [
            { harf: "A", metin: "Papatya" },
            { harf: "B", metin: "Kelebek" },
            { harf: "C", metin: "Çam ağacı" },
          ],
          kontrol: "otomatik",
          cevap_turu: "secenek",
          dogru_cevap: "B",
          mikro_adimlar: [
            {
              yonerge: "Seçeneklerdeki canlıları tek tek düşün.",
              sokratik_ipuclari: ["Hangisi uçarak yer değiştirebilir?"],
            },
          ],
        },
      ],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(odev));
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "fen" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
  });

  it("negatif: Sosyal sorusu 'Ödevini bitiren Ali sonra ne yaptı?' geçer (durum: tamam)", async () => {
    const odev = {
      surum: 1,
      ders: "sosyal",
      sinif: 2,
      baslik: "Günlük Planımız",
      sorular: [acikUcluSoru("s-1", 1, "Ödevini bitiren Ali sonra ne yaptı?")],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(odev));
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "sosyal" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
  });

  it("negatif: Türkçe sorusu 'Metinde hangisi yoktur?' geçer (durum: tamam)", async () => {
    const odev = {
      surum: 1,
      ders: "turkce",
      sinif: 3,
      baslik: "Okuma Soruları",
      sorular: [
        {
          id: "s-1",
          no: 1,
          tur: "coktan_secmeli",
          govde: "Metinde hangisi yoktur?",
          secenekler: [
            { harf: "A", metin: "Kırmızı top" },
            { harf: "B", metin: "Mavi uçurtma" },
            { harf: "C", metin: "Sarı bisiklet" },
          ],
          kontrol: "otomatik",
          cevap_turu: "secenek",
          dogru_cevap: "C",
          mikro_adimlar: [
            {
              yonerge: "Şıkları metindeki eşyalarla karşılaştır.",
              sokratik_ipuclari: ["Hangi eşya parçada hiç geçmedi?"],
            },
          ],
        },
      ],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(odev));
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "turkce" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
  });

  it("negatif: Başlık 'Ödev Bulunamadı' olsa da içinde 3 gerçek matematik sorusu varsa geçer", async () => {
    const odev = {
      surum: 1,
      ders: "matematik",
      sinif: 3,
      baslik: "Ödev Bulunamadı",
      sorular: [
        bolmeSorusu("s-1", 1, 12, 3),
        bolmeSorusu("s-2", 2, 20, 4),
        bolmeSorusu("s-3", 3, 30, 5),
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
      expect(yanit.odev.sorular).toHaveLength(3);
    }
  });

  it("negatif: 3 sorudan yalnız biri 'ödev değil' kalıbında, diğer ikisi gerçekse ödev engellenmez", async () => {
    const odev = {
      surum: 1,
      ders: "matematik",
      sinif: 3,
      baslik: "Bölme Çalışması",
      sorular: [
        bolmeSorusu("s-1", 1, 18, 3),
        acikUcluSoru("s-2", 2, "Bu bölümde soru bulunamadı."),
        bolmeSorusu("s-3", 3, 24, 6),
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
      expect(yanit.odev.sorular).toHaveLength(3);
    }
  });

  it("negatif: fixtures altındaki 4 demo ödevin hepsi odevDegilIsaretiMi için false döner", () => {
    expect(odevDegilIsaretiMi(matematikFixture)).toBe(false);
    expect(odevDegilIsaretiMi(turkceFixture)).toBe(false);
    expect(odevDegilIsaretiMi(fenFixture)).toBe(false);
    expect(odevDegilIsaretiMi(sosyalFixture)).toBe(false);
  });
});

describe("T85 — Model fotoğrafın ödev olup olmadığını açıkça bildirir (odev_mi)", () => {
  it("istem.ts kural 3 odev_mi karar kuralını içerir", () => {
    expect(SISTEM_TALIMATI).toContain(
      "Önce fotoğrafın basılı ya da elle yazılmış bir ödev, çalışma kâğıdı, test veya ders kitabı sayfası olup olmadığına karar ver ve `odev_mi` alanına yaz. Fotoğraf insan, sınıf, manzara, çizim/illüstrasyon, nesne ya da ekran görüntüsü gibi bir şeyse `odev_mi: false` ve `sorular: []` döndür; resme bakarak soru uydurma."
    );
  });

  it("cevap şeması odev_mi alanını ilk sırada ve required listesinde içerir; odevSemasi/odevJsonSemasi değişmez", async () => {
    let yakalananSema: Record<string, unknown> | undefined;
    const modelCagir = vi.fn<ModelCagirici>(async (girdi) => {
      yakalananSema = girdi.cevapSemasi;
      return JSON.stringify({
        odev_mi: true,
        surum: 1,
        ders: "matematik",
        sinif: 3,
        baslik: "Bölme İşlemleri",
        sorular: [bolmeSorusu("s-1", 1, 24, 4)],
      });
    });

    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(yanit.durum).toBe("tamam");
    expect(yakalananSema).toBeDefined();

    const properties = yakalananSema?.properties as Record<string, unknown>;
    const required = yakalananSema?.required as string[];
    expect(Object.keys(properties)[0]).toBe("odev_mi");
    expect(properties.odev_mi).toEqual({
      type: "boolean",
      description:
        "Fotoğraf basılı ya da elle yazılmış bir ödev, çalışma kâğıdı, test veya ders kitabı sayfası mı?",
    });
    expect(required).toContain("odev_mi");

    // Negatif: uygulama şeması değişmedi
    const uygulamaJsonSemasi = odevJsonSemasi();
    const uygulamaProperties = uygulamaJsonSemasi.properties as Record<
      string,
      unknown
    >;
    const uygulamaRequired = uygulamaJsonSemasi.required as string[];
    expect("odev_mi" in uygulamaProperties).toBe(false);
    expect(uygulamaRequired).not.toContain("odev_mi");
    expect("odev_mi" in odevSemasi.shape).toBe(false);
  });

  it("odev_mi: false + 1 uydurma soru (Yemekhane) → odev_degil", async () => {
    const modelCiktisi = {
      odev_mi: false,
      surum: 1,
      ders: "sosyal",
      sinif: 2,
      baslik: "Yemekhane",
      sorular: [
        acikUcluSoru(
          "s-1",
          1,
          "Görseldeki masada oturan öğrenciler ne yapıyor?"
        ),
      ],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(modelCiktisi)
    );
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(parseYanitiSemasi.safeParse(yanit).success).toBe(true);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("odev_degil");
    }
  });

  it("odev_mi: false + sorular: [] → odev_degil", async () => {
    const modelCiktisi = {
      odev_mi: false,
      surum: 1,
      ders: "sosyal",
      sinif: 2,
      baslik: "OKUNAMADI",
      sorular: [],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(modelCiktisi)
    );
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(parseYanitiSemasi.safeParse(yanit).success).toBe(true);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("odev_degil");
    }
  });

  it.each(["OKUNAMADI", "  okunamadı  ", "Okunamadi"])(
    "baslik: '%s' + 1 soru → okunamadi",
    async (baslik) => {
      const modelCiktisi = {
        odev_mi: true,
        surum: 1,
        ders: "sosyal",
        sinif: 2,
        baslik,
        sorular: [
          acikUcluSoru(
            "s-1",
            1,
            "Görseldeki masada oturan öğrenciler ne yapıyor?"
          ),
        ],
      };

      const modelCagir = vi.fn<ModelCagirici>(async () =>
        JSON.stringify(modelCiktisi)
      );
      const yanit = await parseOdev(
        { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg" },
        { modelCagir }
      );

      expect(modelCagir).toHaveBeenCalledTimes(1);
      expect(parseYanitiSemasi.safeParse(yanit).success).toBe(true);
      expect(yanit.durum).toBe("hata");
      if (yanit.durum === "hata") {
        expect(yanit.kod).toBe("okunamadi");
      }
    }
  );

  it("negatif: odev_mi: true + gerçek matematik ödevi → tamam ve dönen ödevde odev_mi yok", async () => {
    const modelCiktisi = {
      odev_mi: true,
      surum: 1,
      ders: "matematik",
      sinif: 3,
      baslik: "Bölme Alıştırmaları",
      sorular: [bolmeSorusu("s-1", 1, 36, 4), bolmeSorusu("s-2", 2, 45, 5)],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(modelCiktisi)
    );
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect("odev_mi" in yanit.odev).toBe(false);
      expect(yanit.odev.sorular).toHaveLength(2);
    }
  });

  it("negatif: odev_mi hiç olmayan eski biçim çıktı → tamam (regresyon)", async () => {
    const eskiBicimOdev = {
      surum: 1,
      ders: "matematik",
      sinif: 3,
      baslik: "Bölme Çalışması",
      sorular: [bolmeSorusu("s-1", 1, 28, 4)],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(eskiBicimOdev)
    );
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect("odev_mi" in yanit.odev).toBe(false);
    }
  });

  it("negatif: başlık 'Okunamadı Sözcükler' gibi tam eşleşmeyen başlık engellenmez", async () => {
    const odev = {
      odev_mi: true,
      surum: 1,
      ders: "turkce",
      sinif: 3,
      baslik: "Okunamadı Sözcükler",
      sorular: [
        acikUcluSoru("s-1", 1, "Metindeki anlamını bilmediğin sözcükleri yaz."),
      ],
    };

    const modelCagir = vi.fn<ModelCagirici>(async () => JSON.stringify(odev));
    const yanit = await parseOdev(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", ders: "turkce" },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect(yanit.odev.baslik).toBe("Okunamadı Sözcükler");
    }
  });
});
