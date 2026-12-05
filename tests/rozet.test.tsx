import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GuvenlikRozeti } from "@/components/parent/GuvenlikRozeti";
import type { Odev } from "@/lib/types";

afterEach(() => {
  cleanup();
});

const ucSoruDokuzIpucuOdev: Odev = {
  surum: 1,
  ders: "matematik",
  sinif: 3,
  baslik: "Üç Soruluk Deneme",
  sorular: [
    {
      id: "s1",
      no: 1,
      tur: "islem",
      govde: "12 ÷ 3 = ?",
      kontrol: "otomatik",
      cevap_turu: "sayi",
      dogru_cevap: "4",
      mikro_adimlar: [
        {
          yonerge: "Üçer ritmik say.",
          sokratik_ipuclari: ["İpucu 1", "İpucu 2", "İpucu 3"],
        },
      ],
    },
    {
      id: "s2",
      no: 2,
      tur: "islem",
      govde: "15 ÷ 3 = ?",
      kontrol: "otomatik",
      cevap_turu: "sayi",
      dogru_cevap: "5",
      mikro_adimlar: [
        {
          yonerge: "Üçer ritmik say.",
          sokratik_ipuclari: ["İpucu 4", "İpucu 5", "İpucu 6"],
        },
      ],
    },
    {
      id: "s3",
      no: 3,
      tur: "islem",
      govde: "18 ÷ 3 = ?",
      kontrol: "otomatik",
      cevap_turu: "sayi",
      dogru_cevap: "6",
      mikro_adimlar: [
        {
          yonerge: "Üçer ritmik say.",
          sokratik_ipuclari: ["İpucu 7", "İpucu 8", "İpucu 9"],
        },
      ],
    },
  ],
};

describe("GuvenlikRozeti", () => {
  it("3 soru ve toplam 9 ipucu fixture'ından doğru sayıları gösterir", () => {
    const { container } = render(<GuvenlikRozeti odev={ucSoruDokuzIpucuOdev} />);

    expect(container.querySelector("details")).not.toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
    expect(
      screen.getByText("Cevap Kalkanı: ipuçları cevabı vermez"),
    ).toBeTruthy();
    expect(screen.getByText("3 soru şemadan geçti")).toBeTruthy();
    expect(
      screen.getByText("9 ipucu cevap sızıntısına karşı kodla denetlendi"),
    ).toBeTruthy();
    expect(screen.getByText("0 sızıntı")).toBeTruthy();
    expect(screen.getByText("Fotoğraf sunucuda saklanmadı")).toBeTruthy();
  });

  it("negatif: atlanan soru 0 iken çıkarıldı satırı görünmez", () => {
    render(<GuvenlikRozeti odev={ucSoruDokuzIpucuOdev} atlananSoruSayisi={0} />);

    expect(screen.queryByText(/çıkarıldı/i)).toBeNull();
  });

  it("atlanan soru 2 iken çıkarıldı satırı görünür", () => {
    render(<GuvenlikRozeti odev={ucSoruDokuzIpucuOdev} atlananSoruSayisi={2} />);

    expect(
      screen.getByText("2 soru güvenli olmadığı için çıkarıldı"),
    ).toBeTruthy();
  });
});
