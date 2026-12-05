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
  it("üst gezinti bağlantıları en az 44px", () => {
    render(<TanitimSayfasi />);
    const nav = screen.getByRole("navigation", { name: "Ana gezinti" });
    const baglantilar = within(nav).getAllByRole("link");
    expect(baglantilar).toHaveLength(2);
    for (const baglanti of baglantilar) expect(baglanti.className).toContain("min-h-[44px]");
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
