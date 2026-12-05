import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FiyatlarIcerik } from "@/components/parent";
import { planOku, planYaz } from "@/lib/plan";

const assignMock = vi.fn();
const orijinalLocation = window.location;

describe("FiyatlarIcerik — plan akışı ve düzen", () => {
  beforeEach(() => {
    window.localStorage.clear();
    planYaz("ucretsiz");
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

  it("Ücretsiz plan seçilince /veli sayfasına yönlendirir ve 3 sütunlu ızgara kullanır", () => {
    render(<FiyatlarIcerik />);

    const planlarBolumu = screen.getByRole("region", {
      name: "Abonelik planları",
    });
    expect(planlarBolumu.className).toContain("lg:grid-cols-3");
    expect(planlarBolumu.className).not.toContain("xl:grid-cols-4");

    fireEvent.click(
      screen.getByRole("button", { name: "Ücretsiz planını seç" }),
    );
    expect(planOku().tur).toBe("ucretsiz");
    expect(assignMock).toHaveBeenCalledWith("/veli");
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

  it("yeni günlük sınır metinlerini gösterir; 'Haftada 3' ve 'Sınırsız' metinleri yoktur (negatif)", () => {
    const { container } = render(<FiyatlarIcerik />);

    expect(screen.getByText("Günde 3 ödev")).toBeTruthy();
    expect(screen.getAllByText("Günde 50 ödeve kadar").length).toBe(2);
    expect(container.textContent).not.toMatch(/Haftada 3/i);
    expect(container.textContent).not.toMatch(/Sınırsız/i);
  });
});
