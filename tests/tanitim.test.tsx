import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TanitimSayfasi from "@/app/(site)/tanitim/page";
import UiKitPage from "@/app/ui-kit/page";

const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
);
vi.mock("next/navigation", () => ({ notFound }));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  notFound.mockClear();
});

describe("tanıtım", () => {
  it("üst çubukta Fiyatlar ve Veli paneli bağlantıları yoktur, Odak modu anahtarı vardır (negatif)", () => {
    render(<TanitimSayfasi />);
    const ustCubuk = screen.getByRole("banner");
    expect(within(ustCubuk).queryByRole("link", { name: /Fiyatlar/i })).toBeNull();
    expect(within(ustCubuk).queryByRole("link", { name: /Veli paneli/i })).toBeNull();
    expect(
      within(ustCubuk)
        .getAllByRole("link")
        .every((el) => {
          const href = el.getAttribute("href");
          return href !== "/fiyatlar" && href !== "/veli";
        }),
    ).toBe(true);
    expect(within(ustCubuk).getByRole("switch", { name: "Odak modu" })).toBeTruthy();
  });

  it("gövdede Hemen dene (/veli) ve Fiyatlar (/fiyatlar) düğmeleri kalır (negatif regresyon)", () => {
    render(<TanitimSayfasi />);
    const govde = screen.getByRole("main");
    const hemenDene = within(govde).getByRole("link", { name: "Hemen dene" });
    const fiyatlar = within(govde).getByRole("link", { name: "Fiyatlar" });
    expect(hemenDene.getAttribute("href")).toBe("/veli");
    expect(fiyatlar.getAttribute("href")).toBe("/fiyatlar");
  });
});

describe("/ui-kit", () => {
  it("üretimde notFound çağırır", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<UiKitPage />)).toThrow("NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });

  it("üretim dışında vitrini gösterir", () => {
    render(<UiKitPage />);
    expect(notFound).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
  });
});
