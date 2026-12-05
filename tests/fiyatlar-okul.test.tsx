import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FiyatlarIcerik } from "@/components/parent/FiyatlarIcerik";
import { PLAN_STORAGE_KEY } from "@/lib/plan";

const assignMock = vi.fn();
const orijinalLocation = window.location;

describe("FiyatlarIcerik — abonelik planları", () => {
  beforeEach(() => {
    assignMock.mockReset();
    window.localStorage.removeItem(PLAN_STORAGE_KEY);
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

  it("mevcut Ücretsiz, Aile ve Aile Yıllık kartlarını ve ödeme simülasyonunu korur", () => {
    render(<FiyatlarIcerik />);

    expect(screen.getByRole("heading", { name: "Ücretsiz" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Aile" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Aile Yıllık" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Aile planını seç" }));
    expect(
      screen.getByRole("region", { name: "Demo ödeme simülasyonu" }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Demo: ödemeyi simüle et" }),
    );
    expect(window.localStorage.getItem(PLAN_STORAGE_KEY)).toBeNull();
    expect(assignMock).toHaveBeenCalledWith("/veli?plan_sec=aile_aylik");
  });

  it("okul kartı ve alt satırı göstermez (negatif)", () => {
    render(<FiyatlarIcerik />);

    expect(
      screen.queryByRole("heading", { name: /okul|öğretmen/i }),
    ).toBeNull();
    expect(screen.queryByText(/okullar için de var/i)).toBeNull();
    expect(screen.queryByText(/990 TL/i)).toBeNull();
  });

  it("/ogretmen bağlantısı veya önizleme linki bulunmaz (negatif)", () => {
    const { container } = render(<FiyatlarIcerik />);

    expect(
      screen.queryByRole("link", { name: /önizlemesini aç/i }),
    ).toBeNull();

    const links = Array.from(container.querySelectorAll("a"));
    const ogretmenLink = links.find((a) =>
      (a.getAttribute("href") ?? "").includes("/ogretmen"),
    );
    expect(ogretmenLink).toBeUndefined();
  });
});
