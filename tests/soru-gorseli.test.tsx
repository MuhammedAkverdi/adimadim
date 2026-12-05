import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { ODEV_FOTO_STORAGE_KEY } from "@/components/child/OdevSayfasi";
import {
  SoruGorseli,
  soruOkumaMetniOlustur,
  type SoruGorseliVerisi,
} from "@/components/child/SoruGorseli";
import { SoruKarti } from "@/components/reading/SoruKarti";
import * as sesIstemci from "@/lib/ses/istemci";
import type { Odev, Soru } from "@/lib/types";

const ORNEK_FOTO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const KIRPILMIS_DATA_URL = "data:image/png;base64,KIRPILMIS_TEST";

type SoruGorselli = Soru & SoruGorseliVerisi;

function ornekSoru(ek: Partial<SoruGorselli> = {}): SoruGorselli {
  return {
    id: "soru-tablo-1",
    no: 1,
    tur: "coktan_secmeli",
    govde: "Tablodaki işlemlerden hangisi kalanlıdır?",
    secenekler: [
      { harf: "A", metin: "▲" },
      { harf: "B", metin: "■" },
      { harf: "C", metin: "●" },
    ],
    kontrol: "otomatik",
    cevap_turu: "secenek",
    dogru_cevap: "B",
    mikro_adimlar: [
      {
        yonerge: "Her işlemi sırayla dene.",
        sokratik_ipuclari: ["Bölünen sayıyı bölen sayıya bölünce kalan var mı?"],
      },
    ],
    ...ek,
  };
}

function ornekOdev(soru: SoruGorselli): Odev {
  return {
    surum: 1,
    ders: "matematik",
    sinif: 3,
    baslik: "3. Sınıf Bölme Alıştırması",
    sorular: [soru],
  };
}

describe("SoruGorseli", () => {
  const orijinalImage = window.Image;
  const drawImageSpy = vi.fn();

  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/cocuk/calis");
    document.documentElement.removeAttribute("data-mod");
    drawImageSpy.mockReset();

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () =>
        ({
          drawImage: drawImageSpy,
        }) as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      KIRPILMIS_DATA_URL,
    );

    class SahteImage {
      naturalWidth = 1000;
      naturalHeight = 1000;
      width = 1000;
      height = 1000;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;

      set src(_value: string) {
        queueMicrotask(() => {
          this.onload?.();
        });
      }
    }

    vi.stubGlobal("Image", SahteImage);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.stubGlobal("Image", orijinalImage);
    window.localStorage.clear();
    window.history.replaceState({}, "", "/");
    document.documentElement.removeAttribute("data-mod");
  });

  it("tablolu soruda erişilebilir <table>, başlık satırı (<th>) ve hücre metinlerini gösterir", () => {
    const soru: SoruGorseliVerisi = {
      tablo: {
        baslik_satiri: true,
        satirlar: [
          ["Sembol", "İşlem"],
          ["▲", "90 ÷ 5"],
          ["■", "74 ÷ 3"],
          ["●", "84 ÷ 4"],
        ],
      },
    };

    render(<SoruGorseli soru={soru} />);

    const tablo = screen.getByRole("table", { name: "Soruya ait tablo" });
    expect(tablo).toBeTruthy();

    const kapsayici = screen.getByTestId("soru-tablo-kapsayici");
    expect(kapsayici.className).toContain("overflow-x-auto");

    const basliklar = screen.getAllByRole("columnheader");
    expect(basliklar.map((el) => el.textContent)).toEqual(["Sembol", "İşlem"]);

    expect(screen.getByText("▲")).toBeTruthy();
    expect(screen.getByText("90 ÷ 5")).toBeTruthy();
    expect(screen.getByText("■")).toBeTruthy();
    expect(screen.getByText("74 ÷ 3")).toBeTruthy();
    expect(screen.getByText("●")).toBeTruthy();
    expect(screen.getByText("84 ÷ 4")).toBeTruthy();
  });

  it("tablosuz soruda tablo göstermez (negatif)", () => {
    render(<SoruGorseli soru={{}} />);

    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByTestId("soru-gorseli")).toBeNull();
  });

  it("gorsel_kutu ve ödev fotoğrafı varsa %3 pay ekleyip kırpılmış <img> gösterir", async () => {
    window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, ORNEK_FOTO);

    render(
      <SoruGorseli
        soru={{
          gorsel_kutu: { x0: 100, y0: 200, x1: 500, y1: 600 },
        }}
      />,
    );

    const img = await screen.findByRole("img", { name: "Soruya ait şekil" });
    expect(img.getAttribute("src")).toBe(KIRPILMIS_DATA_URL);
    expect(img.className).toContain("max-h-[320px]");

    // 1000x1000 görüntüde %3 pay (30 birim): x: 70..530 (w=460), y: 170..630 (h=460)
    expect(drawImageSpy).toHaveBeenCalledTimes(1);
    const [, sx, sy, sw, sh] = drawImageSpy.mock.calls[0];
    expect([sx, sy, sw, sh]).toEqual([70, 170, 460, 460]);
  });

  it("ödev fotoğrafı yoksa gorsel_kutu için img göstermez (negatif)", () => {
    render(
      <SoruGorseli
        soru={{
          gorsel_kutu: { x0: 100, y0: 200, x1: 500, y1: 600 },
        }}
      />,
    );

    expect(screen.queryByRole("img", { name: "Soruya ait şekil" })).toBeNull();
  });

  it("demo modunda (prop veya ?demo=1) fotoğraf olsa bile img göstermez (negatif)", () => {
    window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, ORNEK_FOTO);

    const { rerender } = render(
      <SoruGorseli
        demoModu={true}
        soru={{
          gorsel_kutu: { x0: 100, y0: 200, x1: 500, y1: 600 },
        }}
      />,
    );

    expect(screen.queryByRole("img", { name: "Soruya ait şekil" })).toBeNull();

    window.history.replaceState({}, "", "/cocuk/calis?demo=1");
    rerender(
      <SoruGorseli
        demoModu={false}
        soru={{
          gorsel_kutu: { x0: 100, y0: 200, x1: 500, y1: 600 },
        }}
      />,
    );

    expect(screen.queryByRole("img", { name: "Soruya ait şekil" })).toBeNull();
  });

  it("bozuk gorsel_kutu (y0 > y1 veya sınır dışı) çökmeden yok sayılır ve img göstermez (negatif)", () => {
    window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, ORNEK_FOTO);

    render(
      <SoruGorseli
        soru={{
          gorsel_kutu: { x0: 100, y0: 700, x1: 500, y1: 200 },
        }}
      />,
    );

    expect(screen.queryByRole("img", { name: "Soruya ait şekil" })).toBeNull();
    expect(drawImageSpy).not.toHaveBeenCalled();
  });

  it("hem tablo hem gorsel_kutu varsa önce tabloyu sonra şekli gösterir", async () => {
    window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, ORNEK_FOTO);

    render(
      <SoruGorseli
        soru={{
          tablo: {
            satirlar: [
              ["▲", "12"],
              ["■", "15"],
            ],
          },
          gorsel_kutu: { x0: 10, y0: 10, x1: 300, y1: 300 },
        }}
      />,
    );

    const tablo = screen.getByRole("table", { name: "Soruya ait tablo" });
    const img = await screen.findByRole("img", { name: "Soruya ait şekil" });

    expect(
      tablo.compareDocumentPosition(img) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("soruOkumaMetniOlustur tablo varsa hücreleri sırayla ekler, yoksa soru metnini değiştirmez", () => {
    const tablosuz = soruOkumaMetniOlustur({
      govde: "6 × 4 kaç eder?",
    });
    expect(tablosuz).toBe("6 × 4 kaç eder?");

    const tablolu = soruOkumaMetniOlustur({
      govde: "Tablodaki işlemlerden hangisi kalanlıdır?",
      tablo: {
        baslik_satiri: false,
        satirlar: [
          ["▲", "90 ÷ 5"],
          ["■", "74 ÷ 3"],
        ],
      },
    });
    expect(tablolu).toBe(
      "Tablodaki işlemlerden hangisi kalanlıdır? ▲, 90 ÷ 5. ■, 74 ÷ 3",
    );
  });

  it("MatematikAkisi ve SoruKarti içinde Odak modunda da tablo ve şekli gösterir", async () => {
    document.documentElement.setAttribute("data-mod", "odak");
    window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, ORNEK_FOTO);

    const soru = ornekSoru({
      tablo: {
        baslik_satiri: true,
        satirlar: [
          ["Sembol", "İşlem"],
          ["▲", "90 ÷ 5"],
        ],
      },
      gorsel_kutu: { x0: 100, y0: 100, x1: 400, y1: 400 },
    });

    const { unmount } = render(<MatematikAkisi odev={ornekOdev(soru)} />);
    expect(screen.getByRole("table", { name: "Soruya ait tablo" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByRole("img", { name: "Soruya ait şekil" })).toBeTruthy();
    });

    unmount();

    render(<SoruKarti soru={soru} ders="fen" sonSoruMu={true} onSonraki={() => {}} />);
    expect(screen.getByRole("table", { name: "Soruya ait tablo" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByRole("img", { name: "Soruya ait şekil" })).toBeTruthy();
    });
  });

  it("Sesli Oku düğmesine basıldığında tablo satırlarını da okur", () => {
    vi.spyOn(sesIstemci, "sesHazirMi").mockReturnValue(true);
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);

    const soru = ornekSoru({
      tablo: {
        satirlar: [
          ["▲", "90 ÷ 5"],
          ["■", "74 ÷ 3"],
        ],
      },
    });

    const { unmount } = render(
      <SoruKarti soru={soru} ders="fen" sonSoruMu={true} onSonraki={() => {}} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Sesli Oku" }));

    expect(sesliOkuSpy).toHaveBeenCalled();
    const okunanMetinTurkce = sesliOkuSpy.mock.calls[0]?.[0];
    expect(okunanMetinTurkce).toContain("▲, 90 ÷ 5");
    expect(okunanMetinTurkce).toContain("■, 74 ÷ 3");

    unmount();
    sesliOkuSpy.mockClear();

    render(<MatematikAkisi odev={ornekOdev(soru)} />);
    fireEvent.click(screen.getByRole("button", { name: "Sesli Oku" }));

    expect(sesliOkuSpy).toHaveBeenCalled();
    const okunanMetinMat = sesliOkuSpy.mock.calls[0]?.[0];
    expect(okunanMetinMat).toContain("▲, 90 ÷ 5");
    expect(okunanMetinMat).toContain("■, 74 ÷ 3");
  });
});
