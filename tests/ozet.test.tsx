import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import OzetSayfasi from "@/app/(veli)/ozet/page";
import { olayEkle, oturumBaslat, oturumuBitir } from "@/lib/session/oturum";
import fixture from "../fixtures/matematik-bolme.json";

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

const odevYaz = (odev: object) =>
  window.localStorage.setItem("adimadim.odev.aktif", JSON.stringify(odev));

function yarimOturum() {
  oturumBaslat("matematik", Date.now());
  olayEkle({ tip: "cevap_verildi", soru_id: "mat-bolme-1", dogru: true, zaman: Date.now() });
}

const ozetMetni = () => screen.getByRole("list", { name: "Son çalışma özeti" }).textContent;

describe("/ozet güncel veri ve yarım oturum", () => {
  it("storage olayından sonra yeni oturum görünür", () => {
    render(<OzetSayfasi />);
    expect(screen.getByText("Henüz tamamlanan bir çalışma yok.")).toBeTruthy();
    act(() => {
      yarimOturum();
      window.dispatchEvent(new StorageEvent("storage"));
    });
    expect(screen.queryByText("Henüz tamamlanan bir çalışma yok.")).toBeNull();
    expect(screen.getByRole("list", { name: "Son çalışmalar" })).toBeTruthy();
  });

  it("eşleşen aktif ödevde gerçek soru sayısını ve yarım işaretini gösterir", () => {
    odevYaz(fixture);
    yarimOturum();
    render(<OzetSayfasi />);
    expect(ozetMetni()).toContain("6 sorudan 1'ini");
    expect(screen.getByText("Yarım kaldı")).toBeTruthy();
    expect(screen.getByText("1 / 6 doğru · yarım kaldı")).toBeTruthy();
  });

  it("kendi başına çözülen yoksa yalnız görülen soru üzerinde çalışıldı der", () => {
    odevYaz(fixture);
    oturumBaslat("matematik", Date.now());
    olayEkle({ tip: "cevap_verildi", soru_id: "mat-bolme-1", dogru: false, zaman: Date.now() });
    render(<OzetSayfasi />);
    expect(ozetMetni()).toContain("6 sorudan 1 tanesi üzerinde çalıştı");
  });

  it("aktif ödev değiştiyse görülen sayıda kalır", () => {
    odevYaz(fixture);
    yarimOturum();
    odevYaz({ ...fixture, baslik: "Başka bir ödev" });
    render(<OzetSayfasi />);
    expect(ozetMetni()).toContain("1 sorudan 1'ini");
    expect(ozetMetni()).not.toContain("6 sorudan");
  });

  it("oturum yoksa aktif ödev olsa da sayı uydurmaz", () => {
    odevYaz(fixture);
    render(<OzetSayfasi />);
    expect(screen.getByText("Henüz tamamlanan bir çalışma yok.")).toBeTruthy();
    expect(document.querySelector("main")?.textContent).not.toMatch(/sorudan|\d+ \/ \d+/);
  });

  it("üst çubukta Odak modu ve Veli paneli bağlantısı var", () => {
    render(<OzetSayfasi />);
    expect(screen.getByRole("switch", { name: "Odak modu" })).toBeTruthy();
    const baglanti = screen.getByRole("link", { name: "Veli paneli" });
    expect(baglanti.getAttribute("href")).toBe("/veli");
    expect(baglanti.className).toContain("min-h-[44px]");
  });
});

describe("/ozet", () => {
  it("oturum yoksa boş durum ve /veli bağlantısı", () => {
    render(<OzetSayfasi />);
    expect(screen.getByText("Henüz tamamlanan bir çalışma yok.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Veli paneline git" }).getAttribute("href")).toBe(
      "/veli",
    );
  });

  it("bozuk depoda çökmez", () => {
    window.localStorage.setItem("adimadim.oturumlar", "{bozuk");
    window.localStorage.setItem("adimadim.oturum.aktif", "null");
    render(<OzetSayfasi />);
    expect(screen.getByText("Henüz tamamlanan bir çalışma yok.")).toBeTruthy();
  });

  it("son oturumun 3 satırını ve en fazla 7 oturumu gösterir; teşhis dili yok", () => {
    for (let i = 1; i <= 9; i++) {
      oturumBaslat("turkce", Date.now() + i);
      olayEkle({ tip: "cevap_verildi", soru_id: "a", dogru: true, zaman: Date.now() + i });
      oturumuBitir(Date.now() + i);
    }
    render(<OzetSayfasi />);
    const ozet = screen.getByRole("list", { name: "Son çalışma özeti" });
    expect(within(ozet).getAllByRole("listitem")).toHaveLength(3);
    const liste = screen.getByRole("list", { name: "Son çalışmalar" });
    expect(within(liste).getAllByRole("listitem")).toHaveLength(7);
    expect(within(liste).getAllByText("1 / 1 doğru")).toHaveLength(7);
    expect(document.body.textContent).not.toMatch(/DEHB|dikkat eksikliği|teşhis|tedavi/i);
  });
});
