import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFTER_ZAMAN_ASIMI_MS,
  defterKontrol,
  defterSonucuHttpDurumu,
  defterYanitiSemasi,
  type DefterSoru,
} from "@/lib/ai/defter";
import { CagriSiniriAsildiHatasi, type ModelCagirici } from "@/lib/ai/gemini";

const ORNEK_GORSEL = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

const ORNEK_SORU: DefterSoru = {
  govde: "48 + 37 işleminin sonucu kaçtır?",
  dogru_cevap: "85",
  ara_degerler: ["15", "70"],
};

const GECERLI_YANIT = {
  durum: "hata_bulundu" as const,
  adim_aciklamasi: "Onlar basamağını toplarken eldeyi eklemeyi atlamışsın.",
  sokratik_soru:
    "Birler basamağından gelen eldeyi onlar basamağına eklersek ne olur?",
  tesvik: "Harika gidiyorsun, tekrar bakalım!",
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("defterKontrol", () => {
  it("geçerli yanıtı tamam olarak döndürür ve 30 sn zaman aşımı kullanır", async () => {
    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(GECERLI_YANIT)
    );

    const sonuc = await defterKontrol(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", soru: ORNEK_SORU },
      { modelCagir }
    );

    expect(sonuc).toEqual({
      tamam: true,
      yanit: GECERLI_YANIT,
    });
    expect(modelCagir).toHaveBeenCalledTimes(1);
    const ilkGirdi = modelCagir.mock.calls[0][0];
    expect(ilkGirdi.zamanAsimiMs).toBe(DEFTER_ZAMAN_ASIMI_MS);
    expect(ilkGirdi.cevapSemasi).not.toHaveProperty("$schema");
  });

  it("model okunamadi döndürdüğünde olduğu gibi iletir", async () => {
    const okunamadiYanit = {
      durum: "okunamadi" as const,
      adim_aciklamasi: "",
      sokratik_soru: "",
      tesvik: "",
    };
    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(okunamadiYanit)
    );

    const sonuc = await defterKontrol(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/png", soru: ORNEK_SORU },
      { modelCagir }
    );

    expect(sonuc).toEqual({
      tamam: true,
      yanit: okunamadiYanit,
    });
    expect(modelCagir).toHaveBeenCalledTimes(1);
  });

  it("sokratik_soru doğru cevabı içerirse tekrar dener, ikinci de içerirse gecersiz_cikti döndürür (toplam 2 çağrı)", async () => {
    const hataLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const sizintiliYanit = {
      ...GECERLI_YANIT,
      sokratik_soru: "Sonucu 85 bulmak için eldeyi eklemeli misin?",
    };
    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(sizintiliYanit)
    );

    const sonuc = await defterKontrol(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", soru: ORNEK_SORU },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(sonuc.tamam).toBe(false);
    if (!sonuc.tamam) {
      expect(sonuc.kod).toBe("gecersiz_cikti");
    }
    expect(hataLog).toHaveBeenCalled();
    for (const cagri of hataLog.mock.calls) {
      expect(cagri.join(" ")).not.toContain("85");
    }
  });

  it("adim_aciklamasi bir ara değeri içerirse reddedilir", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const araDegerSizintisi = {
      ...GECERLI_YANIT,
      adim_aciklamasi: "Birler basamağını toplarken on beş bulmuşsun.",
    };
    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify(araDegerSizintisi)
    );

    const sonuc = await defterKontrol(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", soru: ORNEK_SORU },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(sonuc.tamam).toBe(false);
    if (!sonuc.tamam) {
      expect(sonuc.kod).toBe("gecersiz_cikti");
    }
  });

  it("ilk denemede sızıntı olup ikinci denemede temiz gelirse tamam döndürür", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const modelCagir = vi
      .fn<ModelCagirici>()
      .mockResolvedValueOnce(
        JSON.stringify({
          ...GECERLI_YANIT,
          tesvik: "Harika, 70 kısmını doğru yapmışsın!",
        })
      )
      .mockResolvedValueOnce(JSON.stringify(GECERLI_YANIT));

    const sonuc = await defterKontrol(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", soru: ORNEK_SORU },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(sonuc).toEqual({
      tamam: true,
      yanit: GECERLI_YANIT,
    });
  });

  it("geçersiz JSON döndüğünde tekrar dener ve başarısız olursa gecersiz_cikti döndürür", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const modelCagir = vi.fn<ModelCagirici>(async () => "bu json değil {");

    const sonuc = await defterKontrol(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/webp", soru: ORNEK_SORU },
      { modelCagir }
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(sonuc.tamam).toBe(false);
    if (!sonuc.tamam) {
      expect(sonuc.kod).toBe("gecersiz_cikti");
    }
  });

  it("soru işareti olmayan sokratik_soru şemadan geçmez", () => {
    const sonuc = defterYanitiSemasi.safeParse({
      ...GECERLI_YANIT,
      sokratik_soru: "Elde sayısını kontrol etmelisin.",
    });
    expect(sonuc.success).toBe(false);
  });

  it("kota, ağ ve çağrı sınırı hatalarını doğru kodlara eşler", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const kotaSonuc = await defterKontrol(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", soru: ORNEK_SORU },
      {
        modelCagir: vi.fn<ModelCagirici>(async () => {
          throw { status: 429, message: "RESOURCE_EXHAUSTED" };
        }),
      }
    );
    expect(kotaSonuc.tamam).toBe(false);
    if (!kotaSonuc.tamam) {
      expect(kotaSonuc.kod).toBe("kota");
      expect(defterSonucuHttpDurumu(kotaSonuc)).toBe(503);
    }

    const agSonuc = await defterKontrol(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", soru: ORNEK_SORU },
      {
        modelCagir: vi.fn<ModelCagirici>(async () => {
          throw new Error("ECONNRESET");
        }),
      }
    );
    expect(agSonuc.tamam).toBe(false);
    if (!agSonuc.tamam) {
      expect(agSonuc.kod).toBe("ag");
      expect(defterSonucuHttpDurumu(agSonuc)).toBe(503);
    }

    const sinirSonuc = await defterKontrol(
      { gorsel: ORNEK_GORSEL, mimeTipi: "image/jpeg", soru: ORNEK_SORU },
      {
        modelCagir: vi.fn<ModelCagirici>(async () => {
          throw new CagriSiniriAsildiHatasi();
        }),
      }
    );
    expect(sinirSonuc.tamam).toBe(false);
    if (!sinirSonuc.tamam) {
      expect(sinirSonuc.kod).toBe("gecersiz_cikti");
      expect(defterSonucuHttpDurumu(sinirSonuc)).toBe(502);
    }
  });
});
