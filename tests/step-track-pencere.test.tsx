import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GORUNUR_TAS_SAYISI,
  kaydirmaHedefiHesapla,
  StepTrack,
  TAS_BOSLUK_PX,
  TAS_GENISLIK_PX,
} from "@/components/ui/StepTrack";

const orijinalScrollTo = HTMLElement.prototype.scrollTo;

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.mod;
  HTMLElement.prototype.scrollTo = orijinalScrollTo;
  vi.restoreAllMocks();
});

describe("kaydirmaHedefiHesapla", () => {
  const maksKaydirma15 = (15 - GORUNUR_TAS_SAYISI) * (TAS_GENISLIK_PX + TAS_BOSLUK_PX);

  it("toplam 15, simdiki 1 icin 0 dondurur", () => {
    expect(kaydirmaHedefiHesapla(15, 1)).toBe(0);
  });

  it("toplam 15, simdiki 8 icin 8. tasi ortalar", () => {
    const hedef = kaydirmaHedefiHesapla(15, 8);
    expect(hedef).toBe(maksKaydirma15 / 2);
    expect(hedef).toBe(208);
  });

  it("toplam 15, simdiki 15 icin en sona (maks) kaydirir", () => {
    expect(kaydirmaHedefiHesapla(15, 15)).toBe(maksKaydirma15);
    expect(kaydirmaHedefiHesapla(15, 15)).toBe(416);
  });

  it("negatif ve asiri degerleri [0, maks] araligina sikistirir (negatif durumlar)", () => {
    expect(kaydirmaHedefiHesapla(15, -5)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 0)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, Number.NaN)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 999)).toBe(maksKaydirma15);
    expect(kaydirmaHedefiHesapla(7, 4)).toBe(0);
    expect(kaydirmaHedefiHesapla(-3, 1)).toBe(0);
  });
});

describe("StepTrack pencere ve kaydirma davranisi", () => {
  it("pencere sinifinda shrink-0 ve relative vardir, max-w-full yoktur", () => {
    render(<StepTrack toplam={15} simdiki={1} />);
    const pencere = screen.getByTestId("step-track-pencere");
    const siniflar = pencere.className.split(/\s+/);

    expect(siniflar).toContain("shrink-0");
    expect(siniflar).toContain("relative");
    expect(siniflar).toContain("sm:w-[372px]");
    expect(siniflar).not.toContain("max-w-full");
  });

  it("ilk renderda animasyonsuz 0'a, sonraki simdiki degisiminde yumusak ortaya kaydirir", () => {
    const scrollToMock = vi.fn();
    const { rerender } = render(<StepTrack toplam={15} simdiki={1} />);
    const pencere = screen.getByTestId("step-track-pencere");

    // Gercek tarayicida pencere ekranin ortasinda (x=740), 1. tas x=748'de:
    Object.defineProperty(pencere, "clientWidth", { value: 372, configurable: true });
    Object.defineProperty(pencere, "scrollWidth", { value: 788, configurable: true });
    Object.defineProperty(pencere, "scrollLeft", { value: 0, writable: true, configurable: true });
    pencere.scrollTo = scrollToMock;
    vi.spyOn(pencere, "getBoundingClientRect").mockReturnValue({
      left: 740,
      width: 372,
      right: 1112,
      top: 0,
      bottom: 48,
      height: 48,
      x: 740,
      y: 0,
      toJSON: () => ({}),
    });

    const tas8 = pencere.querySelectorAll<HTMLElement>('[role="listitem"]')[7];
    vi.spyOn(tas8, "getBoundingClientRect").mockReturnValue({
      left: 740 + 8 + 7 * 52,
      width: 44,
      right: 740 + 8 + 7 * 52 + 44,
      top: 6,
      bottom: 42,
      height: 36,
      x: 740 + 8 + 7 * 52,
      y: 6,
      toJSON: () => ({}),
    });

    rerender(<StepTrack toplam={15} simdiki={8} />);
    expect(scrollToMock).toHaveBeenLastCalledWith({ left: 208, behavior: "smooth" });

    const tas15 = pencere.querySelectorAll<HTMLElement>('[role="listitem"]')[14];
    vi.spyOn(tas15, "getBoundingClientRect").mockReturnValue({
      left: 740 + 8 + 14 * 52,
      width: 44,
      right: 740 + 8 + 14 * 52 + 44,
      top: 6,
      bottom: 42,
      height: 36,
      x: 740 + 8 + 14 * 52,
      y: 6,
      toJSON: () => ({}),
    });

    rerender(<StepTrack toplam={15} simdiki={15} />);
    expect(scrollToMock).toHaveBeenLastCalledWith({ left: 416, behavior: "smooth" });
  });

  it("ilk renderda (1. soruda) scrollTo auto ile 0'a ayarlanir", () => {
    const scrollToSpy = vi.fn();
    HTMLElement.prototype.scrollTo = scrollToSpy;

    render(<StepTrack toplam={15} simdiki={1} />);
    expect(scrollToSpy).toHaveBeenCalledWith({ left: 0, behavior: "auto" });
  });

  it("odak modunda simdiki degistiginde animasyonsuz (auto) kaydirir", () => {
    document.documentElement.dataset.mod = "odak";
    const scrollToSpy = vi.fn();
    HTMLElement.prototype.scrollTo = scrollToSpy;

    const { rerender } = render(<StepTrack toplam={15} simdiki={1} />);
    rerender(<StepTrack toplam={15} simdiki={8} />);

    expect(scrollToSpy).toHaveBeenLastCalledWith({ left: 208, behavior: "auto" });
  });
});
