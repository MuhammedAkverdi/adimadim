import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MatematikAkisi } from "@/components/child";
import { SoruKarti } from "@/components/reading/SoruKarti";
import { akisBaslat, akisReducer } from "@/lib/check";
import { odevDogrula } from "@/lib/schema";
import type { Odev, OturumOlayi, Soru } from "@/lib/types";
import matematikFixture from "../fixtures/matematik-bolme.json";
import turkceFixture from "../fixtures/turkce-okuma.json";

function fixtureYukle(veri: unknown): Odev {
  const sonuc = odevDogrula(veri);
  if (!sonuc.ok) {
    throw new Error(`Fixture geçersiz: ${sonuc.hatalar.join(", ")}`);
  }
  return sonuc.odev;
}

const MAT_BASE = fixtureYukle(matematikFixture);
const TR_BASE = fixtureYukle(turkceFixture);

function matOdevIpuclu(ipuclari: string[]): Odev {
  const ilk = MAT_BASE.sorular[0];
  const soru: Soru = {
    ...ilk,
    mikro_adimlar: [
      {
        ...ilk.mikro_adimlar[0],
        sokratik_ipuclari: ipuclari,
      },
    ],
  };
  return { ...MAT_BASE, sorular: [soru] };
}

function trSoruIpuclu(ipuclari: string[]): Soru {
  const ilk = TR_BASE.sorular[0];
  return {
    ...ilk,
    mikro_adimlar: [
      {
        ...ilk.mikro_adimlar[0],
        sokratik_ipuclari: ipuclari,
      },
    ],
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("T32: Değişken ipucu sayısı (0–3) — Matematik", () => {
  it("N=0 (negatif): 'İpucu al' yok, yönerge ve Adım'a anlat var, çökme yok", () => {
    const odev = matOdevIpuclu([]);
    render(<MatematikAkisi odev={odev} />);

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));

    expect(screen.getByTestId("yardim-bolumu")).toBeTruthy();
    expect(screen.getByText(odev.sorular[0].mikro_adimlar[0].yonerge)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Adım'a anlat" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();
  });

  it("N=1 (negatif: 2. ipucu yok): bir kez 'İpucu 1 / 1', sonra düğme kaybolur", () => {
    const odev = matOdevIpuclu(["Önce hangi sayıyı böldüğümüze bakalım."]);
    const olaylar: OturumOlayi[] = [];
    render(<MatematikAkisi odev={odev} onOlay={(o) => olaylar.push(o)} />);

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));

    expect(screen.getByText("İpucu 1 / 1")).toBeTruthy();
    expect(screen.getByText("Önce hangi sayıyı böldüğümüze bakalım.")).toBeTruthy();
    expect(screen.getAllByTestId("hint-dot")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Bir ipucu daha" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Anladım, deniyorum" }));
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();
    expect(olaylar.filter((o) => o.tip === "ipucu_acildi")).toHaveLength(1);
  });

  it("N=2: 'İpucu 1 / 2' -> 'İpucu 2 / 2', sonra 'Bir ipucu daha' kaybolur", () => {
    const odev = matOdevIpuclu([
      "Sayıyı eş gruplara ayırmayı düşün.",
      "Dörder dörder sayarak ilerleyebilirsin.",
    ]);
    render(<MatematikAkisi odev={odev} />);

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));

    expect(screen.getByText("İpucu 1 / 2")).toBeTruthy();
    expect(screen.getAllByTestId("hint-dot")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Bir ipucu daha" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Bir ipucu daha" }));
    expect(screen.getByText("İpucu 2 / 2")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Bir ipucu daha" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Anladım, deniyorum" }));
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();
  });

  it("N=3: eski davranış aynen (1 / 3 -> 2 / 3 -> 3 / 3)", () => {
    const odev = matOdevIpuclu([
      "Birinci ipucu metni.",
      "İkinci ipucu metni.",
      "Üçüncü ipucu metni.",
    ]);
    render(<MatematikAkisi odev={odev} />);

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    expect(screen.getByText("İpucu 1 / 3")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Bir ipucu daha" }));
    expect(screen.getByText("İpucu 2 / 3")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Bir ipucu daha" }));
    expect(screen.getByText("İpucu 3 / 3")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Bir ipucu daha" })).toBeNull();
  });
});

describe("T32: Değişken ipucu sayısı (0–3) — Türkçe", () => {
  it("N=0 (negatif): 'İpucu al' yok, yönerge var, 'Metne bak' çalışır, çökme yok", () => {
    const soru = trSoruIpuclu([]);
    render(
      <SoruKarti
        soru={soru}
        metin={TR_BASE.metin}
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    expect(screen.getByText(soru.mikro_adimlar[0].yonerge)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();
    expect(screen.queryByTestId("ipucu-alani")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Metne bak" }));
    expect(screen.getByTestId("cumle-1").dataset.vurgulu).toBe("false");
  });

  it("N=1 (negatif: 2. ipucu yok): 'İpucu 1 / 1', kanıt vurgulanır, düğme kaybolur", () => {
    const soru = trSoruIpuclu(["İlk cümleye dikkatlice bak."]);
    render(
      <SoruKarti
        soru={soru}
        metin={TR_BASE.metin}
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));

    expect(screen.getByText("İpucu 1 / 1")).toBeTruthy();
    expect(screen.getByTestId("cumle-1").dataset.vurgulu).toBe("true");
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();
  });

  it("N=2: 'İpucu 2 / 2' ve kanıt cümlesi yalnız 2. (son) ipucunda vurgulanır", () => {
    const soru = trSoruIpuclu([
      "Metnin başlangıcını hatırla.",
      "İlk cümlede geçen güne bak.",
    ]);
    render(
      <SoruKarti
        soru={soru}
        metin={TR_BASE.metin}
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));

    expect(screen.getByText("İpucu 1 / 2")).toBeTruthy();
    expect(screen.queryByTestId("cumle-1")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    expect(screen.getByText("İpucu 2 / 2")).toBeTruthy();
    expect(screen.getByTestId("cumle-1").dataset.vurgulu).toBe("true");
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();
  });

  it("N=3: eski davranış aynen ve kanıt 3. ipucunda vurgulanır", () => {
    const soru = trSoruIpuclu([
      "İpucu bir.",
      "İpucu iki.",
      "İpucu üç.",
    ]);
    render(
      <SoruKarti
        soru={soru}
        metin={TR_BASE.metin}
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    expect(screen.getByText("İpucu 1 / 3")).toBeTruthy();
    expect(screen.queryByTestId("cumle-1")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    expect(screen.getByText("İpucu 2 / 3")).toBeTruthy();
    expect(screen.queryByTestId("cumle-1")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    expect(screen.getByText("İpucu 3 / 3")).toBeTruthy();
    expect(screen.getByTestId("cumle-1").dataset.vurgulu).toBe("true");
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();
  });
});

describe("T32: akisReducer ipucu tavanı N'e göre", () => {
  it("N=0 (negatif): IPUCU_ISTE aşamayı ve sayacı değiştirmez", () => {
    const odev = matOdevIpuclu([]);
    const bas = akisBaslat(odev.sorular);
    const sonraki = akisReducer(bas, { tip: "IPUCU_ISTE" }, 0);

    expect(sonraki.asama).toBe("kart");
    expect(sonraki.ipucuSeviyesi).toBe(0);
    expect(sonraki.toplamIpucuSayisi).toBe(0);
  });

  it("N=1: en fazla seviye 1'e çıkar, 2. istekte artmaz", () => {
    const odev = matOdevIpuclu(["Tek ipucu."]);
    const bas = akisBaslat(odev.sorular);
    const bir = akisReducer(bas, { tip: "IPUCU_ISTE" }, 1);
    const iki = akisReducer(bir, { tip: "IPUCU_ISTE" }, 1);

    expect(bir.asama).toBe("ipucu");
    expect(bir.ipucuSeviyesi).toBe(1);
    expect(bir.toplamIpucuSayisi).toBe(1);
    expect(iki.ipucuSeviyesi).toBe(1);
    expect(iki.toplamIpucuSayisi).toBe(1);
  });

  it("N=2: tavan 2'de durur (aksiyon parametresi ile de)", () => {
    const odev = matOdevIpuclu(["Bir", "İki"]);
    let d = akisBaslat(odev.sorular);
    d = akisReducer(d, { tip: "IPUCU_ISTE", maksIpucu: 2 });
    expect(d.ipucuSeviyesi).toBe(1);
    d = akisReducer(d, { tip: "IPUCU_ISTE", maksIpucu: 2 });
    expect(d.ipucuSeviyesi).toBe(2);
    d = akisReducer(d, { tip: "IPUCU_ISTE", maksIpucu: 2 });
    expect(d.ipucuSeviyesi).toBe(2);
    expect(d.toplamIpucuSayisi).toBe(2);
  });

  it("N=3: eski tavan 3 korunur", () => {
    const odev = matOdevIpuclu(["Bir", "İki", "Üç"]);
    let d = akisBaslat(odev.sorular);
    d = akisReducer(d, { tip: "IPUCU_ISTE" }, 3);
    d = akisReducer(d, { tip: "IPUCU_ISTE" }, 3);
    d = akisReducer(d, { tip: "IPUCU_ISTE" }, 3);
    d = akisReducer(d, { tip: "IPUCU_ISTE" }, 3);
    expect(d.ipucuSeviyesi).toBe(3);
    expect(d.toplamIpucuSayisi).toBe(3);
  });
});
