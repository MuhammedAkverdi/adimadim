import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { TasmaSolmasi } from "@/components/child/TasmaSolmasi";
import { SoruKarti } from "@/components/reading/SoruKarti";
import type { Odev, Soru } from "@/lib/types";

afterEach(() => {
  cleanup();
});

const TABLOLU_TURKCE_SORU: Soru = {
  id: "t75-turkce-1",
  no: 1,
  tur: "coktan_secmeli",
  govde: "Verilen sözcükler eş anlamlılarıyla eşleştirildiğinde hangi şekil oluşur?",
  tablo: {
    satirlar: [
      ["sebep", "cevap"],
      ["doğa", "tabiat"],
      ["yanıt", "neden"],
    ],
  },
  secenekler: [
    { harf: "A", metin: "Çapraz şekil" },
    { harf: "B", metin: "Düz çizgiler" },
    { harf: "C", metin: "Üçgen şekil" },
  ],
  kontrol: "otomatik",
  cevap_turu: "secenek",
  dogru_cevap: "A",
  mikro_adimlar: [
    {
      yonerge: "İlk satırdaki sözcüğün eş anlamlısını bul.",
      sokratik_ipuclari: ["Sebep sözcüğü ile aynı anlama gelen sözcük hangisi?"],
    },
  ],
};

const KISA_TURKCE_METIN_SORU: Soru = {
  id: "t75-turkce-2",
  no: 2,
  tur: "bosluk_doldurma",
  govde: "Kitabın eş anlamlısı nedir?",
  kontrol: "otomatik",
  cevap_turu: "metin",
  dogru_cevap: "eser",
  mikro_adimlar: [
    {
      yonerge: "Aynı anlama gelen sözcüğü düşün.",
      sokratik_ipuclari: ["Yazarların ortaya koyduğu çalışmaya ne denir?"],
    },
  ],
};

const TABLOLU_MATEMATIK_ODEV: Odev = {
  surum: 1,
  ders: "matematik",
  sinif: 3,
  baslik: "Tablolu Matematik",
  sorular: [
    {
      id: "t75-mat-1",
      no: 1,
      tur: "coktan_secmeli",
      govde: "Tabloya göre en çok hangi meyve satılmıştır?",
      tablo: {
        baslik_satiri: true,
        satirlar: [
          ["Meyve", "Adet"],
          ["Elma", "12"],
          ["Armut", "8"],
          ["Muz", "15"],
        ],
      },
      secenekler: [
        { harf: "A", metin: "Elma" },
        { harf: "B", metin: "Armut" },
        { harf: "C", metin: "Muz" },
      ],
      kontrol: "otomatik",
      cevap_turu: "secenek",
      dogru_cevap: "C",
      mikro_adimlar: [
        {
          yonerge: "Adet sütunundaki en büyük sayıyı bul.",
          sokratik_ipuclari: ["12, 8 ve 15 sayılarından hangisi en büyük?"],
        },
      ],
    },
  ],
};

const KISA_MATEMATIK_ODEV: Odev = {
  surum: 1,
  ders: "matematik",
  sinif: 3,
  baslik: "Kısa İşlem",
  sorular: [
    {
      id: "t75-mat-2",
      no: 1,
      tur: "islem",
      govde: "14 + 5 kaç eder?",
      kontrol: "otomatik",
      cevap_turu: "sayi",
      dogru_cevap: "19",
      mikro_adimlar: [
        {
          yonerge: "Birlikleri topla.",
          sokratik_ipuclari: ["4 ile 5'i toplarsan kaç olur?"],
        },
      ],
    },
  ],
};

function olcuTanimla(
  el: HTMLElement,
  {
    scrollHeight,
    clientHeight,
    scrollTop = 0,
  }: { scrollHeight: number; clientHeight: number; scrollTop?: number },
) {
  Object.defineProperty(el, "scrollHeight", {
    configurable: true,
    value: scrollHeight,
  });
  Object.defineProperty(el, "clientHeight", {
    configurable: true,
    value: clientHeight,
  });
  Object.defineProperty(el, "scrollTop", {
    configurable: true,
    writable: true,
    value: scrollTop,
  });
}

describe("T75: Soru alanı kendi içinde kayar ve taşma solması gösterir", () => {
  it("Türkçe tablolu soruda soru-metni-alani overflow-y-auto taşır ve seçenek boyutları korunur", () => {
    render(
      <SoruKarti
        soru={TABLOLU_TURKCE_SORU}
        ders="turkce"
        demoModu={true}
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    const alan = screen.getByTestId("soru-metni-alani");
    expect(alan.getAttribute("data-uzun-soru")).toBe("false");
    expect(alan.className).toContain("min-h-0");
    expect(alan.className).toContain("shrink");
    expect(alan.className).toContain("overflow-y-auto");
    expect(screen.getByTestId("soru-tablo-kapsayici")).toBeTruthy();

    const secenekBtn = screen.getByRole("button", { name: /Çapraz şekil/i });
    expect(secenekBtn.className).toContain("min-h-[46px]");
  });

  it("Matematik tablolu soruda soru-metni-alani overflow-y-auto taşır ve seçenek boyutları korunur", () => {
    render(
      <MatematikAkisi odev={TABLOLU_MATEMATIK_ODEV} demoModu={true} />,
    );

    const alan = screen.getByTestId("soru-metni-alani");
    expect(alan.getAttribute("data-uzun-soru")).toBe("false");
    expect(alan.className).toContain("min-h-0");
    expect(alan.className).toContain("shrink");
    expect(alan.className).toContain("overflow-y-auto");
    expect(screen.getByTestId("soru-tablo-kapsayici")).toBeTruthy();

    const secenekBtn = screen.getByRole("button", { name: /Muz/i });
    expect(secenekBtn.className).toContain("min-h-[52px]");
    expect(screen.getByRole("button", { name: /Kontrol et/i })).toBeTruthy();
  });

  it("kısa metinli tablosuz Türkçe ve Matematik sorularında da overflow-y-auto ve !h-[76px] korunur", () => {
    const { unmount } = render(
      <SoruKarti
        soru={KISA_TURKCE_METIN_SORU}
        ders="turkce"
        demoModu={true}
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    const turkceAlan = screen.getByTestId("soru-metni-alani");
    expect(turkceAlan.getAttribute("data-uzun-soru")).toBe("false");
    expect(turkceAlan.className).toContain("overflow-y-auto");
    expect(screen.getByLabelText("Cevabın").className).toContain("!h-[76px]");
    expect(screen.getByRole("button", { name: /Kontrol et/i })).toBeTruthy();

    unmount();

    render(<MatematikAkisi odev={KISA_MATEMATIK_ODEV} demoModu={true} />);

    const matAlan = screen.getByTestId("soru-metni-alani");
    expect(matAlan.getAttribute("data-uzun-soru")).toBe("false");
    expect(matAlan.className).toContain("overflow-y-auto");
    expect(screen.getByLabelText("Cevabın").className).toContain("!h-[76px]");
    expect(screen.getByRole("button", { name: /Kontrol et/i })).toBeTruthy();
  });

  it("taşma varken alt solma görünür, sona kaydırınca kaybolur, taşma yokken hiç görünmez", () => {
    render(
      <TasmaSolmasi uzunSoru={false} sifirlamaAnahtari="s1">
        <p>Taşan içerik</p>
      </TasmaSolmasi>,
    );

    const alan = screen.getByTestId("soru-metni-alani");

    // Negatif: taşma yokken solma yok
    olcuTanimla(alan, { scrollHeight: 180, clientHeight: 200, scrollTop: 0 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(screen.queryByTestId("soru-tasma-solmasi")).toBeNull();

    // Taşma varken solma var, animasyonsuz ve pointer-events-none
    olcuTanimla(alan, { scrollHeight: 420, clientHeight: 200, scrollTop: 0 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    const solma = screen.getByTestId("soru-tasma-solmasi");
    expect(solma).toBeTruthy();
    expect(solma.getAttribute("aria-hidden")).toBe("true");
    expect(solma.className).toContain("pointer-events-none");
    expect(solma.className).toContain("bg-gradient-to-t");
    expect(solma.className).toContain("from-kart");
    expect(solma.className).not.toMatch(/animate-|transition/);

    // Sona kaydırınca solma kaybolur
    alan.scrollTop = 220;
    fireEvent.scroll(alan);
    expect(screen.queryByTestId("soru-tasma-solmasi")).toBeNull();

    // Yukarı kaydırınca tekrar görünür
    alan.scrollTop = 60;
    fireEvent.scroll(alan);
    expect(screen.getByTestId("soru-tasma-solmasi")).toBeTruthy();
  });
});
