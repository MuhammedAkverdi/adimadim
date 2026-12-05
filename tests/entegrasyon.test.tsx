import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import KutlamaSayfasi from "@/app/cocuk/bitti/page";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import TurkceSayfasi from "@/app/cocuk/turkce/page";
import { MatematikIstemci } from "@/app/cocuk/matematik/MatematikIstemci";
import BulunamadiSayfasi from "@/app/not-found";
import VeliSayfasi from "@/app/(veli)/veli/page";
import { cevabiIceriyorMu } from "@/lib/metin";
import { aktifOturum, oturumlariOku } from "@/lib/session/oturum";
import matematikOrnek from "../fixtures/matematik-bolme.json";
import turkceOrnek from "../fixtures/turkce-okuma.json";

const pushMock = vi.fn();
let sorgu = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => new URLSearchParams(sorgu),
}));

const ODEV = "adimadim.odev.aktif";

beforeEach(() => {
  sorgu = "";
  pushMock.mockReset();
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const tikla = (ad: string | RegExp) => fireEvent.click(screen.getByRole("button", { name: ad }));
const baglanti = (ad: string | RegExp) =>
  screen.getByRole("link", { name: ad }).getAttribute("href");

describe("/cocuk karşılama", () => {
  it.each([
    ["boş depo", null],
    ["bozuk JSON", "{bozuk"],
    ["geçersiz ödev", '{"surum":1}'],
  ])("%s → velinden iste, çökmez", (_ad, ham) => {
    if (ham !== null) window.localStorage.setItem(ODEV, ham);
    render(<CocukKarsilamaSayfasi />);
    expect(screen.getByText("Velinden ödev fotoğrafı çekmesini iste.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Ödevine başla" })).toBeNull();
    expect(baglanti("Örnek ödevle dene")).toBe("/cocuk/matematik?demo=1");
  });

  it.each([
    [matematikOrnek, "/cocuk/matematik"],
    [turkceOrnek, "/cocuk/turkce"],
  ])("geçerli ödev ders rotasına bağlanır", (odev, rota) => {
    window.localStorage.setItem(ODEV, JSON.stringify(odev));
    render(<CocukKarsilamaSayfasi />);
    expect(baglanti("Ödevine başla")).toBe(rota);
    tikla("Profil ve ayarlar");
    expect(screen.getByRole("switch", { name: "Odak modu" })).toBeTruthy();
    const erkekSes = screen.getByRole("radio", { name: "Erkek sesi" });
    fireEvent.click(erkekSes);
    expect(window.localStorage.getItem("adimadim.ses")).toBe("erkek");
  });
});

function oturumKaydet(baslangic: number, bitti = true) {
  window.localStorage.setItem(
    "adimadim.oturumlar",
    JSON.stringify([
      {
        id: "o1",
        ders: "matematik",
        baslangic,
        olaylar: [
          { tip: "cevap_verildi", soru_id: "s1", dogru: true, zaman: baslangic },
          { tip: "kendin_isaretledi", soru_id: "s2", zaman: baslangic },
          ...(bitti ? [{ tip: "oturum_bitti", zaman: baslangic }] : []),
        ],
      },
    ]),
  );
}

describe("/cocuk/bitti", () => {
  it("bugünkü oturumdan sayıyı, yıldızı ve bağlantıları gösterir", () => {
    oturumKaydet(Date.now());
    render(<KutlamaSayfasi />);
    expect(screen.getByText("Bugün 2 soruyu kendin çözdün!")).toBeTruthy();
    expect(screen.getByTestId("star-burst")).toBeTruthy();
    expect(baglanti("Veline göster")).toBe("/ozet");
    expect(baglanti("Ana ekran")).toBe("/cocuk");
  });

  it.each([
    ["oturum yok", () => {}],
    ["dünkü oturum", () => oturumKaydet(Date.now() - 48 * 3600_000)],
    ["yarım oturum", () => oturumKaydet(Date.now(), false)],
  ])("negatif: %s → nötr metin, sayı yok", (_ad, hazirla) => {
    hazirla();
    render(<KutlamaSayfasi />);
    expect(screen.getByText("Bugün çalışmaya hazırız")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/\d/);
    expect(screen.queryByTestId("star-burst")).toBeNull();
  });

  it("negatif: Odak modunda yıldız patlaması yok", () => {
    document.documentElement.dataset.mod = "odak";
    oturumKaydet(Date.now());
    render(<KutlamaSayfasi />);
    expect(screen.getByText("Harika iş çıkardın!")).toBeTruthy();
    expect(screen.queryByTestId("star-burst")).toBeNull();
  });
});

describe("Türkçe akışı: tek cevap kontrolü", () => {
  const kutu = () => screen.getByRole("textbox", { name: "Cevabın" });
  const cevapla = (metin: string) => {
    fireEvent.change(kutu(), { target: { value: metin } });
    tikla("Kontrol et");
  };
  const denemeler = () => aktifOturum()!.olaylar.filter((o) => o.tip === "cevap_verildi");

  beforeEach(() => {
    sorgu = "demo=1";
    render(<TurkceSayfasi />);
    tikla("Okudum, sorulara geç");
  });

  it("negatif: boş girdi uyarır ve deneme sayılmaz; doğru cevap yine çalışır", () => {
    for (const bos of ["", "   ", "", "  "]) {
      cevapla(bos);
      expect(screen.getByRole("status").textContent).toBe("Cevabı kutuya yazar mısın?");
    }
    expect(denemeler()).toHaveLength(0);
    expect(kutu()).toHaveProperty("disabled", false);
    cevapla("cumartesi günü");
    expect(screen.getByRole("status").textContent).toContain("Harika");
  });

  it("negatif: 3 yanlıştan sonra cevap görünmez", () => {
    cevapla("pazar");
    cevapla("");
    cevapla("salı");
    cevapla("cuma");
    expect(denemeler()).toHaveLength(3);
    expect(screen.getByRole("status").textContent).toContain("velinle birlikte bakın");
    expect(cevabiIceriyorMu(document.body.textContent ?? "", "cumartesi")).toBe(false);
  });
});

describe("matematik akışı: oturum modülü", () => {
  it("bitince oturumu arşivler ve /cocuk/bitti'ye gider", () => {
    window.localStorage.setItem(
      ODEV,
      JSON.stringify({ ...matematikOrnek, sorular: [matematikOrnek.sorular[0]] }),
    );
    render(<MatematikIstemci />);
    expect(aktifOturum()?.ders).toBe("matematik");

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: matematikOrnek.sorular[0].dogru_cevap },
    });
    tikla("Kontrol et");
    expect(pushMock).not.toHaveBeenCalled();
    tikla("Bitir");

    expect(pushMock).toHaveBeenCalledWith("/cocuk/bitti");
    expect(aktifOturum()).toBeNull();
    expect(oturumlariOku()).toHaveLength(1);
    expect(oturumlariOku()[0].olaylar.map((o) => o.tip)).toEqual([
      "kart_basladi",
      "cevap_verildi",
      "oturum_bitti",
    ]);
  });
});

function hazirlaBaslat() {
  const { container } = render(<VeliSayfasi />);
  const dosya = new File(["x"], "odev.jpg", { type: "image/jpeg" });
  fireEvent.change(container.querySelector('input[type="file"]')!, {
    target: { files: [dosya] },
  });
  tikla("Ödevi hazırla");
}

const yanitla = (govde: unknown) => ({ json: async () => govde });
const YEDEK = /Örnek ödevle devam et/;

describe("veli bekleme ekranı ve yedek demo", () => {
  it.each(["ag", "kota"])("'%s' hatasında yedek demo görünür", async (kod) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(yanitla({ durum: "hata", kod, mesaj: "Olmadı." })));
    hazirlaBaslat();
    await screen.findByRole("button", { name: "Tekrar dene" });
    tikla(YEDEK);
    expect(pushMock).toHaveBeenCalledWith("/cocuk/matematik?demo=1");
  });

  it("fetch fırlatırsa (internet yok) yedek demo görünür", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    hazirlaBaslat();
    expect(await screen.findByRole("button", { name: YEDEK })).toBeTruthy();
  });

  it("negatif: 'gecersiz_cikti' hatasında yalnız Tekrar dene var", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(yanitla({ durum: "hata", kod: "gecersiz_cikti", mesaj: "Olmadı." }));
    vi.stubGlobal("fetch", fetchMock);
    hazirlaBaslat();
    await screen.findByRole("button", { name: "Tekrar dene" });
    expect(screen.queryByRole("button", { name: YEDEK })).toBeNull();
    tikla("Tekrar dene");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("negatif: Vazgeç isteği iptal eder; geç gelen yanıt ödev yazmaz", async () => {
    let coz: (v: unknown) => void = () => {};
    const fetchMock = vi.fn().mockImplementation(
      () => new Promise((resolve) => (coz = resolve)),
    );
    vi.stubGlobal("fetch", fetchMock);
    hazirlaBaslat();

    expect(
      screen.getByText("Ödevini küçük kartlara bölüyorum… Bu genelde 20–60 saniye sürer."),
    ).toBeTruthy();
    expect(
      screen.getByText("Sayfa uzunsa biraz daha sürebilir; bu ekranda kalabilirsin."),
    ).toBeTruthy();
    expect(screen.queryByText(/yaklaşık 20 saniye/i)).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const sinyal = fetchMock.mock.calls[0][1].signal as AbortSignal;
    expect(sinyal.aborted).toBe(false);

    tikla("Vazgeç");
    expect(sinyal.aborted).toBe(true);
    coz(yanitla({ durum: "tamam", odev: matematikOrnek }));
    await new Promise((r) => setTimeout(r, 0));

    expect(window.localStorage.getItem(ODEV)).toBeNull();
    expect(screen.queryByRole("button", { name: "Çocuğa ver" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Vazgeç" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("404", () => {
  it("404 sayfası ana sayfaya bağlanır", () => {
    render(<BulunamadiSayfasi />);
    expect(screen.getByText("Bu sayfa kaybolmuş")).toBeTruthy();
    expect(baglanti("Ana sayfaya dön")).toBe("/");
  });
});
