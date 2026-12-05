import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { StepTrack } from "@/components/ui";
import { odevDogrula } from "@/lib/schema";
import * as sesIstemci from "@/lib/ses/istemci";
import type { Odev } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";
import demoTurkceJson from "../fixtures/turkce-okuma.json";

const matSonuc = odevDogrula(demoMatematikJson);
if (!matSonuc.ok) throw new Error("Demo matematik fixture geçersiz.");
const MAT_ODEV: Odev = matSonuc.odev;

const trSonuc = odevDogrula(demoTurkceJson);
if (!trSonuc.ok) throw new Error("Demo türkçe fixture geçersiz.");
const TR_ODEV: Odev = trSonuc.odev;

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => false,
  };
});

beforeEach(() => {
  window.localStorage.clear();
  sesIstemci.sesIstemcisiniSifirla();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.mod;
  sesIstemci.sesIstemcisiniSifirla();
  vi.restoreAllMocks();
});

describe("StepTrack atlanan adım desteği", () => {
  it("cozulenler=[0] ve simdiki=3 için 1. taş bitti, 2. taş '?' (atlandi), 3. simdi, 4. sirada olur", () => {
    render(<StepTrack toplam={4} simdiki={3} cozulenler={[0]} />);

    expect(screen.getByLabelText("Adım 1, bitti")).toBeTruthy();
    const atlanan = screen.getByLabelText(
      "Adım 2: atlandı, sonra dönebilirsin",
    );
    expect(atlanan).toBeTruthy();
    expect(atlanan.textContent).toBe("?");
    expect(screen.queryByLabelText("Adım 2, bitti")).toBeNull();
    expect(screen.getByLabelText("Adım 3, şimdi")).toBeTruthy();
    expect(screen.getByLabelText("Adım 4, sırada")).toBeTruthy();
  });

  it("geri dönüldüğünde sonraki çözülmüş kart 'bitti' olarak görünür", () => {
    render(<StepTrack toplam={3} simdiki={1} cozulenler={[1]} />);

    expect(screen.getByLabelText("Adım 1, şimdi")).toBeTruthy();
    expect(screen.getByLabelText("Adım 2, bitti")).toBeTruthy();
    expect(screen.getByLabelText("Adım 3, sırada")).toBeTruthy();
  });

  it("cozulenler verilmezse eski davranışı korur (negatif: öncekiler bitti, '?' yok)", () => {
    render(<StepTrack toplam={4} simdiki={3} />);

    expect(screen.getByLabelText("Adım 1, bitti")).toBeTruthy();
    expect(screen.getByLabelText("Adım 2, bitti")).toBeTruthy();
    expect(screen.getByLabelText("Adım 3, şimdi")).toBeTruthy();
    expect(screen.getByLabelText("Adım 4, sırada")).toBeTruthy();
    expect(screen.queryByText("?")).toBeNull();
  });

  it("onAdimSec verildiğinde yalnız '?' taşı düğmedir; bitti/simdi/sirada düğme değildir (negatif)", () => {
    const onAdimSec = vi.fn();
    render(
      <StepTrack
        toplam={4}
        simdiki={3}
        cozulenler={[0]}
        onAdimSec={onAdimSec}
      />,
    );

    const dugmeler = screen.getAllByRole("button");
    expect(dugmeler).toHaveLength(1);

    const donBtn = screen.getByRole("button", { name: "2. soruya dön" });
    expect(donBtn.textContent).toBe("?");
    fireEvent.click(donBtn);
    expect(onAdimSec).toHaveBeenCalledTimes(1);
    expect(onAdimSec).toHaveBeenCalledWith(1);

    expect(screen.queryByRole("button", { name: /1\. soruya dön/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /3\. soruya dön/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /4\. soruya dön/ })).toBeNull();
  });
});

describe("MatematikAkisi atlanan kart ve Odak kalan sayaç", () => {
  it("1. kartta İleri ile geçince 1. taş '?' olur (tik değil); '?' taşına tıklamak 1. karta döndürür; doğru çözünce tik olur", () => {
    vi.spyOn(sesIstemci, "sesliOku").mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);

    render(<MatematikAkisi odev={MAT_ODEV} />);
    expect(screen.getByText(MAT_ODEV.sorular[0].govde)).toBeTruthy();

    // 1. kartı çözmeden İleri ile geç
    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    expect(screen.getByText(MAT_ODEV.sorular[1].govde)).toBeTruthy();

    // 1. taş atlandı ('?'), bitti değil
    expect(screen.queryByLabelText("Adım 1, bitti")).toBeNull();
    expect(
      screen.getByLabelText("Adım 1: atlandı, sonra dönebilirsin"),
    ).toBeTruthy();
    const donBtn = screen.getByRole("button", { name: "1. soruya dön" });
    expect(donBtn.textContent).toBe("?");

    // '?' taşına tıklayınca 1. karta geri döner
    fireEvent.click(donBtn);
    expect(screen.getByText(MAT_ODEV.sorular[0].govde)).toBeTruthy();

    // 1. kartı doğru çöz ve sonraki soruya geç
    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, {
      target: { value: MAT_ODEV.sorular[0].dogru_cevap ?? "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));

    // Artık 1. taş bitti (tik), '?' değil
    expect(screen.getByLabelText("Adım 1, bitti")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "1. soruya dön" }),
    ).toBeNull();
  });

  it("Odak modunda 'N kart kaldı' atlanan kartı kalan sayar, çözülünce azalır", () => {
    vi.spyOn(sesIstemci, "sesliOku").mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);
    document.documentElement.dataset.mod = "odak";

    render(<MatematikAkisi odev={MAT_ODEV} />);
    const toplam = MAT_ODEV.sorular.length;
    expect(screen.getByTestId("kalan-kart").textContent).toBe(
      `${toplam} kart kaldı`,
    );

    // 1. kartı atla → kalan kart sayısı azalmaz
    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    expect(screen.getByTestId("kalan-kart").textContent).toBe(
      `${toplam} kart kaldı`,
    );

    // 2. kartı doğru çöz → kalan kart sayısı 1 azalır
    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, {
      target: { value: MAT_ODEV.sorular[1].dogru_cevap ?? "8" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    expect(screen.getByTestId("kalan-kart").textContent).toBe(
      `${toplam - 1} kart kaldı`,
    );
  });
});

describe("TurkceAkisi atlanan kart ve Odak kalan sayaç", () => {
  it("İleri ile geçilen soru '?' olur, tıklayınca o soruya döner; doğru çözülen tik olur", () => {
    vi.spyOn(sesIstemci, "sesliOku").mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);

    render(<TurkceAkisi odev={TR_ODEV} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Okudum, sorulara geç" }),
    );
    expect(screen.getByText(TR_ODEV.sorular[0].govde)).toBeTruthy();

    // 1. soruyu çözmeden İleri ile geç
    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    expect(screen.getByText(TR_ODEV.sorular[1].govde)).toBeTruthy();

    // 1. taş '?', bitti değil
    expect(screen.queryByLabelText("Adım 1, bitti")).toBeNull();
    const donBtn = screen.getByRole("button", { name: "1. soruya dön" });
    expect(donBtn.textContent).toBe("?");

    // '?' taşına tıklayınca 1. soruya döner
    fireEvent.click(donBtn);
    expect(screen.getByText(TR_ODEV.sorular[0].govde)).toBeTruthy();

    // 1. soruyu doğru çöz ve sonraki soruya geç
    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, {
      target: { value: TR_ODEV.sorular[0].dogru_cevap ?? "cumartesi" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));

    expect(screen.getByLabelText("Adım 1, bitti")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "1. soruya dön" }),
    ).toBeNull();
  });

  it("Odak modunda 'N kart kaldı' atlanan Türkçe kartını kalan sayar", () => {
    vi.spyOn(sesIstemci, "sesliOku").mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);
    document.documentElement.dataset.mod = "odak";

    const metinsizTr: Odev = { ...TR_ODEV, metin: undefined };
    const toplam = metinsizTr.sorular.length;

    render(<TurkceAkisi odev={metinsizTr} />);
    expect(screen.getByTestId("kalan-kart").textContent).toBe(
      `${toplam} kart kaldı`,
    );

    // İleri ile geç → kalan sayı değişmez
    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    expect(screen.getByTestId("kalan-kart").textContent).toBe(
      `${toplam} kart kaldı`,
    );

    // 2. soruyu doğru çöz ve sonraki soruya geç → kalan sayı 1 azalır
    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, {
      target: { value: metinsizTr.sorular[1].dogru_cevap ?? "sulama kabına" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));
    expect(screen.getByTestId("kalan-kart").textContent).toBe(
      `${toplam - 1} kart kaldı`,
    );
  });
});
