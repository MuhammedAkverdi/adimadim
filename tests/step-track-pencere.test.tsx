import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StepStone } from "@/components/ui/StepStone";
import {
  GORUNUR_TAS_SAYISI,
  kaydirmaHedefiHesapla,
  StepTrack,
  TAS_BOSLUK_PX,
  TAS_GENISLIK_PX,
} from "@/components/ui/StepTrack";

const reducedMotionMock = vi.fn(() => false);

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof import("motion/react")>(
    "motion/react",
  );
  return {
    ...actual,
    useReducedMotion: () => reducedMotionMock(),
  };
});

beforeEach(() => {
  reducedMotionMock.mockReturnValue(false);
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.mod;
  vi.restoreAllMocks();
});

describe("kaydirmaHedefiHesapla", () => {
  const adimPx = TAS_GENISLIK_PX + TAS_BOSLUK_PX; // 52
  const maksKaydirma15 = (15 - GORUNUR_TAS_SAYISI) * adimPx; // 416

  it("toplam 15, i=0..3 (simdiki 1..4) icin 0 dondurur", () => {
    expect(kaydirmaHedefiHesapla(15, 1)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 2)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 3)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 4)).toBe(0);
  });

  it("toplam 15, i=4 (simdiki 5) icin 1 tas adimi (52 px) ile 5. tasi ortalar", () => {
    expect(kaydirmaHedefiHesapla(15, 5)).toBe(adimPx);
    expect(kaydirmaHedefiHesapla(15, 5)).toBe(52);
  });

  it("toplam 15, i=7 (simdiki 8) icin 4 adim (208 px) ile 8. tasi ortalar", () => {
    const hedef = kaydirmaHedefiHesapla(15, 8);
    expect(hedef).toBe(4 * adimPx);
    expect(hedef).toBe(208);
  });

  it("toplam 15, i=14 (simdiki 15) icin maks (8 adim = 416 px) dondurur", () => {
    expect(kaydirmaHedefiHesapla(15, 15)).toBe(maksKaydirma15);
    expect(kaydirmaHedefiHesapla(15, 15)).toBe(416);
  });

  it("negatif, NaN ve asiri degerleri [0, maks] araligina sikistirir (negatif durumlar)", () => {
    expect(kaydirmaHedefiHesapla(15, -5)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 0)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, Number.NaN)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 999)).toBe(maksKaydirma15);
    expect(kaydirmaHedefiHesapla(7, 4)).toBe(0);
    expect(kaydirmaHedefiHesapla(-3, 1)).toBe(0);
    expect(kaydirmaHedefiHesapla(Number.NaN, 5)).toBe(0);
  });
});

describe("StepTrack pencere ve transform kaydirma davranisi", () => {
  it("pencere overflow-hidden, shrink-0 ve relative tasir; overflow-x-auto ve max-w-full yoktur", () => {
    render(<StepTrack toplam={15} simdiki={1} />);
    const pencere = screen.getByTestId("step-track-pencere");
    const siniflar = pencere.className.split(/\s+/);

    expect(siniflar).toContain("overflow-hidden");
    expect(siniflar).toContain("shrink-0");
    expect(siniflar).toContain("relative");
    expect(siniflar).toContain("sm:w-[372px]");
    expect(siniflar).not.toContain("overflow-x-auto");
    expect(siniflar).not.toContain("max-w-full");
  });

  it("serit transform: translateX(-...px) stilini hedefe gore gunceller ve gecis sinifini tasir", () => {
    const { rerender } = render(<StepTrack toplam={15} simdiki={1} />);
    const serit = screen.getByTestId("step-track-serit");

    expect(serit.style.transform).toBe("translateX(0px)");
    expect(serit.className).toContain("transition-transform");
    expect(serit.className).toContain("duration-300");
    expect(serit.className).toContain("ease-out");

    rerender(<StepTrack toplam={15} simdiki={4} />);
    expect(serit.style.transform).toBe("translateX(0px)");

    rerender(<StepTrack toplam={15} simdiki={5} />);
    expect(serit.style.transform).toBe("translateX(-52px)");

    rerender(<StepTrack toplam={15} simdiki={8} />);
    expect(serit.style.transform).toBe("translateX(-208px)");

    rerender(<StepTrack toplam={15} simdiki={15} />);
    expect(serit.style.transform).toBe("translateX(-416px)");
  });

  it("odak modunda seritte transition sinifi yoktur (negatif)", () => {
    document.documentElement.dataset.mod = "odak";
    render(<StepTrack toplam={15} simdiki={8} />);
    const serit = screen.getByTestId("step-track-serit");

    expect(serit.style.transform).toBe("translateX(-208px)");
    expect(serit.className).not.toContain("transition");
  });

  it("prefers-reduced-motion aktifken seritte transition sinifi yoktur (negatif)", () => {
    reducedMotionMock.mockReturnValue(true);
    render(<StepTrack toplam={15} simdiki={5} />);
    const serit = screen.getByTestId("step-track-serit");

    expect(serit.style.transform).toBe("translateX(-52px)");
    expect(serit.className).not.toContain("transition");
  });

  it("toplam <= 7 iken pencere yoktur ama siradaki taslarda numaralar gorunur", () => {
    render(<StepTrack toplam={5} simdiki={1} />);
    expect(screen.getByTestId("step-track").dataset.pencere).toBe("false");
    expect(screen.queryByTestId("step-track-pencere")).toBeNull();

    expect(screen.getByLabelText("Adım 1, şimdi").textContent).toBe("");
    expect(screen.getByLabelText("Adım 2, sırada").textContent).toBe("2");
    expect(screen.getByLabelText("Adım 5, sırada").textContent).toBe("5");
  });
});

describe("StepStone numaralari", () => {
  it("sirada tasinda adim numarasi soluk ve kalin olmadan gorunur", () => {
    render(<StepStone durum="sirada" adimNo={2} />);
    const tas = screen.getByLabelText("Adım 2, sırada");
    expect(tas.textContent).toBe("2");
    const numara = screen.getByText("2");
    expect(numara.className).toContain("text-metin-ikincil/60");
    expect(numara.className).toContain("font-normal");
  });

  it("simdi, bitti ve atlandi taslarinda numara metni yoktur (negatif)", () => {
    render(
      <div>
        <StepStone durum="bitti" adimNo={1} />
        <StepStone durum="simdi" adimNo={2} />
        <StepStone durum="atlandi" adimNo={3} />
        <StepStone durum="atlandi" adimNo={4} onSec={() => {}} />
      </div>,
    );

    expect(screen.getByLabelText("Adım 1, bitti").textContent).toBe("");
    expect(screen.getByLabelText("Adım 2, şimdi").textContent).toBe("");
    expect(
      screen.getByLabelText("Adım 3: atlandı, sonra dönebilirsin").textContent,
    ).toBe("?");
    expect(
      screen.getByLabelText("Adım 4: atlandı, sonra dönebilirsin").textContent,
    ).toBe("?");
  });
});
