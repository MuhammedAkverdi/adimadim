import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FiyatlarIcerik } from "@/components/parent/FiyatlarIcerik";
import { PLAN_STORAGE_KEY } from "@/lib/plan";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

describe("FiyatlarIcerik — Okul / Öğretmen kartı ve mevcut planlar", () => {
  beforeEach(() => {
    pushMock.mockReset();
    window.localStorage.removeItem(PLAN_STORAGE_KEY);
  });

  afterEach(() => {
    cleanup();
  });

  it("başlık altında 'Okullar için de var.' satırını ve Okul / Öğretmen kartını /ogretmen bağlantısıyla gösterir", () => {
    render(<FiyatlarIcerik />);

    expect(screen.getByText("Okullar için de var.")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Okul / Öğretmen" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Sınıf başına 990 TL/dönem (30 öğrenciye kadar)"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Öğretmen ödev sayfasını bir kez yükler, sınıfa bağlantı paylaşır",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText("Anonim sınıf zorlanma haritası"),
    ).toBeTruthy();
    expect(
      screen.getByText("Veliye ücretsiz Aile denemesi"),
    ).toBeTruthy();

    const onizlemeLink = screen.getByRole("link", {
      name: "Öğretmen önizlemesini aç",
    });
    expect(onizlemeLink.getAttribute("href")).toBe("/ogretmen");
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
    expect(pushMock).toHaveBeenCalledWith("/veli?plan=guncellendi");
  });

  it("Okul / Öğretmen bağlantısı ödeme simülasyonu açmaz (negatif)", () => {
    render(<FiyatlarIcerik />);

    const onizlemeLink = screen.getByRole("link", {
      name: "Öğretmen önizlemesini aç",
    });
    fireEvent.click(onizlemeLink);

    expect(
      screen.queryByRole("region", { name: "Demo ödeme simülasyonu" }),
    ).toBeNull();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
