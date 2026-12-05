import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KartGezinme, MatematikAkisi } from "@/components/child";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { odevDogrula } from "@/lib/schema";
import * as sesIstemci from "@/lib/ses/istemci";
import type { Odev, OturumOlayi } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";
import demoTurkceJson from "../fixtures/turkce-okuma.json";

const matSonuc = odevDogrula(demoMatematikJson);
if (!matSonuc.ok) throw new Error("Demo matematik fixture geçersiz.");
const MAT_ODEV: Odev = matSonuc.odev;

const turkceSonuc = odevDogrula(demoTurkceJson);
if (!turkceSonuc.ok) throw new Error("Demo türkçe fixture geçersiz.");
const TURKCE_ODEV: Odev = turkceSonuc.odev;

const METINSIZ_ODEV: Odev = {
  ...TURKCE_ODEV,
  ders: "fen",
  metin: undefined,
};

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => true,
  };
});

beforeEach(() => {
  window.localStorage.clear();
  sesIstemci.sesIstemcisiniSifirla();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  sesIstemci.sesIstemcisiniSifirla();
  vi.restoreAllMocks();
});

describe("KartGezinme ikonları ve erişilebilirlik", () => {
  it("düğmelerde çizgi SVG ikon bulunur ve metinlerde emoji yer almaz", () => {
    render(
      <KartGezinme
        geriMumkun={true}
        ileriMumkun={true}
        onGeri={vi.fn()}
        onIleri={vi.fn()}
      />,
    );

    const anaSayfa = screen.getByRole("link", { name: "Ana sayfaya dön" });
    const geri = screen.getByRole("button", { name: "Önceki kart" });
    const ileri = screen.getByRole("button", { name: "Sonraki kart" });

    expect(anaSayfa.getAttribute("href")).toBe("/cocuk");

    const emojiRegex = /\p{Extended_Pictographic}/u;
    for (const oge of [anaSayfa, geri, ileri]) {
      const svg = oge.querySelector("svg");
      expect(svg).not.toBeNull();
      expect(svg?.getAttribute("aria-hidden")).toBe("true");
      expect(emojiRegex.test(oge.textContent ?? "")).toBe(false);
    }
  });
});

describe("MatematikAkisi kart gezinme", () => {
  it("ilk kartta Geri pasif, son kartta İleri pasif; İleri/Geri kart gövdesini değiştirir ve Ana sayfa /cocuk bağlantısı taşır", () => {
    const olaylar: OturumOlayi[] = [];
    render(
      <MatematikAkisi
        odev={MAT_ODEV}
        demoModu={true}
        onOlay={(o) => olaylar.push(o)}
      />,
    );

    const anaSayfa = screen.getByRole("link", { name: "Ana sayfaya dön" });
    expect(anaSayfa.getAttribute("href")).toBe("/cocuk");

    const geriBtn = screen.getByRole("button", {
      name: "Önceki kart",
    }) as HTMLButtonElement;
    const ileriBtn = screen.getByRole("button", {
      name: "Sonraki kart",
    }) as HTMLButtonElement;

    expect(geriBtn.disabled).toBe(true);
    expect(ileriBtn.disabled).toBe(false);
    expect(screen.getByText(MAT_ODEV.sorular[0].govde)).toBeTruthy();

    // 2. karta git
    fireEvent.click(ileriBtn);
    expect(screen.getByText(MAT_ODEV.sorular[1].govde)).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Önceki kart" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);

    // 1. karta geri dön
    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));
    expect(screen.getByText(MAT_ODEV.sorular[0].govde)).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Önceki kart" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);

    // Son karta kadar ilerle (mola tetiklenmez)
    for (let i = 0; i < MAT_ODEV.sorular.length - 1; i++) {
      fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    }
    expect(
      screen.getByText(MAT_ODEV.sorular[MAT_ODEV.sorular.length - 1].govde),
    ).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: "Sonraki kart",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(olaylar.some((o) => o.tip === "mola_basladi")).toBe(false);
    expect(olaylar.some((o) => o.tip === "oturum_bitti")).toBe(false);
  });

  it("mola ekranında gezinme çubuğu gizlidir (negatif)", () => {
    render(
      <MatematikAkisi
        odev={MAT_ODEV}
        baslangicSoruIndeks={2}
        demoModu={true}
      />,
    );

    // 3. soruyu doğru yanıtla ve sonraki karta geç -> mola
    const soru3 = MAT_ODEV.sorular[2];
    fireEvent.change(screen.getByRole("textbox", { name: /cevab/i }), {
      target: { value: soru3.dogru_cevap ?? "" },
    });
    fireEvent.click(screen.getByRole("button", { name: /kontrol et/i }));
    fireEvent.click(screen.getByRole("button", { name: /sonraki soru/i }));

    expect(screen.getByText("Mola zamanı!")).toBeTruthy();
    expect(
      screen.queryByRole("navigation", { name: "Kart gezinme" }),
    ).toBeNull();
  });
});

describe("TurkceAkisi kart gezinme", () => {
  it("okuma aşamasında çubuk yoktur; soru aşamasında İleri/Geri soru değiştirir ve 1. soruda Geri okumaya döner", () => {
    render(<TurkceAkisi odev={TURKCE_ODEV} />);

    // Okuma aşamasında çubuk gizli
    expect(
      screen.queryByRole("navigation", { name: "Kart gezinme" }),
    ).toBeNull();

    // Sorulara geç
    fireEvent.click(
      screen.getByRole("button", { name: "Okudum, sorulara geç" }),
    );
    expect(
      screen.getByRole("navigation", { name: "Kart gezinme" }),
    ).toBeTruthy();
    expect(screen.getByText(TURKCE_ODEV.sorular[0].govde)).toBeTruthy();

    // İleri -> 2. soru
    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    expect(screen.getByText(TURKCE_ODEV.sorular[1].govde)).toBeTruthy();

    // Geri -> 1. soru
    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));
    expect(screen.getByText(TURKCE_ODEV.sorular[0].govde)).toBeTruthy();

    // 1. soruda metin olduğu için Geri etkin ve okumaya döner
    const geriBtn = screen.getByRole("button", {
      name: "Önceki kart",
    }) as HTMLButtonElement;
    expect(geriBtn.disabled).toBe(false);
    fireEvent.click(geriBtn);
    expect(
      screen.getByRole("button", { name: "Okudum, sorulara geç" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("navigation", { name: "Kart gezinme" }),
    ).toBeNull();
  });

  it("metinsiz ödevde ilk soruda Geri pasiftir ve son soruda İleri pasiftir", () => {
    render(<TurkceAkisi odev={METINSIZ_ODEV} />);

    expect(
      (screen.getByRole("button", { name: "Önceki kart" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (
        screen.getByRole("button", {
          name: "Sonraki kart",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);

    for (let i = 0; i < METINSIZ_ODEV.sorular.length - 1; i++) {
      fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    }
    expect(
      (
        screen.getByRole("button", {
          name: "Sonraki kart",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(screen.queryByText("Mola zamanı!")).toBeNull();
  });
});
