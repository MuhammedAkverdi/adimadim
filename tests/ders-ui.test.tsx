import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnaSayfa from "@/app/page";
import TanitimSayfasi from "@/app/(site)/tanitim/page";
import OzetSayfasi from "@/app/(veli)/ozet/page";
import VeliSayfasi from "@/app/(veli)/veli/page";
import KutlamaSayfasi from "@/app/cocuk/bitti/page";
import FenSayfasi from "@/app/cocuk/fen/page";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import SosyalSayfasi from "@/app/cocuk/sosyal/page";
import { FiyatlarIcerik } from "@/components/parent";
import { aktifOturum, olayEkle, oturumBaslat, oturumuBitir } from "@/lib/session/oturum";
import fenOrnek from "../fixtures/fen-canlilar.json";
import sosyalOrnek from "../fixtures/sosyal-trafik.json";
import turkceOrnek from "../fixtures/turkce-okuma.json";

const pushMock = vi.fn();
let sorgu = "demo=1";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => new URLSearchParams(sorgu),
}));

const ODEV_ANAHTARI = "adimadim.odev.aktif";

beforeEach(() => {
  sorgu = "demo=1";
  pushMock.mockReset();
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const tikla = (ad: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name: ad }));

describe("/cocuk/fen ve /cocuk/sosyal demo akışı", () => {
  it("/cocuk/fen?demo=1 ilk soruyu gösterir; yardım ve kontrol çalışır", () => {
    render(<FenSayfasi />);

    expect(screen.getByText("Fen Bilimleri · Soru 1")).toBeTruthy();
    expect(screen.getByText(fenOrnek.sorular[0].govde)).toBeTruthy();
    expect(aktifOturum()?.ders).toBe("fen");

    tikla("Yardım iste");
    expect(
      screen.getByText(fenOrnek.sorular[0].mikro_adimlar[0].yonerge),
    ).toBeTruthy();
    tikla("İpucu al");
    expect(
      screen.getByText(fenOrnek.sorular[0].mikro_adimlar[0].sokratik_ipuclari[0]),
    ).toBeTruthy();

    tikla(/Ayçiçeği/);
    expect(within(screen.getByRole("status")).getByText(/Harika/)).toBeTruthy();
    tikla("Sonraki soru");
    expect(screen.getByText("Fen Bilimleri · Soru 2")).toBeTruthy();
    expect(screen.getByText(fenOrnek.sorular[1].govde)).toBeTruthy();
  });

  it("/cocuk/sosyal?demo=1 ilk soruyu gösterir; yardım ve kontrol çalışır", () => {
    render(<SosyalSayfasi />);

    expect(screen.getByText("Sosyal Bilgiler · Soru 1")).toBeTruthy();
    expect(screen.getByText(sosyalOrnek.sorular[0].govde)).toBeTruthy();
    expect(aktifOturum()?.ders).toBe("sosyal");

    tikla("Yardım iste");
    expect(
      screen.getByText(sosyalOrnek.sorular[0].mikro_adimlar[0].yonerge),
    ).toBeTruthy();
    tikla("İpucu al");
    expect(
      screen.getByText(
        sosyalOrnek.sorular[0].mikro_adimlar[0].sokratik_ipuclari[0],
      ),
    ).toBeTruthy();

    tikla(/Yaya geçidi/);
    expect(within(screen.getByRole("status")).getByText(/Harika/)).toBeTruthy();
    tikla("Sonraki soru");
    expect(screen.getByText("Sosyal Bilgiler · Soru 2")).toBeTruthy();
    expect(screen.getByText(sosyalOrnek.sorular[1].govde)).toBeTruthy();
  });

  it("metin alanı olan Fen ödevinde önce okuma aşaması, sonra sorular açılır", () => {
    sorgu = "";
    const metinliFen = {
      ...fenOrnek,
      metin: turkceOrnek.metin,
      sorular: [fenOrnek.sorular[0]],
    };
    window.localStorage.setItem(ODEV_ANAHTARI, JSON.stringify(metinliFen));
    render(<FenSayfasi />);

    expect(screen.getByText("Fen Bilimleri · Okuduğunu anlama")).toBeTruthy();
    tikla("Okudum, sorulara geç");
    expect(screen.getByText("Fen Bilimleri · Soru 1")).toBeTruthy();
    tikla(/Ayçiçeği/);
    tikla("Bitir");

    expect(pushMock).toHaveBeenCalledWith("/cocuk/bitti");
    expect(window.localStorage.getItem(ODEV_ANAHTARI)).toBeNull();
  });

  it("negatif: /cocuk/fen yanlış dersteki veya boş ödevde Ödev bulunamadı gösterir", () => {
    sorgu = "";
    window.localStorage.setItem(ODEV_ANAHTARI, JSON.stringify(sosyalOrnek));
    render(<FenSayfasi />);
    expect(screen.getByText("Ödev bulunamadı")).toBeTruthy();
    expect(aktifOturum()).toBeNull();
  });
});

describe("/cocuk yönlendirme, /veli ve /cocuk/bitti etiketleri", () => {
  it.each([
    [fenOrnek, "/cocuk/fen"],
    [sosyalOrnek, "/cocuk/sosyal"],
  ])("aktif ödev ($ders) → /cocuk Ödevine başla $1 rotasına gider", (odev, rota) => {
    window.localStorage.setItem(ODEV_ANAHTARI, JSON.stringify(odev));
    render(<CocukKarsilamaSayfasi />);
    expect(
      screen.getByRole("link", { name: "Ödevine başla" }).getAttribute("href"),
    ).toBe(rota);
  });

  it("veli paneli Fen/Sosyal örnek bağlantılarını ve ödev hazır etiket/yönlendirmesini gösterir", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ durum: "tamam", odev: fenOrnek }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    tikla("Profil ve ayarlar");
    expect(
      screen.getByRole("link", { name: "Fen örneği" }).getAttribute("href"),
    ).toBe("/cocuk/fen?demo=1");
    expect(
      screen.getByRole("link", { name: "Sosyal örneği" }).getAttribute("href"),
    ).toBe("/cocuk/sosyal?demo=1");
    tikla("Kapat");

    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    fireEvent.change(input, {
      target: {
        files: [new File(["x"], "fen.jpg", { type: "image/jpeg" })],
      },
    });
    tikla("Ödevi hazırla");

    const cocugaVer = await screen.findByRole("button", { name: "Çocuğa ver" });
    expect(
      screen.getByText(`Fen Bilimleri · ${fenOrnek.sorular.length} soru kartı`),
    ).toBeTruthy();
    fireEvent.click(cocugaVer);
    expect(pushMock).toHaveBeenCalledWith("/cocuk/fen");
  });

  it("/cocuk/bitti bugün tamamlanan Sosyal Bilgiler oturumu için ders etiketini gösterir", () => {
    const simdi = Date.now();
    oturumBaslat("sosyal", simdi);
    olayEkle({ tip: "cevap_verildi", soru_id: "s1", dogru: true, zaman: simdi });
    oturumuBitir(simdi);

    render(<KutlamaSayfasi />);
    expect(screen.getByText("Sosyal Bilgiler")).toBeTruthy();
  });
});

describe("/ozet Fen ve Sosyal etiketleri + negatif bozuk ders", () => {
  it("Fen Bilimleri ve Sosyal Bilgiler etiketlerini gösterir", () => {
    const simdi = Date.now();
    oturumBaslat("fen", simdi - 2000);
    olayEkle({ tip: "cevap_verildi", soru_id: "f1", dogru: true, zaman: simdi - 1500 });
    oturumuBitir(simdi - 1000);

    oturumBaslat("sosyal", simdi - 500);
    olayEkle({ tip: "cevap_verildi", soru_id: "s1", dogru: true, zaman: simdi - 200 });
    oturumuBitir(simdi);

    render(<OzetSayfasi />);
    expect(screen.getByText(/^Sosyal Bilgiler · /)).toBeTruthy();
    const liste = screen.getByRole("list", { name: "Son çalışmalar" });
    expect(within(liste).getByText("Sosyal Bilgiler")).toBeTruthy();
    expect(within(liste).getByText("Fen Bilimleri")).toBeTruthy();
  });

  it("negatif: bilinmeyen veya bozuk oturum dersinde çökmez", () => {
    const simdi = Date.now();
    window.localStorage.setItem(
      "adimadim.oturumlar",
      JSON.stringify([
        {
          id: "bozuk-1",
          ders: "resim",
          baslangic: simdi,
          olaylar: [
            { tip: "cevap_verildi", soru_id: "x1", dogru: true, zaman: simdi },
            { tip: "oturum_bitti", zaman: simdi },
          ],
        },
        {
          id: "gecerli-1",
          ders: "fen",
          baslangic: simdi - 1000,
          olaylar: [
            { tip: "cevap_verildi", soru_id: "f1", dogru: true, zaman: simdi - 1000 },
            { tip: "oturum_bitti", zaman: simdi - 1000 },
          ],
        },
      ]),
    );
    window.localStorage.setItem(
      "adimadim.oturum.aktif",
      JSON.stringify({
        id: "bozuk-aktif",
        ders: 123,
        baslangic: simdi,
        olaylar: [{ tip: "cevap_verildi", soru_id: "y1", dogru: true, zaman: simdi }],
      }),
    );

    render(<OzetSayfasi />);
    expect(screen.getByText(/^Fen Bilimleri · /)).toBeTruthy();
    expect(screen.queryByText("resim")).toBeNull();
  });
});

describe("negatif: 'Matematik ve Türkçe' metni hiçbir sayfada kalmadı", () => {
  it.each([
    ["AnaSayfa", () => render(<AnaSayfa />)],
    ["TanitimSayfasi", () => render(<TanitimSayfasi />)],
    ["VeliSayfasi", () => render(<VeliSayfasi />)],
    ["FiyatlarIcerik", () => render(<FiyatlarIcerik />)],
    ["OzetSayfasi", () => render(<OzetSayfasi />)],
    ["CocukKarsilamaSayfasi", () => render(<CocukKarsilamaSayfasi />)],
  ])("%s sayfasında 'Matematik ve Türkçe' geçmez", (_ad, ciz) => {
    const { container } = ciz();
    expect(container.textContent).not.toMatch(/Matematik ve Türkçe/i);
  });

  it("TanitimSayfasi, VeliSayfasi ve FiyatlarIcerik dört dersi birlikte gösterir", () => {
    const tanitim = render(<TanitimSayfasi />);
    expect(tanitim.container.textContent).toContain(
      "Matematik, Türkçe, Fen ve Sosyal",
    );
    cleanup();

    const veli = render(<VeliSayfasi />);
    expect(veli.container.textContent).toContain(
      "Matematik, Türkçe, Fen ve Sosyal",
    );
    cleanup();

    const fiyat = render(<FiyatlarIcerik />);
    expect(fiyat.container.textContent).toContain(
      "Matematik, Türkçe, Fen ve Sosyal",
    );
  });
});
