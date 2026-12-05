import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KART_SURESI_SN, MatematikAkisi } from "@/components/child";
import { odevDogrula } from "@/lib/schema";
import type { Odev } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";

const demoSonuc = odevDogrula(demoMatematikJson);
if (!demoSonuc.ok) {
  throw new Error("Demo matematik fixture geçersiz.");
}
const DEMO_ODEV: Odev = demoSonuc.odev;

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => false,
  };
});

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.restoreAllMocks();
});

function kokSarmalayiciDogrula(container: HTMLElement) {
  const kok = container.firstElementChild as HTMLElement | null;
  expect(kok).not.toBeNull();
  // Pozitif: yatay kırpma kaydırılabilir kap açmadan yapılır
  expect(kok?.classList.contains("overflow-x-clip")).toBe(true);
  // Negatif: sayfa sarmalayıcısında ve süs katmanında overflow-hidden yoktur
  expect(kok?.classList.contains("overflow-hidden")).toBe(false);
  expect(kok?.classList.contains("min-h-screen")).toBe(true);
  // Süs öğeleri kendi overflow-clip katmanında tutulur
  const susKatmani = kok?.firstElementChild as HTMLElement | null;
  expect(susKatmani?.getAttribute("aria-hidden")).toBe("true");
  expect(susKatmani?.classList.contains("pointer-events-none")).toBe(true);
  expect(susKatmani?.classList.contains("overflow-clip")).toBe(true);
  expect(susKatmani?.classList.contains("overflow-hidden")).toBe(false);
}

describe("T26: Yardım açılınca yana kayma engelleme", () => {
  it("kart ve ipucu ekranlarında overflow-x-clip kullanılır, overflow-hidden yoktur", () => {
    const { container } = render(<MatematikAkisi odev={DEMO_ODEV} />);

    // Kart ekranı
    kokSarmalayiciDogrula(container);

    // İpucu ekranı
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    expect(screen.getByText("Anladım, deniyorum")).toBeTruthy();
    kokSarmalayiciDogrula(container);
  });

  it("mola ekranında overflow-x-clip kullanılır, overflow-hidden yoktur", () => {
    vi.useFakeTimers();
    const { container } = render(<MatematikAkisi odev={DEMO_ODEV} />);

    act(() => {
      vi.advanceTimersByTime(KART_SURESI_SN * 1000);
    });

    fireEvent.click(screen.getByRole("button", { name: "Mola ver" }));
    expect(screen.getByText("Mola zamanı!")).toBeTruthy();
    kokSarmalayiciDogrula(container);
  });

  it("bitti ekranında overflow-x-clip kullanılır, overflow-hidden yoktur", () => {
    const tekSoruluOdev: Odev = {
      ...DEMO_ODEV,
      sorular: [DEMO_ODEV.sorular[0]],
    };
    const { container } = render(<MatematikAkisi odev={tekSoruluOdev} />);

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: tekSoruluOdev.sorular[0].dogru_cevap ?? "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Bitir" }));

    expect(screen.getByText("Harika iş çıkardın!")).toBeTruthy();
    kokSarmalayiciDogrula(container);
  });

  it("yardım bölümü açılınca odak preventScroll: true ile verilir ve dikeyde görünür kılınır", () => {
    const focusSpy = vi.spyOn(HTMLElement.prototype, "focus");
    const scrollIntoViewMock = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      writable: true,
      value: scrollIntoViewMock,
    });

    render(<MatematikAkisi odev={DEMO_ODEV} />);

    // Negatif: bölüm kapalıyken yardım odaklaması veya scrollIntoView çağrılmaz
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(scrollIntoViewMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));

    const bolum = screen.getByTestId("yardim-bolumu");
    expect(bolum.getAttribute("tabindex")).toBe("-1");

    const bolumFocusCagrilari = focusSpy.mock.calls.filter(
      (_, indeks) => focusSpy.mock.instances[indeks] === bolum,
    );
    expect(bolumFocusCagrilari).toHaveLength(1);
    expect(bolumFocusCagrilari[0]?.[0]).toEqual({ preventScroll: true });

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      block: "nearest",
      inline: "nearest",
    });

    // Negatif: Kapat'a basınca yardım bölümü kaldırılır ve ek odak/scroll çağrısı yapılmaz
    focusSpy.mockClear();
    scrollIntoViewMock.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(scrollIntoViewMock).not.toHaveBeenCalled();
    expect(
      focusSpy.mock.calls.filter(
        (_, indeks) => focusSpy.mock.instances[indeks] === bolum,
      ),
    ).toHaveLength(0);
  });
});
