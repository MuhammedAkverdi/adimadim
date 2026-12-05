import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import OzetSayfasi from "@/app/(veli)/ozet/page";
import { olayEkle, oturumBaslat, oturumuBitir } from "@/lib/session/oturum";

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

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
