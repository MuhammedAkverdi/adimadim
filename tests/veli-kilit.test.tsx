import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VELI_CEREZ_ADI, VELI_CEREZ_DEGERI } from "@/lib/veliGiris";

const { cookiesMock, headersMock, redirectMock } = vi.hoisted(() => ({
  cookiesMock: vi.fn(),
  headersMock: vi.fn(async () => new Headers()),
  redirectMock: vi.fn((hedef: string) => {
    throw new Error(`NEXT_REDIRECT:${hedef}`);
  }),
}));

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
  headers: headersMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    prefetch,
    children,
    ...rest
  }: {
    href: string;
    prefetch?: boolean;
    children: ReactNode;
    [anahtar: string]: unknown;
  }) => (
    <a
      href={href}
      data-prefetch={prefetch === undefined ? "default" : String(prefetch)}
      {...rest}
    >
      {children}
    </a>
  ),
}));

import TanitimSayfasi from "@/app/(site)/tanitim/page";
import VeliLayout, { instant as veliLayoutInstant } from "@/app/(veli)/layout";
import OzetSayfasi from "@/app/(veli)/ozet/page";
import { FiyatlarIcerik } from "@/components/parent/FiyatlarIcerik";

afterEach(() => {
  cleanup();
  cookiesMock.mockReset();
  headersMock.mockReset();
  headersMock.mockResolvedValue(new Headers());
  redirectMock.mockClear();
});

describe("VeliLayout — sunucu tarafı ikinci veli kilidi", () => {
  it("statik prerenderi engellemek için instant = false dışa aktarır", () => {
    expect(veliLayoutInstant).toBe(false);
  });

  it("çerez yoksa /giris adresine yönlendirir", async () => {
    cookiesMock.mockResolvedValue({
      get: () => undefined,
    });

    await expect(
      VeliLayout({ children: <div>Gizli veli içeriği</div> }),
    ).rejects.toThrow("NEXT_REDIRECT:/giris?sonra=%2Fveli");
    expect(redirectMock).toHaveBeenCalledWith("/giris?sonra=%2Fveli");
  });

  it("geçersiz çerezde /giris adresine yönlendirir", async () => {
    cookiesMock.mockResolvedValue({
      get: (ad: string) =>
        ad === VELI_CEREZ_ADI ? { name: ad, value: "sahte" } : undefined,
    });

    await expect(
      VeliLayout({ children: <div>Gizli veli içeriği</div> }),
    ).rejects.toThrow("NEXT_REDIRECT:/giris?sonra=%2Fveli");
    expect(redirectMock).toHaveBeenCalledWith("/giris?sonra=%2Fveli");
  });

  it("geçerli çerezde çocukları render eder ve yönlendirmez (negatif)", async () => {
    cookiesMock.mockResolvedValue({
      get: (ad: string) =>
        ad === VELI_CEREZ_ADI
          ? { name: ad, value: VELI_CEREZ_DEGERI }
          : undefined,
    });

    const sonuc = await VeliLayout({
      children: <div>Veli içeriği görünür</div>,
    });
    render(sonuc);

    expect(redirectMock).not.toHaveBeenCalled();
    expect(screen.getByText("Veli içeriği görünür")).toBeTruthy();
  });
});

describe("Veli ve özet bağlantıları — prefetch={false}", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TanitimSayfasi içindeki tüm /veli bağlantıları prefetch={false} kullanır", () => {
    render(<TanitimSayfasi />);
    const veliBaglantilari = screen
      .getAllByRole("link")
      .filter((el) => el.getAttribute("href")?.startsWith("/veli"));

    expect(veliBaglantilari).toHaveLength(1);
    expect(veliBaglantilari[0].textContent).toContain("Hemen dene");
    for (const baglanti of veliBaglantilari) {
      expect(baglanti.getAttribute("data-prefetch")).toBe("false");
    }
  });

  it("FiyatlarIcerik içindeki tüm /veli bağlantıları prefetch={false} kullanır", () => {
    const assignMock = vi.fn();
    const orijinalLocation = window.location;
    Object.defineProperty(window, "location", {
      value: { ...orijinalLocation, assign: assignMock },
      configurable: true,
      writable: true,
    });

    try {
      render(<FiyatlarIcerik />);
      fireEvent.click(screen.getByRole("button", { name: "Aile planını seç" }));
      fireEvent.click(
        screen.getByRole("button", { name: "Demo: ödemeyi simüle et" }),
      );

      const veliBaglantilari = screen
        .getAllByRole("link")
        .filter((el) => el.getAttribute("href")?.startsWith("/veli"));

      expect(veliBaglantilari.length).toBeGreaterThanOrEqual(1);
      for (const baglanti of veliBaglantilari) {
        expect(baglanti.getAttribute("data-prefetch")).toBe("false");
      }
    } finally {
      Object.defineProperty(window, "location", {
        value: orijinalLocation,
        configurable: true,
        writable: true,
      });
    }
  });

  it("OzetSayfasi içindeki tüm /veli bağlantıları prefetch={false} kullanır", () => {
    render(<OzetSayfasi />);
    const veliBaglantilari = screen
      .getAllByRole("link")
      .filter((el) => el.getAttribute("href")?.startsWith("/veli"));

    expect(veliBaglantilari.length).toBeGreaterThanOrEqual(2);
    for (const baglanti of veliBaglantilari) {
      expect(baglanti.getAttribute("data-prefetch")).toBe("false");
    }
  });
});
