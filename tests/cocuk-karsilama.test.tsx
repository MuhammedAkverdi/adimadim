import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import { cihazVerileriniSil, profilYaz } from "@/lib/profil";

const ORNEK_ODEV = {
  surum: 1 as const,
  ders: "matematik" as const,
  sinif: 3 as const,
  baslik: "Toplama Çalışması",
  sorular: [
    {
      id: "s1",
      no: 1,
      tur: "islem" as const,
      govde: "12 + 5 kaç eder?",
      kontrol: "otomatik" as const,
      cevap_turu: "sayi" as const,
      dogru_cevap: "17",
      mikro_adimlar: [
        {
          yonerge: "Onlukları ve birlikleri ayır.",
          sokratik_ipuclari: ["2 ile 5'i topla.", "Onluğu ekle."],
        },
      ],
    },
  ],
};

describe("CocukKarsilamaSayfasi (/cocuk)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    cihazVerileriniSil();
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    cihazVerileriniSil();
  });

  it("maskotu boyut=360 ile ve basligi eski buyuk siniflarla (md:text-[72px]) render eder", () => {
    render(<CocukKarsilamaSayfasi />);

    const maskot = screen.getByAltText("Mutlu kaplumbağa maskot Adım");
    expect(maskot.getAttribute("width")).toBe("360");
    expect(maskot.className).toContain("max-w-full");
    expect(maskot.className).toContain("h-auto");

    const baslik = screen.getByRole("heading", { level: 1 });
    expect(baslik.textContent).toBe("Merhaba! Bugün ne çalışıyoruz?");
    expect(baslik.className).toContain("text-[40px]");
    expect(baslik.className).toContain("sm:text-[52px]");
    expect(baslik.className).toContain("md:text-[72px]");

    const yzBilgi = screen.getByTestId("karsilama-yz-bilgi");
    expect(yzBilgi.className).toContain("text-[15px]");

    const altMetin = screen.getByText("Velinden ödev fotoğrafı çekmesini iste.");
    expect(altMetin.className).toContain("text-[28px]");
  });

  it("hicbir ogede clamp( ve main icinde max-height/dvh boyut kucultmesi kullanmaz (negatif)", () => {
    const { container } = render(<CocukKarsilamaSayfasi />);

    const tumSiniflar = Array.from(container.querySelectorAll("*"))
      .map((el) => el.getAttribute("class") ?? "")
      .join(" ");
    expect(tumSiniflar).not.toContain("clamp(");

    const main = screen.getByRole("main");
    const mainSiniflari = [main, ...Array.from(main.querySelectorAll("*"))]
      .map((el) => el.getAttribute("class") ?? "")
      .join(" ");
    expect(mainSiniflari).not.toContain("max-height:");
    expect(mainSiniflari).not.toContain("dvh");
  });

  it("odak modunda maskotu gizler ama baslik ve YZ bilgisini korur (negatif)", () => {
    document.documentElement.dataset.mod = "odak";
    render(<CocukKarsilamaSayfasi />);

    expect(screen.queryByAltText("Mutlu kaplumbağa maskot Adım")).toBeNull();
    expect(screen.getByTestId("karsilama-yz-bilgi")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).className).toContain("md:text-[72px]");
  });

  it("kok h-[100dvh] + overflow-hidden ve main overflow-y-auto siniflarini korur", () => {
    const { container } = render(<CocukKarsilamaSayfasi />);

    const kok = container.firstElementChild;
    expect(kok).not.toBeNull();
    expect(kok?.className).toContain("h-[100dvh]");
    expect(kok?.className).toContain("overflow-hidden");

    const main = screen.getByRole("main");
    expect(main.className).toContain("min-h-0");
    expect(main.className).toContain("flex-1");
    expect(main.className).toContain("overflow-y-auto");
    expect(main.className).toContain("gap-10");
    expect(main.className).toContain("md:gap-20");
    expect(main.className).toContain("items-center");
    expect(main.className).toContain("justify-center");
  });

  it("ad doluyken kisisel karsilama basligi, Profil ve ayarlar dugmesi ve odev notu boyutlarini gosterir", () => {
    profilYaz({ ad: "Defne", sinif: 3, avatar: "mutlu" });
    window.localStorage.setItem("adimadim.odev.aktif", JSON.stringify(ORNEK_ODEV));

    render(<CocukKarsilamaSayfasi />);

    const baslik = screen.getByRole("heading", { level: 1 });
    expect(baslik.textContent).toBe("Merhaba Defne! Bugün ne çalışıyoruz?");

    const profilDugmesi = screen.getByRole("button", { name: "Profil ve ayarlar" });
    expect(profilDugmesi).toBeTruthy();

    const altMetin = screen.getByText("Adım adım, birlikte gideceğiz.");
    expect(altMetin.className).toContain("text-[28px]");

    const notMetni = screen.getByText("Defterini ve kalemini yanına al.");
    expect(notMetni.className).toContain("text-[20px]");
  });

  it("karsilama basligi satir araligi leading-[1.1] tasir, leading-tight icermez ve md:text-[72px] korur", () => {
    render(<CocukKarsilamaSayfasi />);

    const baslik = screen.getByRole("heading", { level: 1 });
    expect(baslik.className).toContain("leading-[1.1]");
    expect(baslik.className).not.toContain("leading-tight");
    expect(baslik.className).toContain("md:text-[72px]");
  });

  it("odak modunda ve kisisel ad varken de baslikta leading-tight kullanmaz (negatif)", () => {
    document.documentElement.dataset.mod = "odak";
    profilYaz({ ad: "Defne", sinif: 3, avatar: "mutlu" });
    render(<CocukKarsilamaSayfasi />);

    const baslik = screen.getByRole("heading", { level: 1 });
    expect(baslik.className).toContain("leading-[1.1]");
    expect(baslik.className).not.toContain("leading-tight");
    expect(baslik.className).toContain("md:text-[72px]");
  });
});
