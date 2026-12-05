import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { SoruKarti } from "@/components/reading/SoruKarti";
import { ODAK_STORAGE_KEY } from "@/components/ui/useOdak";
import type { Odev, Soru } from "@/lib/types";

const KISA_GOVDE = "24 elmayı 4 çocuğa eşit paylaştırırsak her çocuğa kaç elma düşer?";
const UZUN_GOVDE_120_PLUS =
  "Okul bahçesindeki 3 farklı çiçek tarhının her birinde 18 kırmızı lale ve 12 sarı papatya vardır. Bahçıvan tüm çiçekleri 6 vazoya eşit dağıtırsa her vazoda kaç çiçek olur?";

function soruOlustur(govde: string): Soru {
  return {
    id: "soru-1",
    no: 1,
    tur: "islem",
    govde,
    kontrol: "otomatik",
    cevap_turu: "sayi",
    dogru_cevap: "6",
    mikro_adimlar: [
      {
        yonerge: "Önce toplam sayıyı kaç gruba böleceğini bul.",
        sokratik_ipuclari: ["Eşit paylaşım hangi işlemi gösterir?"],
      },
    ],
  };
}

function matematikOdeviOlustur(govde: string): Odev {
  return {
    surum: 1,
    ders: "matematik",
    sinif: 3,
    baslik: "Bölme Alıştırması",
    sorular: [soruOlustur(govde)],
  };
}

function odakModuAyarla(aktif: boolean): void {
  if (aktif) {
    document.documentElement.dataset.mod = "odak";
    window.localStorage.setItem(ODAK_STORAGE_KEY, "true");
  } else {
    delete document.documentElement.dataset.mod;
    window.localStorage.removeItem(ODAK_STORAGE_KEY);
  }
}

describe("Soru başlığı yazı boyutu (T63)", () => {
  beforeEach(() => {
    odakModuAyarla(false);
  });

  afterEach(() => {
    cleanup();
    odakModuAyarla(false);
  });

  it("SoruKarti normal modda kısa soruda yeni clamp sınıfını taşır, eski ve uzun kademeyi taşımaz", () => {
    expect(KISA_GOVDE.length).toBeLessThan(120);

    render(
      <SoruKarti
        soru={soruOlustur(KISA_GOVDE)}
        ders="turkce"
        demoModu
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    const baslik = screen.getByRole("heading", { level: 1 });
    expect(baslik.className).toContain("text-[clamp(1.6rem,5vh,2.75rem)]");
    expect(baslik.className).toContain(
      "[@media(max-height:700px)]:text-[clamp(1.4rem,4.2vh,2rem)]",
    );
    expect(baslik.className).not.toContain("text-[clamp(1.25rem,3.2vh,2rem)]");
    expect(baslik.className).not.toContain(
      "[@media(max-height:700px)]:text-[clamp(1.15rem,2.8vh,1.5rem)]",
    );
    expect(baslik.className).not.toContain(
      "text-[clamp(1.35rem,4.25vh,2.35rem)]",
    );
  });

  it("SoruKarti normal modda 120+ karakterli soruda küçük kademe sınıfını uygular", () => {
    expect(UZUN_GOVDE_120_PLUS.length).toBeGreaterThanOrEqual(120);

    render(
      <SoruKarti
        soru={soruOlustur(UZUN_GOVDE_120_PLUS)}
        ders="turkce"
        demoModu
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    const baslik = screen.getByRole("heading", { level: 1 });
    expect(baslik.className).toContain("text-[clamp(1.35rem,4.25vh,2.35rem)]");
    expect(baslik.className).toContain(
      "[@media(max-height:700px)]:text-[clamp(1.2rem,3.6vh,1.7rem)]",
    );
    expect(baslik.className).not.toContain("text-[clamp(1.6rem,5vh,2.75rem)]");
  });

  it("SoruKarti odak modunda kısa ve 120+ sorularda yeni clamp sınıflarını uygular", () => {
    odakModuAyarla(true);

    const { rerender } = render(
      <SoruKarti
        soru={soruOlustur(KISA_GOVDE)}
        ders="turkce"
        demoModu
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    const kisaBaslik = screen.getByRole("heading", { level: 1 });
    expect(kisaBaslik.className).toContain("text-[clamp(1.75rem,5.2vh,3rem)]");
    expect(kisaBaslik.className).toContain(
      "[@media(max-height:700px)]:text-[clamp(1.5rem,4.4vh,2.2rem)]",
    );
    expect(kisaBaslik.className).not.toContain(
      "text-[clamp(1.35rem,3.6vh,2.35rem)]",
    );
    expect(kisaBaslik.className).not.toContain(
      "text-[clamp(1.5rem,4.4vh,2.55rem)]",
    );

    rerender(
      <SoruKarti
        soru={soruOlustur(UZUN_GOVDE_120_PLUS)}
        ders="turkce"
        demoModu
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    const uzunBaslik = screen.getByRole("heading", { level: 1 });
    expect(uzunBaslik.className).toContain("text-[clamp(1.5rem,4.4vh,2.55rem)]");
    expect(uzunBaslik.className).toContain(
      "[@media(max-height:700px)]:text-[clamp(1.3rem,3.75vh,1.85rem)]",
    );
    expect(uzunBaslik.className).not.toContain(
      "text-[clamp(1.75rem,5.2vh,3rem)]",
    );
  });

  it("MatematikAkisi normal modda kısa ve 120+ sorularda yeni clamp sınıflarını uygular", () => {
    const { rerender } = render(
      <MatematikAkisi odev={matematikOdeviOlustur(KISA_GOVDE)} demoModu />,
    );

    const kisaBaslik = screen.getByRole("heading", { level: 1 });
    expect(kisaBaslik.className).toContain("text-[clamp(1.7rem,5.2vh,2.9rem)]");
    expect(kisaBaslik.className).toContain(
      "[@media(max-height:700px)]:text-[clamp(1.45rem,4.4vh,2.1rem)]",
    );
    expect(kisaBaslik.className).not.toContain(
      "text-[clamp(1.3rem,3.4vh,2.25rem)]",
    );
    expect(kisaBaslik.className).not.toContain(
      "text-[clamp(1.45rem,4.4vh,2.45rem)]",
    );

    rerender(
      <MatematikAkisi
        odev={matematikOdeviOlustur(UZUN_GOVDE_120_PLUS)}
        demoModu
      />,
    );

    const uzunBaslik = screen.getByRole("heading", { level: 1 });
    expect(uzunBaslik.className).toContain("text-[clamp(1.45rem,4.4vh,2.45rem)]");
    expect(uzunBaslik.className).toContain(
      "[@media(max-height:700px)]:text-[clamp(1.25rem,3.75vh,1.8rem)]",
    );
    expect(uzunBaslik.className).not.toContain(
      "text-[clamp(1.7rem,5.2vh,2.9rem)]",
    );
  });

  it("MatematikAkisi odak modunda kısa ve 120+ sorularda yeni clamp sınıflarını uygular", () => {
    odakModuAyarla(true);

    const { rerender } = render(
      <MatematikAkisi odev={matematikOdeviOlustur(KISA_GOVDE)} demoModu />,
    );

    const kisaBaslik = screen.getByRole("heading", { level: 1 });
    expect(kisaBaslik.className).toContain("text-[clamp(1.8rem,5.4vh,3.1rem)]");
    expect(kisaBaslik.className).toContain(
      "[@media(max-height:700px)]:text-[clamp(1.55rem,4.6vh,2.3rem)]",
    );
    expect(kisaBaslik.className).not.toContain(
      "text-[clamp(1.4rem,3.8vh,2.5rem)]",
    );
    expect(kisaBaslik.className).not.toContain(
      "text-[clamp(1.55rem,4.6vh,2.65rem)]",
    );

    rerender(
      <MatematikAkisi
        odev={matematikOdeviOlustur(UZUN_GOVDE_120_PLUS)}
        demoModu
      />,
    );

    const uzunBaslik = screen.getByRole("heading", { level: 1 });
    expect(uzunBaslik.className).toContain("text-[clamp(1.55rem,4.6vh,2.65rem)]");
    expect(uzunBaslik.className).toContain(
      "[@media(max-height:700px)]:text-[clamp(1.3rem,3.9vh,1.95rem)]",
    );
    expect(uzunBaslik.className).not.toContain(
      "text-[clamp(1.8rem,5.4vh,3.1rem)]",
    );
  });
});
