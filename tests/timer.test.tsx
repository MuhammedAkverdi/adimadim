import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Timer } from "@/components/ui/Timer";

function mockReducedMotion(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? matches : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

beforeEach(() => {
  delete document.documentElement.dataset.mod;
  mockReducedMotion(false);
});

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.mod;
  vi.restoreAllMocks();
});

describe("Timer — eriyen dondurma", () => {
  it("normal modda yumuşak 1s transition, damla ve role='timer' sunar", () => {
    render(<Timer kalanSn={60} toplamSn={120} />);

    const timer = screen.getByRole("timer");
    expect(timer.getAttribute("aria-label")).toBe("Kalan süre 1:00");
    expect(screen.getByText("1:00")).toBeTruthy();
    expect(screen.getByTestId("timer-bar").style.width).toBe("50%");

    const top = screen.getByTestId("dondurma-top");
    expect(top.style.transition).toContain("1s");
    expect(top.style.transform).toContain("scale(");

    const damlalar = screen.getAllByTestId("dondurma-damla");
    expect(damlalar.length).toBeGreaterThanOrEqual(1);
    expect(damlalar.length).toBeLessThanOrEqual(3);
  });

  it("tam sürede (oran = 1) damla göstermez; son %20 ve 0:00'da birikinti gösterir", () => {
    const { rerender } = render(<Timer kalanSn={120} toplamSn={120} />);
    expect(screen.queryAllByTestId("dondurma-damla")).toHaveLength(0);
    expect(screen.queryByTestId("dondurma-birikinti")).toBeNull();
    expect(screen.getByTestId("dondurma-svg").dataset.asama).toBe("tam");

    rerender(<Timer kalanSn={12} toplamSn={120} />);
    expect(screen.getByTestId("dondurma-birikinti")).toBeTruthy();
    expect(screen.getByTestId("dondurma-svg").dataset.asama).toBe("birikinti");

    rerender(<Timer kalanSn={0} toplamSn={120} />);
    expect(screen.getByTestId("dondurma-birikinti")).toBeTruthy();
    expect(screen.queryByTestId("dondurma-top")).toBeNull();
    expect(screen.queryAllByTestId("dondurma-damla")).toHaveLength(0);
    expect(screen.getByText("0:00")).toBeTruthy();
  });

  it("prefers-reduced-motion aktifken transition yok, damla yok ve 0.62 -> 0.5 seviyesi olur", () => {
    mockReducedMotion(true);
    render(<Timer kalanSn={62} toplamSn={100} />);

    const svg = screen.getByTestId("dondurma-svg");
    expect(svg.dataset.animasyonsuz).toBe("true");
    expect(svg.dataset.seviye).toBe("50");

    const top = screen.getByTestId("dondurma-top");
    expect(top.style.transition).toBe("");
    expect(top.style.transform).toContain("0.5)");

    expect(screen.queryAllByTestId("dondurma-damla")).toHaveLength(0);
    expect(screen.getByTestId("timer-bar").className).not.toContain(
      "transition",
    );
    expect(screen.getByRole("timer")).toBeTruthy();
  });

  it("Odak modunda (data-mod='odak') aynı animasyonsuz, damlasız ve 4 basamaklı davranışı uygular", () => {
    document.documentElement.dataset.mod = "odak";
    render(<Timer kalanSn={62} toplamSn={100} />);

    const svg = screen.getByTestId("dondurma-svg");
    expect(svg.dataset.animasyonsuz).toBe("true");
    expect(svg.dataset.seviye).toBe("50");

    const top = screen.getByTestId("dondurma-top");
    expect(top.style.transition).toBe("");
    expect(top.style.transform).toContain("0.5)");

    expect(screen.queryAllByTestId("dondurma-damla")).toHaveLength(0);
    expect(screen.getByTestId("timer-bar").className).not.toContain(
      "transition",
    );
    expect(screen.getByRole("timer").getAttribute("aria-label")).toBe(
      "Kalan süre 1:02",
    );
  });

  it("geçersiz sürelerde (negatif veya toplamSn = 0) çökmez ve birikinti gösterir", () => {
    const { rerender } = render(<Timer kalanSn={-10} toplamSn={120} />);
    expect(screen.getByRole("timer").getAttribute("aria-label")).toBe(
      "Kalan süre 0:00",
    );
    expect(screen.getByTestId("dondurma-birikinti")).toBeTruthy();
    expect(screen.queryByTestId("dondurma-top")).toBeNull();

    rerender(<Timer kalanSn={30} toplamSn={0} />);
    expect(screen.getByTestId("dondurma-birikinti")).toBeTruthy();
    expect(screen.getByText("0:00")).toBeTruthy();
  });
});
