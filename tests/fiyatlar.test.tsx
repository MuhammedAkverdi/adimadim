import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { planYazMock } = vi.hoisted(() => ({
  planYazMock: vi.fn(),
}));

vi.mock("@/lib/plan", async (importOriginal) => {
  const gercek = await importOriginal<typeof import("@/lib/plan")>();
  planYazMock.mockImplementation(gercek.planYaz);
  return {
    ...gercek,
    planYaz: planYazMock,
  };
});

import { FiyatlarIcerik, PaywallKarti } from "@/components/parent";
import { PLAN_STORAGE_KEY, planOku } from "@/lib/plan";

const assignMock = vi.fn();
const orijinalLocation = window.location;

describe("FiyatlarIcerik — plan akışı ve düzen", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({ tur: "ucretsiz" }),
    );
    planYazMock.mockClear();
    assignMock.mockReset();
    Object.defineProperty(window, "location", {
      value: { ...orijinalLocation, assign: assignMock },
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    cleanup();
    Object.defineProperty(window, "location", {
      value: orijinalLocation,
      configurable: true,
      writable: true,
    });
  });

  it("Ücretsiz plan seçilince localStorage planını değiştirmez (negatif), /veli?plan_sec=ucretsiz adresine yönlendirir ve 3 sütunlu ızgara kullanır", () => {
    window.localStorage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({ tur: "aile_aylik" }),
    );
    render(<FiyatlarIcerik />);

    const planlarBolumu = screen.getByRole("region", {
      name: "Abonelik planları",
    });
    expect(planlarBolumu.className).toContain("lg:grid-cols-3");
    expect(planlarBolumu.className).not.toContain("xl:grid-cols-4");

    fireEvent.click(
      screen.getByRole("button", { name: "Ücretsiz planını seç" }),
    );
    expect(planOku().tur).toBe("aile_aylik");
    expect(planYazMock).not.toHaveBeenCalled();
    expect(assignMock).toHaveBeenCalledWith("/veli?plan_sec=ucretsiz");
  });

  it("Aile ve Aile Yıllık ödeme simülasyonu onayında localStorage planı değişmez (negatif) ve doğru plan_sec URL'sine yönlendirir", () => {
    render(<FiyatlarIcerik />);

    fireEvent.click(screen.getByRole("button", { name: "Aile planını seç" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Demo: ödemeyi simüle et" }),
    );
    expect(planOku().tur).toBe("ucretsiz");
    expect(planYazMock).not.toHaveBeenCalled();
    expect(assignMock).toHaveBeenLastCalledWith("/veli?plan_sec=aile_aylik");

    fireEvent.click(
      screen.getByRole("button", { name: "Aile Yıllık planını seç" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Demo: ödemeyi simüle et" }),
    );
    expect(planOku().tur).toBe("ucretsiz");
    expect(planYazMock).not.toHaveBeenCalled();
    expect(assignMock).toHaveBeenLastCalledWith("/veli?plan_sec=aile_yillik");
  });

  it("FiyatlarIcerik kaynağı planYaz kullanmaz", () => {
    const kaynak = readFileSync(
      resolve(process.cwd(), "src/components/parent/FiyatlarIcerik.tsx"),
      "utf8",
    );
    expect(kaynak).not.toMatch(/\bplanYaz\b/);
  });

  it("ödeme simülasyonunda Vazgeç tıklanınca plan değişmez (negatif)", () => {
    render(<FiyatlarIcerik />);

    fireEvent.click(screen.getByRole("button", { name: "Aile planını seç" }));
    fireEvent.click(screen.getByRole("button", { name: "Vazgeç" }));

    expect(
      screen.queryByRole("region", { name: "Demo ödeme simülasyonu" }),
    ).toBeNull();
    expect(planOku().tur).toBe("ucretsiz");
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("yeni günlük sınır metinlerini gösterir (1 ve 15); '3 ödev', '50', 'Haftada 3' ve 'Sınırsız' metinleri yoktur (negatif)", () => {
    const { container } = render(<FiyatlarIcerik />);

    expect(screen.getByText("Günde 1 ödev")).toBeTruthy();
    expect(screen.getAllByText("Günde 15 ödeve kadar").length).toBe(2);
    expect(container.textContent).toContain("Günde 1 ödevle ücretsiz başla");
    expect(container.textContent).not.toMatch(/3 ödev/i);
    expect(container.textContent).not.toMatch(/\b50\b/);
    expect(container.textContent).not.toMatch(/Haftada 3/i);
    expect(container.textContent).not.toMatch(/Sınırsız/i);
  });

  it("PaywallKarti metinleri '1' ve '15' içerir; '3 ödev' ve '50' geçmez (negatif)", () => {
    const { container } = render(<PaywallKarti />);

    expect(
      screen.getByText("Bugünkü 1 ödev hakkın tamamlandı"),
    ).toBeTruthy();
    expect(container.textContent).toContain("günde 15 ödeve kadar");
    expect(container.textContent).not.toMatch(/3 ödev/i);
    expect(container.textContent).not.toMatch(/\b50\b/);
  });

  it("veliGirisli verilmeden veya false iken cihazda aile_yillik kayıtlı olsa bile üç kartta da 'Planı seç' görünür, 'Seçili plan' yoktur (negatif)", () => {
    window.localStorage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({ tur: "aile_yillik" }),
    );

    const { rerender } = render(<FiyatlarIcerik />);
    expect(screen.getAllByText("Planı seç")).toHaveLength(3);
    expect(screen.queryByText("Seçili plan")).toBeNull();

    rerender(<FiyatlarIcerik veliGirisli={false} />);
    expect(screen.getAllByText("Planı seç")).toHaveLength(3);
    expect(screen.queryByText("Seçili plan")).toBeNull();
  });

  it("veliGirisli true ve cihazda aile_yillik kayıtlı iken Aile Yıllık kartında 'Seçili plan' görünür", () => {
    window.localStorage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({ tur: "aile_yillik" }),
    );

    render(<FiyatlarIcerik veliGirisli={true} />);

    const aileYillikDugmesi = screen.getByRole("button", {
      name: "Aile Yıllık planını seç",
    });
    expect(aileYillikDugmesi.textContent).toBe("Seçili plan");
    expect(screen.getAllByText("Planı seç")).toHaveLength(2);
  });

  it("üst çubukta 'Ana sayfa' ve 'Veli paneli' yoktur (negatif); 'Odak modu' vardır", () => {
    render(<FiyatlarIcerik />);

    const ustCubuk = screen.getByRole("banner");
    expect(within(ustCubuk).queryByText("Ana sayfa")).toBeNull();
    expect(within(ustCubuk).queryByText("Veli paneli")).toBeNull();
    expect(
      within(ustCubuk).getByRole("switch", { name: "Odak modu" }),
    ).toBeTruthy();
  });

  it("güncel fiyatları (299 TL / ay, 2.590 TL / yıl) ve 998 TL avantajı gösterir; eski fiyatlar yoktur (negatif)", () => {
    const { container } = render(<FiyatlarIcerik />);

    expect(screen.getByText("299 TL / ay")).toBeTruthy();
    expect(screen.getByText("2.590 TL / yıl")).toBeTruthy();
    expect(screen.getByText("%28 tasarruf")).toBeTruthy();
    expect(screen.getByText("Aylık plana göre 998 TL avantaj")).toBeTruthy();
    expect(container.textContent).not.toContain("149 TL");
    expect(container.textContent).not.toContain("1.290 TL");
    expect(container.textContent).not.toContain("498 TL");
  });
});
