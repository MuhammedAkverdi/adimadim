import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnaSayfa from "@/app/page";
import FiyatlarSayfasi from "@/app/(site)/fiyatlar/page";
import OzetSayfasi from "@/app/(veli)/ozet/page";
import VeliSayfasi from "@/app/(veli)/veli/page";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import KutlamaSayfasi from "@/app/cocuk/bitti/page";
import { AKTIF_ODEV_STORAGE_KEY } from "@/components/parent";
import { OTURUMLAR_ANAHTARI } from "@/lib/session/oturum";
import type { Oturum } from "@/lib/types";
import matematikFixture from "../fixtures/matematik-bolme.json";

const pushMock = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const YASAKLI_TIBBI_IFADELER = [
  "teşhis eder",
  "tedavi",
  "iyileştirir",
  "dikkat eksikliği gösterdi",
] as const;

function yasakliIfadeleriBul(metin: string): string[] {
  const kucuk = metin.toLocaleLowerCase("tr-TR");
  return YASAKLI_TIBBI_IFADELER.filter((ifade) => kucuk.includes(ifade));
}

function dilKuraliniDogrula(container: HTMLElement, rota: string): void {
  const metin = container.textContent ?? "";
  expect(metin.trim().length).toBeGreaterThan(0);
  const bulunanlar = yasakliIfadeleriBul(metin);
  expect(
    bulunanlar,
    `${rota} sayfasında yasaklı tıbbi ifade bulundu: ${bulunanlar.join(", ")}`,
  ).toEqual([]);
}

function ornekOturumOlustur(simdi = Date.now()): Oturum {
  return {
    id: "dil-test-oturum",
    ders: "matematik",
    baslangic: simdi - 120_000,
    olaylar: [
      { tip: "kart_basladi", soru_id: "mat-bolme-1", zaman: simdi - 110_000 },
      {
        tip: "cevap_verildi",
        soru_id: "mat-bolme-1",
        dogru: true,
        zaman: simdi - 60_000,
      },
      { tip: "oturum_bitti", zaman: simdi - 1_000 },
    ],
  };
}

beforeEach(() => {
  pushMock.mockReset();
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Tıbbi iddia yasağı, sakin dil ve fiyatlar girdi yasağı", () => {
  it("tanıtım (/), /fiyatlar, /veli, /ozet, /cocuk, /cocuk/bitti sayfalarında yasaklı tıbbi ifade geçmez", async () => {
    const { container: anaContainer } = render(<AnaSayfa />);
    dilKuraliniDogrula(anaContainer, "/");
    cleanup();

    const { container: fiyatContainer } = render(await FiyatlarSayfasi());
    dilKuraliniDogrula(fiyatContainer, "/fiyatlar");
    cleanup();

    const { container: veliContainer } = render(<VeliSayfasi />);
    dilKuraliniDogrula(veliContainer, "/veli");
    expect(veliContainer.textContent).toContain("teşhis koymaz");
    cleanup();

    // /ozet hem boş hem dolu oturumla
    const { container: ozetBosContainer } = render(<OzetSayfasi />);
    dilKuraliniDogrula(ozetBosContainer, "/ozet (boş)");
    cleanup();

    window.localStorage.setItem(
      OTURUMLAR_ANAHTARI,
      JSON.stringify([ornekOturumOlustur()]),
    );
    const { container: ozetDoluContainer } = render(<OzetSayfasi />);
    dilKuraliniDogrula(ozetDoluContainer, "/ozet (dolu)");
    cleanup();

    window.localStorage.clear();
    // /cocuk hem ödev yokken hem aktif ödev varken
    const { container: cocukBosContainer } = render(<CocukKarsilamaSayfasi />);
    dilKuraliniDogrula(cocukBosContainer, "/cocuk (boş)");
    cleanup();

    window.localStorage.setItem(
      AKTIF_ODEV_STORAGE_KEY,
      JSON.stringify(matematikFixture),
    );
    const { container: cocukDoluContainer } = render(<CocukKarsilamaSayfasi />);
    dilKuraliniDogrula(cocukDoluContainer, "/cocuk (aktif ödev)");
    cleanup();

    // /cocuk/bitti hem oturum yokken hem tamamlanmış oturum varken
    window.localStorage.clear();
    const { container: bittiBosContainer } = render(<KutlamaSayfasi />);
    dilKuraliniDogrula(bittiBosContainer, "/cocuk/bitti (boş)");
    cleanup();

    window.localStorage.setItem(
      OTURUMLAR_ANAHTARI,
      JSON.stringify([ornekOturumOlustur()]),
    );
    const { container: bittiDoluContainer } = render(<KutlamaSayfasi />);
    dilKuraliniDogrula(bittiDoluContainer, "/cocuk/bitti (tamamlanan)");
  });

  it("/fiyatlar sayfasında ilk açılışta ve ödeme simülasyonu açıkken hiçbir input yoktur", async () => {
    const { container } = render(await FiyatlarSayfasi());
    expect(container.querySelectorAll("input")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Aile planını seç" }));
    expect(container.querySelectorAll("input")).toHaveLength(0);

    fireEvent.click(
      screen.getByRole("button", { name: "Aile Yıllık planını seç" }),
    );
    expect(container.querySelectorAll("input")).toHaveLength(0);
  });

  it("negatif: yasaklı tıbbi ifadeleri yakalar, olumsuz cümleyi serbest bırakır", () => {
    expect(yasakliIfadeleriBul("AdımAdım tıbbi teşhis koymaz.")).toEqual([]);
    expect(yasakliIfadeleriBul("Bu uygulama DEHB'i teşhis eder.")).toEqual([
      "teşhis eder",
    ]);
    expect(
      yasakliIfadeleriBul(
        "Dikkat eksikliği gösterdi; bu yöntem tedavi ve iyileştirir.",
      ),
    ).toEqual(["tedavi", "iyileştirir", "dikkat eksikliği gösterdi"]);
  });
});
