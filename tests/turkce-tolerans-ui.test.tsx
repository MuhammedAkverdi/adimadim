import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { SoruKarti } from "@/components/reading/SoruKarti";
import type { Odev, Soru } from "@/lib/types";

const SICAK_SOGUK_SORUSU: Soru = {
  id: "tr-t53-1",
  no: 1,
  tur: "bosluk_doldurma",
  govde: "Zıt anlamlı iki sözcük yaz.",
  kontrol: "otomatik",
  cevap_turu: "metin",
  dogru_cevap: "sıcak soğuk",
  mikro_adimlar: [
    {
      yonerge: "İki zıt anlamlı sözcüğü boşlukla ayırarak yaz.",
      sokratik_ipuclari: ["Hava durumunu anlatan iki zıt sözcük düşün."],
    },
  ],
};

const MAT_METIN_ODEV: Odev = {
  surum: 1,
  baslik: "Geometrik Şekiller",
  ders: "matematik",
  sinif: 3,
  sorular: [
    {
      id: "mat-t53-1",
      no: 1,
      tur: "bosluk_doldurma",
      govde: "Üç kenarı olan şeklin adı nedir?",
      kontrol: "otomatik",
      cevap_turu: "metin",
      dogru_cevap: "üçgen",
      mikro_adimlar: [
        {
          yonerge: "Kenar sayısına göre şeklin adını düşün.",
          sokratik_ipuclari: ["Üç kenarı ve üç köşesi olan şekil hangisidir?"],
        },
      ],
    },
  ],
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("T53 UI — SoruKarti Türkçe harf toleransı", () => {
  it("harfsiz doğru cevapta doğru geri bildirimi ve sakin Doğru yazılışı satırını gösterir", () => {
    render(
      <SoruKarti
        soru={SICAK_SOGUK_SORUSU}
        ders="turkce"
        sonSoruMu={true}
        onSonraki={() => {}}
      />,
    );

    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, { target: { value: "sicak soguk" } });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    const durum = screen.getByRole("status");
    expect(durum.textContent).toContain("Harika! Doğru yaptın.");
    expect(durum.textContent).toContain("Doğru yazılışı: sıcak soğuk");
    expect(durum.textContent?.toLocaleLowerCase("tr-TR")).not.toContain("yanlış");
    expect(durum.textContent?.toLocaleLowerCase("tr-TR")).not.toContain("uyarı");
    expect(durum.textContent).not.toContain("Bir daha bakalım");
  });

  it("birebir doğru cevapta Doğru yazılışı satırını göstermez (negatif)", () => {
    render(
      <SoruKarti
        soru={SICAK_SOGUK_SORUSU}
        ders="turkce"
        sonSoruMu={true}
        onSonraki={() => {}}
      />,
    );

    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, { target: { value: "sıcak soğuk" } });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    const durum = screen.getByRole("status");
    expect(durum.textContent).toContain("Harika! Doğru yaptın.");
    expect(durum.textContent).not.toContain("Doğru yazılışı:");
  });

  it("yanlış cevapta doğru cevabı DOM'da göstermez (negatif)", () => {
    const { container } = render(
      <SoruKarti
        soru={SICAK_SOGUK_SORUSU}
        ders="turkce"
        sonSoruMu={true}
        onSonraki={() => {}}
      />,
    );

    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, { target: { value: "sicek" } });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    expect(screen.getByRole("status").textContent).toContain("Bir daha bakalım.");
    expect(container.textContent).not.toContain("sıcak soğuk");
    expect(container.textContent).not.toContain("Doğru yazılışı:");
  });
});

describe("T53 UI — MatematikAkisi metin cevaplı soru Türkçe harf toleransı", () => {
  it("harfsiz doğru cevapta Harika! altında Doğru yazılışı satırını gösterir", () => {
    render(<MatematikAkisi odev={MAT_METIN_ODEV} />);

    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, { target: { value: "ucgen" } });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    const durum = screen.getByRole("status");
    expect(durum.textContent).toContain("Harika!");
    expect(durum.textContent).toContain("Doğru yazılışı: üçgen");
    expect(durum.textContent?.toLocaleLowerCase("tr-TR")).not.toContain("yanlış");
    expect(durum.textContent?.toLocaleLowerCase("tr-TR")).not.toContain("uyarı");
  });

  it("birebir doğru cevapta Doğru yazılışı satırını göstermez (negatif)", () => {
    render(<MatematikAkisi odev={MAT_METIN_ODEV} />);

    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, { target: { value: "üçgen" } });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    const durum = screen.getByRole("status");
    expect(durum.textContent).toContain("Harika!");
    expect(durum.textContent).not.toContain("Doğru yazılışı:");
  });

  it("yanlış cevapta doğru cevabı DOM'da göstermez (negatif)", () => {
    const { container } = render(<MatematikAkisi odev={MAT_METIN_ODEV} />);

    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, { target: { value: "kare" } });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    expect(container.textContent).not.toContain("üçgen");
    expect(container.textContent).not.toContain("Doğru yazılışı:");
  });
});
