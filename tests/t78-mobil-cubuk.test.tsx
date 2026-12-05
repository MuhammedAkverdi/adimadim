import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KartGezinme } from "@/components/child/KartGezinme";
import {
  MOBIL_TAS_BOSLUK_PX,
  MOBIL_TAS_GENISLIK_PX,
  StepTrack,
  TAS_BOSLUK_PX,
  TAS_GENISLIK_PX,
  kaydirmaHedefiHesapla,
} from "@/components/ui/StepTrack";

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => true,
  };
});

function matchMediaKur(baslangicMatches: boolean) {
  let matches = baslangicMatches;
  const dinleyiciler = new Set<() => void>();

  const mql = {
    get matches() {
      return matches;
    },
    media: "(min-width: 640px)",
    onchange: null,
    addEventListener: vi.fn((tip: string, cb: () => void) => {
      if (tip === "change") dinleyiciler.add(cb);
    }),
    removeEventListener: vi.fn((tip: string, cb: () => void) => {
      if (tip === "change") dinleyiciler.delete(cb);
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(() => true),
  };

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => mql),
  });

  return {
    degistir(yeniMatches: boolean) {
      matches = yeniMatches;
      for (const cb of dinleyiciler) cb();
    },
  };
}

let eskiMatchMedia: typeof window.matchMedia | undefined;

beforeEach(() => {
  eskiMatchMedia = window.matchMedia;
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: eskiMatchMedia,
  });
  vi.restoreAllMocks();
});

describe("kaydirmaHedefiHesapla mobil ve masaüstü ölçüleri", () => {
  it("mobil ölçüde (36/6) 15 soruda i=0..3 sıfır, i=4 42 px, i=14 maksimum 336 px döner", () => {
    expect(MOBIL_TAS_GENISLIK_PX).toBe(36);
    expect(MOBIL_TAS_BOSLUK_PX).toBe(6);

    // 1-tabanlı simdiki = i + 1
    for (const indeks of [0, 1, 2, 3]) {
      expect(
        kaydirmaHedefiHesapla(
          15,
          indeks + 1,
          MOBIL_TAS_GENISLIK_PX,
          MOBIL_TAS_BOSLUK_PX,
        ),
      ).toBe(0);
    }

    // i = 4 (5. adım) -> 1 taş adımı (36 + 6 = 42)
    expect(kaydirmaHedefiHesapla(15, 5, 36, 6)).toBe(42);

    // i = 14 (15. adım) -> maksimum 8 adım (8 * 42 = 336)
    expect(kaydirmaHedefiHesapla(15, 15, 36, 6)).toBe(336);
  });

  it("masaüstü ölçüsüyle (44/8) eski değerleri korur (regresyon)", () => {
    expect(TAS_GENISLIK_PX).toBe(44);
    expect(TAS_BOSLUK_PX).toBe(8);

    for (const indeks of [0, 1, 2, 3]) {
      expect(kaydirmaHedefiHesapla(15, indeks + 1)).toBe(0);
    }
    expect(kaydirmaHedefiHesapla(15, 5)).toBe(52);
    expect(kaydirmaHedefiHesapla(15, 15)).toBe(416);
  });
});

describe("StepTrack mobil pencere, sarma ve kaydırma", () => {
  it("matchMedia mobil dönerken translateX mobil ölçüyle hesaplanır ve pencere 300 px + sarma sınıfları taşır", () => {
    matchMediaKur(false);
    const { rerender } = render(<StepTrack toplam={15} simdiki={5} />);

    const kapsayici = screen.getByTestId("step-track");
    const pencere = screen.getByTestId("step-track-pencere");
    const serit = screen.getByTestId("step-track-serit");

    expect(kapsayici.className.split(/\s+/)).toContain("flex-wrap");
    expect(kapsayici.className.split(/\s+/)).toContain("sm:flex-nowrap");
    expect(pencere.className.split(/\s+/)).toContain("w-[300px]");
    expect(pencere.className.split(/\s+/)).toContain("sm:w-[372px]");
    expect(serit.style.transform).toBe("translateX(-42px)");

    rerender(<StepTrack toplam={15} simdiki={15} />);
    expect(screen.getByTestId("step-track-serit").style.transform).toBe(
      "translateX(-336px)",
    );
  });

  it("matchMedia masaüstü dönerken eski masaüstü kaydırmasını korur ve geçişte güncellenir (negatif)", () => {
    const kontrol = matchMediaKur(true);
    const { rerender } = render(<StepTrack toplam={15} simdiki={5} />);

    expect(screen.getByTestId("step-track-serit").style.transform).toBe(
      "translateX(-52px)",
    );

    rerender(<StepTrack toplam={15} simdiki={15} />);
    expect(screen.getByTestId("step-track-serit").style.transform).toBe(
      "translateX(-416px)",
    );

    act(() => {
      kontrol.degistir(false);
    });
    expect(screen.getByTestId("step-track-serit").style.transform).toBe(
      "translateX(-336px)",
    );
  });

  it("matchMedia tanımlı değilken (SSR/varsayılan) masaüstü ölçüsüne düşer (negatif)", () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    render(<StepTrack toplam={15} simdiki={15} />);
    expect(screen.getByTestId("step-track-serit").style.transform).toBe(
      "translateX(-416px)",
    );
  });
});

describe("KartGezinme mobil daraltma ve masaüstü korunumu", () => {
  it("düğmelerde yükseklik, yazı ve ikon boyut sınıfları ile sm: sınıfları değişmez; yalnız mobil yatay dolgu daralır (negatif)", () => {
    render(
      <KartGezinme
        geriMumkun={true}
        ileriMumkun={true}
        onGeri={vi.fn()}
        onIleri={vi.fn()}
        orta={<StepTrack toplam={10} simdiki={1} />}
      />,
    );

    const anaSayfa = screen.getByRole("link", { name: "Ana sayfaya dön" });
    const geri = screen.getByRole("button", { name: "Önceki kart" });
    const ileri = screen.getByRole("button", { name: "Sonraki kart" });

    for (const oge of [anaSayfa, geri, ileri]) {
      const siniflar = oge.className.split(/\s+/);
      // Yükseklik ve yazı boyut sınıfları korunur
      expect(siniflar).toContain("h-[48px]");
      expect(siniflar).toContain("min-h-[48px]");
      expect(siniflar).toContain("sm:h-[52px]");
      expect(siniflar).toContain("sm:min-h-[52px]");
      expect(siniflar).toContain("text-[16px]");
      expect(siniflar).toContain("sm:text-[19px]");
      // sm: sınıfları eskisiyle aynı
      expect(siniflar).toContain("sm:gap-2");
      expect(siniflar).toContain("sm:px-5");
      // Mobilde px-5 yerine daha dar yatay dolgu
      expect(siniflar).toContain("px-3");
      expect(siniflar).not.toContain("px-5");

      // İkon boyutu değişmedi
      const svg = oge.querySelector("svg");
      expect(svg).not.toBeNull();
      const ikonSiniflar = (svg?.getAttribute("class") ?? "").split(/\s+/);
      expect(ikonSiniflar).toContain("h-[22px]");
      expect(ikonSiniflar).toContain("w-[22px]");
    }
  });
});
