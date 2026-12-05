import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAKS_SES_METIN_UZUNLUGU,
  SES_ZAMAN_ASIMI_MS,
  pcmdenWav,
  sesGirdisiSemasi,
  sesIstemiOlustur,
  sesUret,
  type HamSesCiktisi,
  type SesModelCagriGirdisi,
} from "@/lib/ai/ses";

function asciiOku(veri: Uint8Array, baslangic: number, uzunluk: number): string {
  return String.fromCharCode(...veri.slice(baslangic, baslangic + uzunluk));
}

describe("sesIstemiOlustur", () => {
  it("yalnızca kırpılmış metni döndürür, ön ek veya etiket eklemez", () => {
    expect(sesIstemiOlustur("  Harika gidiyorsun!  ")).toBe("Harika gidiyorsun!");
    expect(sesIstemiOlustur("Bir adım daha, 3 + 4 kaç eder?")).toBe(
      "Bir adım daha, 3 + 4 kaç eder?"
    );
  });

  it("talimat veya köşeli parantez etiketi içermez", () => {
    const istem = sesIstemiOlustur("Harika gidiyorsun!");
    expect(istem).toBe("Harika gidiyorsun!");
    expect(istem).not.toContain("oku");
    expect(istem).not.toContain("sesle");
    expect(istem).not.toContain("Say");
    expect(istem).not.toContain("[");
  });
});

describe("pcmdenWav", () => {
  it("16-bit mono 24000 Hz PCM verisine geçerli RIFF/WAVE başlığı ekler", () => {
    const pcm = new Uint8Array([0x01, 0x02, 0x03, 0x04, 0x05, 0x06]);
    const wav = pcmdenWav(pcm, 24_000);
    const gorunum = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);

    expect(wav.byteLength).toBe(44 + pcm.byteLength);
    expect(asciiOku(wav, 0, 4)).toBe("RIFF");
    expect(gorunum.getUint32(4, true)).toBe(36 + pcm.byteLength);
    expect(asciiOku(wav, 8, 4)).toBe("WAVE");
    expect(asciiOku(wav, 12, 4)).toBe("fmt ");
    expect(gorunum.getUint32(16, true)).toBe(16);
    expect(gorunum.getUint16(20, true)).toBe(1); // PCM
    expect(gorunum.getUint16(22, true)).toBe(1); // mono
    expect(gorunum.getUint32(24, true)).toBe(24_000); // sample rate
    expect(gorunum.getUint32(28, true)).toBe(48_000); // byte rate
    expect(gorunum.getUint16(32, true)).toBe(2); // block align
    expect(gorunum.getUint16(34, true)).toBe(16); // bits per sample
    expect(asciiOku(wav, 36, 4)).toBe("data");
    expect(gorunum.getUint32(40, true)).toBe(pcm.byteLength);
    expect(Array.from(wav.slice(44))).toEqual(Array.from(pcm));
  });

  it("geçersiz örnekleme hızında hata fırlatır", () => {
    expect(() => pcmdenWav(new Uint8Array([1, 2]), 0)).toThrow(RangeError);
    expect(() => pcmdenWav(new Uint8Array([1, 2]), -16_000)).toThrow(RangeError);
  });
});

describe("sesUret", () => {
  const eskiAdimSes = process.env.ADIM_SES;

  afterEach(() => {
    if (eskiAdimSes === undefined) {
      delete process.env.ADIM_SES;
    } else {
      process.env.ADIM_SES = eskiAdimSes;
    }
    vi.restoreAllMocks();
  });

  it("audio/wav yanıtını değiştirmeden döndürür", async () => {
    const ornekWav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00]);
    const cagrilar: SesModelCagriGirdisi[] = [];
    const modelCagir = vi.fn(async (girdi: SesModelCagriGirdisi): Promise<HamSesCiktisi | null> => {
      cagrilar.push(girdi);
      return { veri: ornekWav, mimeTipi: "audio/wav" };
    });

    const sonuc = await sesUret({ metin: "Harika gidiyorsun!" }, { modelCagir });

    expect(sonuc.tamam).toBe(true);
    if (sonuc.tamam) {
      expect(sonuc.mimeTipi).toBe("audio/wav");
      expect(sonuc.wav).toBe(ornekWav);
    }
    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(cagrilar[0].ses).toBe("Aoede");
    expect(cagrilar[0].zamanAsimiMs).toBe(SES_ZAMAN_ASIMI_MS);
    expect(cagrilar[0].istem).toBe("Harika gidiyorsun!");
    expect(cagrilar[0].istem).not.toContain("oku");
    expect(cagrilar[0].istem).not.toContain("sesle");
    expect(cagrilar[0].istem).not.toContain("Say");
    expect(cagrilar[0].istem).not.toContain("[");
  });

  it("audio/L16;codec=pcm;rate=24000 yanıtına geçerli WAV başlığı ekler", async () => {
    const hamPcm = new Uint8Array([0x10, 0x20, 0x30, 0x40]);
    const modelCagir = vi.fn(async (): Promise<HamSesCiktisi | null> => ({
      veri: hamPcm,
      mimeTipi: "audio/L16;codec=pcm;rate=24000",
    }));

    const sonuc = await sesUret({ metin: "Bir adım daha!", ses: "Kore" }, { modelCagir });

    expect(sonuc.tamam).toBe(true);
    if (sonuc.tamam) {
      expect(sonuc.wav.byteLength).toBe(44 + hamPcm.byteLength);
      expect(asciiOku(sonuc.wav, 0, 4)).toBe("RIFF");
      const gorunum = new DataView(
        sonuc.wav.buffer,
        sonuc.wav.byteOffset,
        sonuc.wav.byteLength
      );
      expect(gorunum.getUint32(4, true)).toBe(36 + hamPcm.byteLength);
      expect(gorunum.getUint32(24, true)).toBe(24_000);
      expect(gorunum.getUint32(40, true)).toBe(hamPcm.byteLength);
    }
    expect(modelCagir).toHaveBeenCalledWith(
      expect.objectContaining({ ses: "Kore", istem: "Bir adım daha!" })
    );
  });

  it("ses parçası dönmezse 1 kez tekrarlar ve yine yoksa gecersiz_cikti döndürür", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const modelCagir = vi.fn(async (): Promise<HamSesCiktisi | null> => null);

    const sonuc = await sesUret({ metin: "Deneme metni" }, { modelCagir });

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(sonuc.tamam).toBe(false);
    if (!sonuc.tamam) {
      expect(sonuc.kod).toBe("gecersiz_cikti");
    }
  });

  it("ilk denemede ses yoksa ikinci denemede gelen sesi döndürür", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const wav = new Uint8Array([1, 2, 3, 4]);
    const modelCagir = vi
      .fn<() => Promise<HamSesCiktisi | null>>()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ veri: wav, mimeTipi: "audio/wav" });

    const sonuc = await sesUret({ metin: "Tekrar dene" }, { modelCagir });

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(sonuc.tamam).toBe(true);
    if (sonuc.tamam) {
      expect(sonuc.wav).toBe(wav);
    }
  });

  it("1000 karakterlik ses metni şemadan geçer; 1201 karakter reddedilir", async () => {
    expect(MAKS_SES_METIN_UZUNLUGU).toBe(1200);
    expect(sesGirdisiSemasi.safeParse({ metin: "a".repeat(1000) }).success).toBe(true);
    expect(sesGirdisiSemasi.safeParse({ metin: "a".repeat(1201) }).success).toBe(false);

    const modelCagir = vi.fn();

    const gecersizSes = await sesUret(
      { metin: "Merhaba", ses: "BilinmeyenSes" as never },
      { modelCagir }
    );
    expect(gecersizSes.tamam).toBe(false);
    if (!gecersizSes.tamam) {
      expect(gecersizSes.kod).toBe("gecersiz_istek");
    }

    const uzunMetin = await sesUret(
      { metin: "a".repeat(1201) },
      { modelCagir }
    );
    expect(uzunMetin.tamam).toBe(false);
    if (!uzunMetin.tamam) {
      expect(uzunMetin.kod).toBe("gecersiz_istek");
    }

    expect(modelCagir).not.toHaveBeenCalled();
  });

  it("kota (429) ve ağ hatalarını doğru sınıflandırır", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const kotaSonuc = await sesUret(
      { metin: "Merhaba" },
      {
        modelCagir: vi.fn(async () => {
          throw { status: 429, message: "RESOURCE_EXHAUSTED" };
        }),
      }
    );
    expect(kotaSonuc.tamam).toBe(false);
    if (!kotaSonuc.tamam) {
      expect(kotaSonuc.kod).toBe("kota");
    }

    const agSonuc = await sesUret(
      { metin: "Merhaba" },
      {
        modelCagir: vi.fn(async () => {
          throw new Error("ECONNRESET");
        }),
      }
    );
    expect(agSonuc.tamam).toBe(false);
    if (!agSonuc.tamam) {
      expect(agSonuc.kod).toBe("ag");
    }
  });
});
