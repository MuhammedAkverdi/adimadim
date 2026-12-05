import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { cookiesMock } = vi.hoisted(() => ({
  cookiesMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
}));

import FiyatlarSayfasi, { instant } from "@/app/(site)/fiyatlar/page";
import { PLAN_STORAGE_KEY } from "@/lib/plan";
import { VELI_CEREZ_ADI, VELI_CEREZ_DEGERI } from "@/lib/veliGiris";

function sahteCerezKutusu(deger?: string) {
  return {
    get: (ad: string) =>
      ad === VELI_CEREZ_ADI && deger !== undefined
        ? { name: ad, value: deger }
        : undefined,
  };
}

describe("FiyatlarSayfasi — sunucu çerez kontrolü", () => {
  beforeEach(() => {
    cookiesMock.mockReset();
    window.localStorage.clear();
    window.localStorage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({ tur: "aile_yillik" }),
    );
  });

  afterEach(() => {
    cleanup();
  });

  it("instant=false olarak dinamik işlenir", () => {
    expect(instant).toBe(false);
  });

  it("çerez eksikse veliGirisli=false geçirir ve hiçbir plan 'Seçili plan' görünmez (negatif)", async () => {
    cookiesMock.mockResolvedValue(sahteCerezKutusu(undefined));

    const oge = await FiyatlarSayfasi();
    expect(oge.props.veliGirisli).toBe(false);

    render(oge);
    expect(screen.getAllByText("Planı seç")).toHaveLength(3);
    expect(screen.queryByText("Seçili plan")).toBeNull();
  });

  it("çerez geçersizse veliGirisli=false geçirir (negatif)", async () => {
    cookiesMock.mockResolvedValue(sahteCerezKutusu("yanlis-deger"));

    const oge = await FiyatlarSayfasi();
    expect(oge.props.veliGirisli).toBe(false);

    render(oge);
    expect(screen.getAllByText("Planı seç")).toHaveLength(3);
    expect(screen.queryByText("Seçili plan")).toBeNull();
  });

  it("çerez geçerliyse veliGirisli=true geçirir ve kayıtlı plan 'Seçili plan' görünür", async () => {
    cookiesMock.mockResolvedValue(sahteCerezKutusu(VELI_CEREZ_DEGERI));

    const oge = await FiyatlarSayfasi();
    expect(oge.props.veliGirisli).toBe(true);

    render(oge);
    const aileYillikDugmesi = screen.getByRole("button", {
      name: "Aile Yıllık planını seç",
    });
    expect(aileYillikDugmesi.textContent).toBe("Seçili plan");
    expect(screen.getAllByText("Planı seç")).toHaveLength(2);
  });
});
