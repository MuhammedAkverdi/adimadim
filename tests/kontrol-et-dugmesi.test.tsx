import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { SoruKarti } from "@/components/reading/SoruKarti";
import { Button } from "@/components/ui";
import type { Odev, Soru } from "@/lib/types";

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof import("motion/react")>(
    "motion/react",
  );
  return {
    ...actual,
    useReducedMotion: () => true,
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const ORNEK_MATEMATIK_OTOMATIK: Soru = {
  id: "mat-1",
  no: 1,
  tur: "islem",
  govde: "24 elmayı 4 arkadaşa eşit paylaşırsak her birine kaç elma düşer?",
  kontrol: "otomatik",
  cevap_turu: "sayi",
  dogru_cevap: "6",
  mikro_adimlar: [
    {
      yonerge: "24'ü 4 eş gruba böl.",
      sokratik_ipuclari: ["4'er 4'er 24'e kadar sayabilirsin."],
    },
  ],
};

const ORNEK_MATEMATIK_KENDIN: Soru = {
  id: "mat-2",
  no: 2,
  tur: "acik_uclu",
  govde: "Defterine bir eş paylaşım örneği yaz.",
  kontrol: "kendin_isaretle",
  cevap_turu: "metin",
  mikro_adimlar: [
    {
      yonerge: "Toplam sayıyı ve grup sayısını seç.",
      sokratik_ipuclari: ["Önce elindeki toplam nesneyi belirle."],
    },
  ],
};

const ORNEK_MATEMATIK_SECENEK: Soru = {
  id: "mat-3",
  no: 3,
  tur: "coktan_secmeli",
  govde: "18 ÷ 3 işleminin sonucu hangisidir?",
  secenekler: [
    { harf: "A", metin: "5" },
    { harf: "B", metin: "6" },
    { harf: "C", metin: "7" },
  ],
  kontrol: "otomatik",
  cevap_turu: "secenek",
  dogru_cevap: "B",
  mikro_adimlar: [
    {
      yonerge: "3'er 3'er 18'e kadar say.",
      sokratik_ipuclari: ["Kaç tane 3 olduğunu bul."],
    },
  ],
};

const ORNEK_TURKCE_OTOMATIK: Soru = {
  id: "tr-1",
  no: 1,
  tur: "bosluk_doldurma",
  govde: "Cümledeki boşluğa uygun sözcüğü yaz.",
  kontrol: "otomatik",
  cevap_turu: "metin",
  dogru_cevap: "kitap",
  mikro_adimlar: [
    {
      yonerge: "Cümleyi dikkatle oku.",
      sokratik_ipuclari: ["Okunan bir nesne düşün."],
    },
  ],
};

const ORNEK_TURKCE_KENDIN: Soru = {
  id: "tr-2",
  no: 2,
  tur: "acik_uclu",
  govde: "Metnin ana fikrini kendi cümlenle yaz.",
  kontrol: "kendin_isaretle",
  cevap_turu: "metin",
  mikro_adimlar: [
    {
      yonerge: "Metnin ne anlattığını kısaca düşün.",
      sokratik_ipuclari: ["Yazar bize ne öğretmek istiyor?"],
    },
  ],
};

function odevOlustur(soru: Soru): Odev {
  return {
    surum: 1,
    ders: "matematik",
    sinif: 3,
    baslik: "Test Ödevi",
    sorular: [soru],
  };
}

function kontrolEtSiniflariniDogrula(buton: HTMLElement) {
  const siniflar = buton.className.split(/\s+/).filter(Boolean);

  // Temel eski boyutlar korunur
  expect(siniflar).toContain("min-h-[76px]");
  expect(siniflar).toContain("text-[26px]");

  // Negatif: min-h-[76px] ile çakışan başka temel veya genişlik-breakpoint min-h-[...] sınıfı yok
  const cakisanMinH = siniflar.filter(
    (s) =>
      s !== "min-h-[76px]" &&
      !s.startsWith("[@media(max-height:700px)]:") &&
      /(^|:)!?min-h-\[/.test(s),
  );
  expect(cakisanMinH).toEqual([]);

  // Negatif: text-[26px] ile çakışan text-[19px]/[23px]/[20px] sınıfları yok
  const cakisanText = siniflar.filter(
    (s) =>
      !s.startsWith("[@media(max-height:700px)]:") &&
      /(^|:)!?text-\[(19|20|22|23)px\]/.test(s),
  );
  expect(cakisanText).toEqual([]);

  // Kısa ekran küçülmesi yalnız max-height:700px altında uygulanır
  expect(siniflar).toContain("[@media(max-height:700px)]:min-h-[60px]");
  expect(siniflar).toContain("[@media(max-height:700px)]:text-[22px]");
}

function cevapKutusuYukseklikDogrula(kutu: HTMLElement, buton: HTMLElement) {
  const kutuSiniflar = kutu.className.split(/\s+/).filter(Boolean);
  const butonSiniflar = buton.className.split(/\s+/).filter(Boolean);

  // Cevap kutusu ve düğme aynı yükseklik değerlerini (76px ve kısa ekranda 60px) paylaşır
  expect(butonSiniflar).toContain("min-h-[76px]");
  expect(kutuSiniflar).toContain("!h-[76px]");
  expect(butonSiniflar).toContain("[@media(max-height:700px)]:min-h-[60px]");
  expect(kutuSiniflar).toContain("[@media(max-height:700px)]:!h-[60px]");

  // Negatif: eski hizasız 64px / 52px yükseklik sınıfları kalmadı
  expect(kutuSiniflar).not.toContain("sm:h-[64px]");
  expect(kutuSiniflar).not.toContain("h-[52px]");
  expect(kutuSiniflar).not.toContain("[@media(max-height:760px)]:h-[52px]");
}

describe("Button boyut propu ve regresyon", () => {
  it("boyut verilmeden eski sınıfları aynen üretir", () => {
    render(
      <Button varyant="ana" ikon="/ikon/onay.svg">
        Devam et
      </Button>,
    );

    const btn = screen.getByRole("button", { name: "Devam et" });
    const siniflar = btn.className.split(/\s+/);
    expect(siniflar).toContain("min-h-[76px]");
    expect(siniflar).toContain("text-[26px]");
    expect(siniflar).toContain("rounded-[30px]");
    expect(siniflar).toContain("pl-4");
    expect(siniflar).toContain("pr-8");
    expect(btn.className).not.toContain("[@media(max-height:700px)]");

    const rozet = btn.querySelector("span");
    expect(rozet?.className).toContain("h-12 w-12");
    expect(rozet?.className).not.toContain("[@media(max-height:700px)]");
  });

  it("boyut='kisa-ekran' rozeti ve ikonu max-height:700px altında orantılı küçültür", () => {
    render(
      <Button varyant="ana" boyut="kisa-ekran" ikon="/ikon/onay.svg">
        Kontrol et
      </Button>,
    );

    const btn = screen.getByRole("button", { name: "Kontrol et" });
    kontrolEtSiniflariniDogrula(btn);

    const rozet = btn.querySelector("span");
    expect(rozet?.className).toContain("h-12 w-12");
    expect(rozet?.className).toContain("[@media(max-height:700px)]:h-9");
    expect(rozet?.className).toContain("[@media(max-height:700px)]:w-9");

    const img = btn.querySelector("img");
    expect(img?.className).toContain("h-7 w-7");
    expect(img?.className).toContain("[@media(max-height:700px)]:h-5");
    expect(img?.className).toContain("[@media(max-height:700px)]:w-5");
  });
});

describe("MatematikAkisi Kontrol et düğmesi ve cevap kutusu", () => {
  it("otomatik soruda çakışan sınıf yoktur ve cevap kutusu düğme yüksekliğiyle eşleşir", () => {
    render(<MatematikAkisi odev={odevOlustur(ORNEK_MATEMATIK_OTOMATIK)} demoModu />);

    const buton = screen.getByRole("button", { name: "Kontrol et" });
    const kutu = screen.getByRole("textbox", { name: "Cevabın" });

    kontrolEtSiniflariniDogrula(buton);
    cevapKutusuYukseklikDogrula(kutu, buton);
  });

  it("kendin_isaretle soruda çakışan sınıf yoktur ve cevap kutusu düğme yüksekliğiyle eşleşir", () => {
    render(<MatematikAkisi odev={odevOlustur(ORNEK_MATEMATIK_KENDIN)} demoModu />);

    const buton = screen.getByRole("button", { name: "Kontrol et" });
    const kutu = screen.getByRole("textbox", { name: "Cevabın" });

    kontrolEtSiniflariniDogrula(buton);
    cevapKutusuYukseklikDogrula(kutu, buton);
  });

  it("çoktan seçmeli soruda Kontrol et düğmesinde çakışan boyut sınıfı yoktur", () => {
    render(<MatematikAkisi odev={odevOlustur(ORNEK_MATEMATIK_SECENEK)} demoModu />);

    const buton = screen.getByRole("button", { name: "Kontrol et" });
    kontrolEtSiniflariniDogrula(buton);
  });
});

describe("SoruKarti Kontrol et düğmesi ve cevap kutusu", () => {
  it("otomatik soruda çakışan sınıf yoktur ve cevap kutusu düğme yüksekliğiyle eşleşir", () => {
    render(
      <SoruKarti
        soru={ORNEK_TURKCE_OTOMATIK}
        ders="turkce"
        demoModu
        sonSoruMu={false}
        onSonraki={vi.fn()}
      />,
    );

    const buton = screen.getByRole("button", { name: "Kontrol et" });
    const kutu = screen.getByRole("textbox", { name: "Cevabın" });

    kontrolEtSiniflariniDogrula(buton);
    cevapKutusuYukseklikDogrula(kutu, buton);
  });

  it("kendin_isaretle soruda çakışan sınıf yoktur ve cevap kutusu düğme yüksekliğiyle eşleşir", () => {
    render(
      <SoruKarti
        soru={ORNEK_TURKCE_KENDIN}
        ders="turkce"
        demoModu
        sonSoruMu={false}
        onSonraki={vi.fn()}
      />,
    );

    const buton = screen.getByRole("button", { name: "Kontrol et" });
    const kutu = screen.getByRole("textbox", { name: "Cevabın" });

    kontrolEtSiniflariniDogrula(buton);
    cevapKutusuYukseklikDogrula(kutu, buton);
  });
});
