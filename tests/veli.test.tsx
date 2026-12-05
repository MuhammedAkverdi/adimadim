import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnaSayfa from "@/app/page";
import FiyatlarSayfasi from "@/app/(site)/fiyatlar/page";
import VeliSayfasi from "@/app/(veli)/veli/page";
import { AKTIF_ODEV_STORAGE_KEY } from "@/components/parent";
import { oturumKullan, planOku } from "@/lib/plan";
import matematikOrnek from "../fixtures/matematik-bolme.json";
import turkceOrnek from "../fixtures/turkce-okuma.json";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

beforeEach(() => {
  pushMock.mockReset();
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function sahteDosyaSec(container: HTMLElement) {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  expect(input).not.toBeNull();
  const dosya = new File(["sahte-gorsel"], "odev-sayfasi.jpg", {
    type: "image/jpeg",
  });
  fireEvent.change(input!, { target: { files: [dosya] } });
  return dosya;
}

describe("/veli paneli", () => {
  it("hata yanıtında mesajı gösterir ve localStorage'a ödev yazmaz", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({
        durum: "hata",
        kod: "okunamadi",
        mesaj: "Fotoğraf bulanık görünüyor, daha aydınlık çekebilir misin?",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    await waitFor(() => {
      expect(
        screen.getByText(
          "Fotoğraf bulanık görünüyor, daha aydınlık çekebilir misin?",
        ),
      ).toBeTruthy();
    });

    expect(window.localStorage.getItem(AKTIF_ODEV_STORAGE_KEY)).toBeNull();
    expect(screen.queryByRole("button", { name: "Çocuğa ver" })).toBeNull();
  });

  it("negatif: şemaya uymayan yanıtta ({durum:'tamam'} ödevsiz) genel hata gösterir ve yazmaz", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ durum: "tamam" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "beklenmedik bir biçimde",
      );
    });

    expect(window.localStorage.getItem(AKTIF_ODEV_STORAGE_KEY)).toBeNull();
    expect(screen.queryByRole("button", { name: "Çocuğa ver" })).toBeNull();
  });

  it("tamam yanıtında adimadim.odev.aktif yazar ve Çocuğa ver doğru rotaya gider (matematik)", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        durum: "tamam",
        odev: matematikOrnek,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    const cocugaVer = await screen.findByRole("button", {
      name: "Çocuğa ver",
    });

    const kayitli = window.localStorage.getItem(AKTIF_ODEV_STORAGE_KEY);
    expect(kayitli).not.toBeNull();
    expect(JSON.parse(kayitli!).baslik).toBe(matematikOrnek.baslik);

    fireEvent.click(cocugaVer);
    expect(pushMock).toHaveBeenCalledWith("/cocuk/matematik");
  });

  it("tamam yanıtında Türkçe ödev için /cocuk/turkce rotasına gider", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        durum: "tamam",
        odev: turkceOrnek,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    const cocugaVer = await screen.findByRole("button", {
      name: "Çocuğa ver",
    });
    fireEvent.click(cocugaVer);
    expect(pushMock).toHaveBeenCalledWith("/cocuk/turkce");
  });

  it("negatif: haftalık hak bitmişken Çocuğa ver paywall gösterir ve yönlendirmez", async () => {
    oturumKullan();
    oturumKullan();
    oturumKullan();

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        durum: "tamam",
        odev: matematikOrnek,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    const cocugaVer = await screen.findByRole("button", {
      name: "Çocuğa ver",
    });
    fireEvent.click(cocugaVer);

    expect(pushMock).not.toHaveBeenCalled();
    expect(
      screen.getByRole("alert", { name: "Haftalık oturum hakkı doldu" }),
    ).toBeTruthy();
    const fiyatLink = screen.getByRole("link", { name: "Aile planlarını gör" });
    expect(fiyatLink.getAttribute("href")).toBe("/fiyatlar");
  });

  it("demo bağlantılarını, özet bağlantısını ve gizlilik notunu içerir", () => {
    render(<VeliSayfasi />);

    expect(
      screen.getByRole("link", { name: "Matematik örneği" }).getAttribute("href"),
    ).toBe("/cocuk/matematik?demo=1");
    expect(
      screen.getByRole("link", { name: "Türkçe örneği" }).getAttribute("href"),
    ).toBe("/cocuk/turkce?demo=1");
    expect(
      screen.getByRole("link", { name: "Son oturum özeti" }).getAttribute("href"),
    ).toBe("/ozet");
    expect(
      screen.getByText(
        "Fotoğraf sunucuda saklanmaz; çalışma verisi yalnız bu cihazda tutulur.",
      ),
    ).toBeTruthy();
  });

  it("atlanan_soru_sayisi 2 iken ödev hazır kartında sakin not görünür", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        durum: "tamam",
        odev: matematikOrnek,
        atlanan_soru_sayisi: 2,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    await waitFor(() => {
      expect(
        screen.getByText(
          "2 soru hazırlanamadı — onları defterden birlikte yapabilirsiniz.",
        ),
      ).toBeTruthy();
    });
  });

  it("negatif: atlanan_soru_sayisi 0 veya yokken atlanan soru notu görünmez", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          durum: "tamam",
          odev: matematikOrnek,
          atlanan_soru_sayisi: 0,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          durum: "tamam",
          odev: matematikOrnek,
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));
    await screen.findByRole("button", { name: "Çocuğa ver" });
    expect(screen.queryByText(/soru hazırlanamadı/i)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));
    await screen.findByRole("button", { name: "Çocuğa ver" });
    expect(screen.queryByText(/soru hazırlanamadı/i)).toBeNull();
  });
});

describe("/fiyatlar sayfası", () => {
  it("negatif: sayfada kart numarası veya CVV gibi hiçbir input alanı yoktur", () => {
    const { container } = render(<FiyatlarSayfasi />);

    expect(container.querySelectorAll("input").length).toBe(0);
    expect(
      screen.getAllByText(/Demo sürüm — gerçek ödeme alınmaz/i).length,
    ).toBeGreaterThan(0);

    // Aile planı seçilip ödeme simülasyonu açıldığında da input yoktur
    fireEvent.click(screen.getByRole("button", { name: "Aile planını seç" }));
    expect(container.querySelectorAll("input").length).toBe(0);
  });

  it("Aile planı ödeme simülasyonu planı kaydeder ve /veli rotasına gider", () => {
    render(<FiyatlarSayfasi />);

    fireEvent.click(screen.getByRole("button", { name: "Aile planını seç" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Demo: ödemeyi simüle et" }),
    );

    expect(planOku()).toEqual({ tur: "aile_aylik" });
    expect(screen.getByText("Demo: ödeme simüle edildi")).toBeTruthy();
    expect(pushMock).toHaveBeenCalledWith("/veli");
  });
});

describe("/ tanıtım sayfası", () => {
  it("3 adımı, Sokratik vaadi, kaynaklı DEHB cümlesini ve CTA bağlantılarını içerir", () => {
    render(<AnaSayfa />);

    expect(screen.getByText("Fotoğrafını çek")).toBeTruthy();
    expect(screen.getByText("Tek kartlara bölünsün")).toBeTruthy();
    expect(screen.getByText("Çocuğun kendi çözsün")).toBeTruthy();
    expect(screen.getAllByText("Cevabı vermez, düşündürür").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        "Türkiye'de 2–4. sınıf öğrencileriyle yapılan ulusal bir çalışmada DEHB yaygınlığı %12,4 bulundu (Ercan ve ark., 2022).",
      ),
    ).toBeTruthy();

    expect(
      screen.getByRole("link", { name: "Hemen dene" }).getAttribute("href"),
    ).toBe("/veli");
    expect(
      screen
        .getAllByRole("link", { name: "Fiyatlar" })
        .some((el) => el.getAttribute("href") === "/fiyatlar"),
    ).toBe(true);
  });
});
