import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { akisBaslat, akisReducer } from "@/lib/check";
import { aktifOturum } from "@/lib/session/oturum";
import type { Odev, OturumOlayi } from "@/lib/types";

const TURKCE_ODEV: Odev = {
  surum: 1,
  ders: "turkce",
  sinif: 3,
  baslik: "Hafta Sonu Gezisi",
  sorular: [
    {
      id: "tur-1",
      no: 1,
      tur: "okuma_anlama",
      govde: "Zeynep dedesinin bahçesine hangi gün gitti?",
      cevap_turu: "metin",
      dogru_cevap: "cumartesi",
      kontrol: "otomatik",
      mikro_adimlar: [
        {
          yonerge: "İlk cümlede geçen günü bul.",
          sokratik_ipuclari: ["Hafta sonu günlerinden biri."],
        },
      ],
    },
    {
      id: "tur-2",
      no: 2,
      tur: "okuma_anlama",
      govde: "Bahçede hangi meyveyi topladılar?",
      cevap_turu: "metin",
      dogru_cevap: "çilek",
      kontrol: "otomatik",
      mikro_adimlar: [
        {
          yonerge: "Metindeki kırmızı meyveyi bul.",
          sokratik_ipuclari: ["Küçük kırmızı bir meyve."],
        },
      ],
    },
    {
      id: "tur-3",
      no: 3,
      tur: "okuma_anlama",
      govde: "Zeynep'in köpeğinin adı nedir?",
      cevap_turu: "metin",
      dogru_cevap: "pamuk",
      kontrol: "otomatik",
      mikro_adimlar: [
        {
          yonerge: "Son paragrafta köpeğin adını bul.",
          sokratik_ipuclari: ["Beyaz yumuşak bir şeyle aynı ad."],
        },
      ],
    },
  ],
};

const MATEMATIK_ODEV: Odev = {
  surum: 1,
  ders: "matematik",
  sinif: 3,
  baslik: "Kalansız Bölme",
  sorular: [
    {
      id: "mat-1",
      no: 1,
      tur: "islem",
      govde: "12 elmayı 2 sepete eşit paylaştırırsak her sepette kaç elma olur?",
      cevap_turu: "sayi",
      dogru_cevap: "6",
      kontrol: "otomatik",
      mikro_adimlar: [
        {
          yonerge: "12'yi 2 eşit gruba ayır.",
          sokratik_ipuclari: ["2 ile neyi çarparsan 12 olur?"],
        },
      ],
    },
    {
      id: "mat-2",
      no: 2,
      tur: "islem",
      govde: "15 kalemi 3 kutuya eşit koyarsak her kutuda kaç kalem olur?",
      cevap_turu: "sayi",
      dogru_cevap: "5",
      kontrol: "otomatik",
      mikro_adimlar: [
        {
          yonerge: "15'i 3'e böl.",
          sokratik_ipuclari: ["3'er 3'er 15'e kadar say."],
        },
      ],
    },
    {
      id: "mat-3",
      no: 3,
      tur: "islem",
      govde: "20 cevizi 4 çocuğa eşit verirsek her çocuğa kaç ceviz düşer?",
      cevap_turu: "sayi",
      dogru_cevap: "5",
      kontrol: "otomatik",
      mikro_adimlar: [
        {
          yonerge: "20'yi 4 eşit parçaya böl.",
          sokratik_ipuclari: ["4 ile neyi çarparsan 20 olur?"],
        },
      ],
    },
  ],
};

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("akisReducer KARTA_GIT çözülen soru davranışı", () => {
  it("çözülen indekse dönünce asama dogru olur ve tamamlananSoruSayisi değişmez", () => {
    let durum = akisBaslat(MATEMATIK_ODEV.sorular);
    durum = akisReducer(durum, {
      tip: "CEVAP_SONUCU",
      sonuc: "dogru",
      cevapTuru: "sayi",
    });
    expect(durum.tamamlananSoruSayisi).toBe(1);
    expect(durum.cozulenSoruIndeksleri).toEqual([0]);

    durum = akisReducer(durum, { tip: "SONRAKI_KART" });
    expect(durum.soruIndeks).toBe(1);
    expect(durum.asama).toBe("kart");

    const donus = akisReducer(durum, { tip: "KARTA_GIT", indeks: 0 });
    expect(donus.soruIndeks).toBe(0);
    expect(donus.asama).toBe("dogru");
    expect(donus.sonrakiMumkun).toBe(true);
    expect(donus.geriBildirimMesaji).toBe("Harika!");
    expect(donus.tamamlananSoruSayisi).toBe(1);
    expect(donus.cozulenSoruIndeksleri).toEqual([0]);
  });

  it("çözülmemiş indekse gidince temiz kart açılır (regresyon)", () => {
    let durum = akisBaslat(MATEMATIK_ODEV.sorular);
    durum = akisReducer(durum, {
      tip: "CEVAP_SONUCU",
      sonuc: "dogru",
      cevapTuru: "sayi",
    });
    const ileri = akisReducer(durum, { tip: "KARTA_GIT", indeks: 2 });
    expect(ileri.soruIndeks).toBe(2);
    expect(ileri.asama).toBe("kart");
    expect(ileri.sonrakiMumkun).toBe(false);
    expect(ileri.geriBildirimMesaji).toBeNull();
  });
});

describe("TurkceAkisi çözülen soru ve geri dönüş", () => {
  it("doğru cevap sonrası üstteki İleri ile geçince 1. taş bitti (✓) olur, atlandi olmaz", () => {
    render(<TurkceAkisi odev={TURKCE_ODEV} />);

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "cumartesi" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));
    expect(screen.getByText("Harika! Doğru yaptın.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));

    expect(
      screen.getByRole("listitem", { name: "Adım 1, bitti" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("listitem", {
        name: "Adım 1: atlandı, sonra dönebilirsin",
      }),
    ).toBeNull();
  });

  it("3 yanlışla kilitlenen soruda İleri ile geçince 1. taş atlandi (?) kalır (negatif)", () => {
    render(<TurkceAkisi odev={TURKCE_ODEV} />);

    for (const yanlis of ["pazar", "salı", "cuma"]) {
      fireEvent.change(screen.getByLabelText("Cevabın"), {
        target: { value: yanlis },
      });
      fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));
    }

    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));

    expect(
      screen.getByRole("listitem", {
        name: "Adım 1: atlandı, sonra dönebilirsin",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("listitem", { name: "Adım 1, bitti" }),
    ).toBeNull();
  });

  it("doğru -> İleri -> Geri: Harika, çocuğun cevabı görünür; Kontrol et pasif, cevap_verildi tekrar yazılmaz", () => {
    render(<TurkceAkisi odev={TURKCE_ODEV} />);

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "cumartesi" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    const ilkCevapSayisi = (aktifOturum()?.olaylar ?? []).filter(
      (o) => o.tip === "cevap_verildi",
    ).length;
    expect(ilkCevapSayisi).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));

    expect(screen.getByText(/Harika/i)).toBeTruthy();
    const kutu = screen.getByLabelText("Cevabın") as HTMLInputElement;
    expect(kutu.value).toBe("cumartesi");
    expect(kutu.disabled).toBe(true);

    const kontrolBtn = screen.getByRole("button", {
      name: /Kontrol et/i,
    }) as HTMLButtonElement;
    expect(kontrolBtn.disabled).toBe(true);
    fireEvent.click(kontrolBtn);

    const sonrakiCevapSayisi = (aktifOturum()?.olaylar ?? []).filter(
      (o) => o.tip === "cevap_verildi",
    ).length;
    expect(sonrakiCevapSayisi).toBe(1);

    // Geri dönünce 1. taş şimdi, tekrar İleri gidince yine bitti (✓)
    expect(
      screen.getByRole("listitem", { name: "Adım 1, şimdi" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    expect(
      screen.getByRole("listitem", { name: "Adım 1, bitti" }),
    ).toBeTruthy();
  });

  it("Türkçe harf toleransıyla doğru cevapta geri dönünce Doğru yazılışı korunur", () => {
    render(<TurkceAkisi odev={TURKCE_ODEV} />);

    // 2. soruya geç ("çilek" -> "cilek" harf toleransı)
    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "cilek" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));
    expect(screen.getByText("Doğru yazılışı: çilek")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));

    const kutu = screen.getByLabelText("Cevabın") as HTMLInputElement;
    expect(kutu.value).toBe("cilek");
    expect(kutu.disabled).toBe(true);
    expect(screen.getByText("Doğru yazılışı: çilek")).toBeTruthy();
  });

  it("yanlış cevaplanmış (çözülmemiş) karta dönünce doğru cevap DOM'da yok (kural 1, negatif)", () => {
    const { container } = render(<TurkceAkisi odev={TURKCE_ODEV} />);

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "pazar" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));

    expect(container.textContent?.toLowerCase()).not.toContain("cumartesi");
    const kutu = screen.getByLabelText("Cevabın") as HTMLInputElement;
    expect(kutu.value).toBe("");
    expect(kutu.disabled).toBe(false);
  });
});

describe("MatematikAkisi çözülen soru ve geri dönüş", () => {
  it("doğru -> ileri -> Geri: Harika ve çocuğun cevabı salt okunur görünür; cevap_verildi tekrar yazılmaz", () => {
    const olaylar: OturumOlayi[] = [];
    render(
      <MatematikAkisi
        odev={MATEMATIK_ODEV}
        demoModu
        onOlay={(olay) => olaylar.push(olay)}
      />,
    );

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "6" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    expect(
      olaylar.filter((o) => o.tip === "cevap_verildi").length,
    ).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    expect(
      screen.getByRole("listitem", { name: "Adım 1, bitti" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));

    expect(screen.getByText("Harika!")).toBeTruthy();
    const kutu = screen.getByLabelText("Cevabın") as HTMLInputElement;
    expect(kutu.value).toBe("6");
    expect(kutu.disabled).toBe(true);
    expect(screen.queryByRole("button", { name: /Kontrol et/i })).toBeNull();
    expect(
      screen.getByRole("button", { name: /Sonraki soru/i }),
    ).toBeTruthy();
    expect(
      olaylar.filter((o) => o.tip === "cevap_verildi").length,
    ).toBe(1);
  });

  it("sayfa yenilemesi sonrası cevap metni bilinmiyorsa boş salt okunur kutu ve 'Bu soruyu çözdün.' görünür", () => {
    render(
      <MatematikAkisi
        odev={MATEMATIK_ODEV}
        baslangicSoruIndeks={1}
        baslangicCozulenler={[0]}
        demoModu
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));

    expect(screen.getByText("Bu soruyu çözdün.")).toBeTruthy();
    const kutu = screen.getByLabelText("Cevabın") as HTMLInputElement;
    expect(kutu.value).toBe("");
    expect(kutu.disabled).toBe(true);
    expect(screen.queryByRole("button", { name: /Kontrol et/i })).toBeNull();
  });

  it("yanlış cevaplanmış (çözülmemiş) matematik kartına dönünce doğru cevap DOM'da yok (kural 1, negatif)", () => {
    const odev: Odev = {
      ...MATEMATIK_ODEV,
      sorular: [
        {
          ...MATEMATIK_ODEV.sorular[0],
          govde: "İki düzine kalem dört kutuya eşit bölünürse her kutuda kaç olur?",
          dogru_cevap: "789",
        },
        MATEMATIK_ODEV.sorular[1],
      ],
    };

    const { container } = render(<MatematikAkisi odev={odev} demoModu />);

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "99" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));

    expect(container.textContent).not.toContain("789");
    const kutu = screen.getByLabelText("Cevabın") as HTMLInputElement;
    expect(kutu.value).toBe("");
    expect(kutu.disabled).toBe(false);
  });
});
