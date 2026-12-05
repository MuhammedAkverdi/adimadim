import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TanitimSayfasi from "@/app/(site)/tanitim/page";
import FiyatlarSayfasi from "@/app/(site)/fiyatlar/page";
import VeliSayfasi from "@/app/(veli)/veli/page";
import { AKTIF_ODEV_STORAGE_KEY } from "@/components/parent";
import {
  ODEV_FOTO_STORAGE_KEY,
  odevFotoYaz,
} from "@/components/parent/fotoKucult";
import {
  GUNLUK_YUKLEME_STORAGE_KEY,
  gunlukYuklemeArtir,
  yerelTarihAnahtari,
} from "@/components/parent/gunlukSinir";
import { PLAN_KULLANIM_STORAGE_KEY, planOku, planYaz } from "@/lib/plan";
import { SES_ORNEK_METIN, SES_TERCIHI_ANAHTARI } from "@/lib/ses/ayar";
import * as sesIstemci from "@/lib/ses/istemci";
import matematikOrnek from "../fixtures/matematik-bolme.json";
import turkceOrnek from "../fixtures/turkce-okuma.json";

const pushMock = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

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
  sesIstemci.sesIstemcisiniSifirla();
  window.history.pushState({}, "", "/");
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

  it("negatif: ücretsiz planda günlük 1 hak doluyken Ödevi hazırla fetch çağırmaz, paywall ve Planları incele bağlantısı görünür", async () => {
    gunlukYuklemeArtir();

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

    const hazirlaButon = screen.getByRole<HTMLButtonElement>("button", {
      name: "Ödevi hazırla",
    });
    expect(hazirlaButon.disabled).toBe(true);
    fireEvent.click(hazirlaButon);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(AKTIF_ODEV_STORAGE_KEY)).toBeNull();
    expect(screen.queryByRole("button", { name: "Çocuğa ver" })).toBeNull();
    expect(pushMock).not.toHaveBeenCalled();
    const paywall = screen.getByRole("alert", {
      name: "Günlük ödev hakkı doldu",
    });
    expect(paywall).toBeTruthy();
    expect(paywall.textContent).toContain("Bugünkü 1 ödev hakkın tamamlandı");
    expect(paywall.textContent).toContain("günde 15 ödeve kadar");
    expect(paywall.textContent).not.toMatch(/3 ödev/i);
    expect(paywall.textContent).not.toMatch(/\b50\b/);
    expect(
      screen.getByText(
        "Bugünlük 1 ödev hakkın doldu. Yarın yeniden yükleyebilir ya da Aile planına geçebilirsin.",
      ),
    ).toBeTruthy();
    const fiyatLink = screen.getByRole("link", { name: "Aile planlarını gör" });
    expect(fiyatLink.getAttribute("href")).toBe("/fiyatlar");
    const planInceleLinkleri = screen.getAllByRole("link", {
      name: "Planları incele",
    });
    expect(planInceleLinkleri.length).toBeGreaterThanOrEqual(1);
    expect(
      planInceleLinkleri.every((el) => el.getAttribute("href") === "/fiyatlar"),
    ).toBe(true);
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    expect(
      screen.getAllByRole("link", { name: "Planları incele" }).length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("eski haftalık kota (adimadim.plan.kullanim = 3) ücretsiz planda yeni günde yüklemeyi engellemez", async () => {
    window.localStorage.setItem(
      PLAN_KULLANIM_STORAGE_KEY,
      JSON.stringify({ hafta: "2026-W49", sayi: 3 }),
    );
    window.localStorage.setItem(
      GUNLUK_YUKLEME_STORAGE_KEY,
      JSON.stringify({ tarih: "2020-01-01", sayi: 3 }),
    );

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
    expect(screen.getByText("Bugün kalan: 1 ödev hakkı")).toBeTruthy();
    expect(container.textContent).not.toMatch(/Haftada 3/i);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    const cocugaVer = await screen.findByRole("button", {
      name: "Çocuğa ver",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Bugün kalan: 0 ödev hakkı")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    expect(screen.getByText("Bugün 1/1 ödev hakkı")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));

    fireEvent.click(cocugaVer);
    expect(pushMock).toHaveBeenCalledWith("/cocuk/matematik");
  });

  it("kota hatasında yoğunluk metni ve yedek demo butonu görünür, internet metni çıkmaz", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({
        durum: "hata",
        kod: "kota",
        mesaj: "Sunucu yoğunluğu",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    await waitFor(() => {
      expect(
        screen.getByText(
          "Şu an çok yoğunuz. Biraz sonra tekrar dene ya da örnek ödevle devam et.",
        ),
      ).toBeTruthy();
    });

    expect(screen.queryByText(/İnternet sorunu mu var/i)).toBeNull();
    const demoButon = screen.getByRole("button", {
      name: "Örnek ödevle devam et",
    });
    fireEvent.click(demoButon);
    expect(pushMock).toHaveBeenCalledWith("/cocuk/matematik?demo=1");
  });

  it("ag hatasında mevcut internet uyarısı ve yedek demo metni değişmeden kalır", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    await waitFor(() => {
      expect(
        screen.getByText(
          "Ödev gönderilirken bağlantı hatası oluştu. İnternetini kontrol edip tekrar dene.",
        ),
      ).toBeTruthy();
    });

    expect(
      screen.getByRole("button", {
        name: "İnternet sorunu mu var? Örnek ödevle devam et",
      }),
    ).toBeTruthy();
  });

  it("/veli?plan=guncellendi ile açıldığında Aile planı etkin (demo) bandı görünür", () => {
    planYaz("aile_aylik");
    window.history.pushState({}, "", "/veli?plan=guncellendi");
    render(<VeliSayfasi />);

    expect(screen.getByText("Aile planı etkin (demo)")).toBeTruthy();
  });

  it("negatif: plan parametresi yokken Aile planı etkin (demo) bandı görünmez ve mevcut plan değişmez", () => {
    planYaz("aile_aylik");
    window.history.pushState({}, "", "/veli");
    render(<VeliSayfasi />);

    expect(planOku()).toEqual({ tur: "aile_aylik" });
    expect(window.location.search).toBe("");
    expect(screen.queryByText("Aile planı etkin (demo)")).toBeNull();
  });

  it("/veli?plan_sec=aile_yillik planı uygular, URL'den plan_sec silinir, bant görünür ve yeniden yüklemede tekrar uygulanmaz", () => {
    window.history.pushState({}, "", "/veli?plan_sec=aile_yillik");
    const { unmount } = render(<VeliSayfasi />);

    expect(planOku()).toEqual({ tur: "aile_yillik" });
    expect(window.location.search).toBe("?plan=guncellendi");
    expect(window.location.search).not.toContain("plan_sec");
    expect(screen.getByText("Aile Yıllık planı etkin (demo)")).toBeTruthy();
    expect(screen.getByText("Bugün kalan: 15 ödev hakkı")).toBeTruthy();

    // Yeniden yükleme simülasyonu: plan_sec URL'den silindiği için ikinci kez uygulanmaz.
    unmount();
    planYaz("ucretsiz");
    render(<VeliSayfasi />);
    expect(planOku()).toEqual({ tur: "ucretsiz" });
  });

  it("negatif: /veli?plan_sec=hack geçersiz değerinde plan değişmez, plan_sec URL'den silinir ve bant görünmez", () => {
    window.history.pushState({}, "", "/veli?plan_sec=hack");
    render(<VeliSayfasi />);

    expect(planOku()).toEqual({ tur: "ucretsiz" });
    expect(window.location.search).toBe("");
    expect(screen.queryByText("Aile planı etkin (demo)")).toBeNull();
  });

  it("negatif: /veli?plan_sec= boş değerinde mevcut plan değişmez ve plan_sec URL'den silinir", () => {
    planYaz("aile_aylik");
    window.history.pushState({}, "", "/veli?plan_sec=");
    render(<VeliSayfasi />);

    expect(planOku()).toEqual({ tur: "aile_aylik" });
    expect(window.location.search).toBe("");
    expect(screen.queryByText("Aile planı etkin (demo)")).toBeNull();
  });

  it("demo bağlantılarını, özet bağlantısını ve gizlilik notunu içerir", () => {
    render(<VeliSayfasi />);

    expect(
      screen.getByRole("link", { name: "Son oturum özeti" }).getAttribute("href"),
    ).toBe("/ozet");
    expect(
      screen.getByText(
        "Fotoğraf yalnız bu cihazda tutulur; sunucuda saklanmaz.",
      ),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    expect(
      screen.getByRole("link", { name: "Matematik örneği" }).getAttribute("href"),
    ).toBe("/cocuk/matematik?demo=1");
    expect(
      screen.getByRole("link", { name: "Türkçe örneği" }).getAttribute("href"),
    ).toBe("/cocuk/turkce?demo=1");
  });

  it("negatif: yanıtta atlanan_soru_sayisi 2 olsa bile çıkarıldı/atlandı/hazırlanamadı bildirimi gösterilmez", async () => {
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

    await screen.findByRole("button", { name: "Çocuğa ver" });
    expect(
      screen.queryByText(/çıkarıldı|atlandı|hazırlanamadı/i),
    ).toBeNull();
    expect(container.textContent).not.toMatch(
      /çıkarıldı|atlandı|hazırlanamadı/i,
    );
  });

  it("negatif: atlanan_soru_sayisi 0 veya yokken de atlanan soru bildirimi görünmez", async () => {
    planYaz("aile_aylik");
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
    expect(
      screen.queryByText(/çıkarıldı|atlandı|hazırlanamadı/i),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));
    await screen.findByRole("button", { name: "Çocuğa ver" });
    expect(
      screen.queryByText(/çıkarıldı|atlandı|hazırlanamadı/i),
    ).toBeNull();
  });

  it("ödev hazır olunca küçültülmüş fotoğrafı adimadim.odev.foto anahtarına data URL olarak yazar ve Cevap Kalkanı metni görünmez", async () => {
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
    expect(screen.queryByText(/Cevap Kalkanı/i)).toBeNull();
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));
    await screen.findByRole("button", { name: "Çocuğa ver" });

    const kayitliFoto = window.localStorage.getItem(ODEV_FOTO_STORAGE_KEY);
    expect(kayitliFoto).not.toBeNull();
    expect(kayitliFoto?.startsWith("data:image/jpeg;base64,")).toBe(true);
    expect(screen.queryByText(/Cevap Kalkanı/i)).toBeNull();
  });

  it("negatif: ders seçimi yoktur ve gönderilen FormData her zaman ders=otomatik taşır", async () => {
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

    expect(screen.queryByRole("radiogroup", { name: "Ders seçimi" })).toBeNull();
    expect(screen.queryByRole("radio", { name: "Matematik" })).toBeNull();
    expect(screen.queryByRole("radio", { name: "Türkçe" })).toBeNull();
    expect(screen.queryByRole("radio", { name: "Otomatik" })).toBeNull();

    sahteDosyaSec(container);
    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));
    await screen.findByRole("button", { name: "Çocuğa ver" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = fetchMock.mock.calls[0][1]?.body as FormData;
    expect(body.get("ders")).toBe("otomatik");
    expect(
      screen.getByText(`Matematik · ${matematikOrnek.sorular.length} soru kartı`),
    ).toBeTruthy();
  });

  it("negatif: ücretsiz planda 1 başarılı yüklemeden sonra 2. istekte fetch çağrılmaz, buton pasif olur, paywall ve mesaj görünür", async () => {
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
    expect(screen.getByText("Bugün kalan: 1 ödev hakkı")).toBeTruthy();
    sahteDosyaSec(container);

    const hazirlaButon = screen.getByRole<HTMLButtonElement>("button", {
      name: "Ödevi hazırla",
    });

    fireEvent.click(hazirlaButon);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Bugün kalan: 0 ödev hakkı")).toBeTruthy();
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    expect(screen.getByText("Bugün 1/1 ödev hakkı")).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Kapat" }),
    );

    expect(hazirlaButon.disabled).toBe(true);
    expect(
      screen.getByText(
        "Bugünlük 1 ödev hakkın doldu. Yarın yeniden yükleyebilir ya da Aile planına geçebilirsin.",
      ),
    ).toBeTruthy();

    // Yeni fotoğraf seçildiğinde paywall görünür ve 2. yükleme engellenir
    sahteDosyaSec(container);
    expect(
      screen.getByRole("alert", { name: "Günlük ödev hakkı doldu" }),
    ).toBeTruthy();
    fireEvent.click(hazirlaButon);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("Aile planında 1 sonrası devam eder, 14'te kalan 1 olur, 15. yüklemede durur (16. engellenir) ve paywall açılmaz", async () => {
    planYaz("aile_aylik");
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
    expect(screen.getByText("Bugün kalan: 15 ödev hakkı")).toBeTruthy();
    sahteDosyaSec(container);

    const hazirlaButon = screen.getByRole<HTMLButtonElement>("button", {
      name: "Ödevi hazırla",
    });

    for (let i = 1; i <= 4; i++) {
      fireEvent.click(hazirlaButon);
      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledTimes(i);
        expect(
          screen.getByText(`Bugün kalan: ${15 - i} ödev hakkı`),
        ).toBeTruthy();
      });
    }
    expect(hazirlaButon.disabled).toBe(false);

    // 14'e getirip kalan 1 olduğunu doğrula, 15. yüklemeyi tamamla → 16. engellenmeli
    window.localStorage.setItem(
      GUNLUK_YUKLEME_STORAGE_KEY,
      JSON.stringify({ tarih: yerelTarihAnahtari(), sayi: 14 }),
    );
    window.dispatchEvent(
      new StorageEvent("storage", { key: GUNLUK_YUKLEME_STORAGE_KEY }),
    );
    await waitFor(() => {
      expect(screen.getByText("Bugün kalan: 1 ödev hakkı")).toBeTruthy();
    });
    expect(hazirlaButon.disabled).toBe(false);

    fireEvent.click(hazirlaButon);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(5);
      expect(screen.getByText("Bugün kalan: 0 ödev hakkı")).toBeTruthy();
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    expect(screen.getByText("Bugün 15/15 ödev hakkı")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));

    expect(hazirlaButon.disabled).toBe(true);
    expect(
      screen.getByText("Bugünlük 15 ödev sınırına ulaştın. Yarın devam edelim."),
    ).toBeTruthy();
    expect(
      screen.queryByRole("alert", { name: "Günlük ödev hakkı doldu" }),
    ).toBeNull();

    fireEvent.click(hazirlaButon);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("negatif: hata yanıtı günlük yükleme hakkını düşürmez", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({
        durum: "hata",
        kod: "okunamadi",
        mesaj: "Fotoğraf okunamadı.",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));
    await waitFor(() => {
      expect(screen.getByText("Fotoğraf okunamadı.")).toBeTruthy();
    });

    expect(screen.getByText("Bugün kalan: 1 ödev hakkı")).toBeTruthy();
    expect(
      screen.queryByText(
        "Bugünlük 1 ödev hakkın doldu. Yarın yeniden yükleyebilir ya da Aile planına geçebilirsin.",
      ),
    ).toBeNull();
  });

  it("negatif: 2 MB üstü data URL adimadim.odev.foto anahtarına yazılmaz", async () => {
    const buyukDataUrl = `data:image/jpeg;base64,${"A".repeat(2 * 1024 * 1024)}`;
    expect(odevFotoYaz(buyukDataUrl)).toBe(false);
    expect(window.localStorage.getItem(ODEV_FOTO_STORAGE_KEY)).toBeNull();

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
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    const buyukDosya = new File(
      [new Uint8Array(2 * 1024 * 1024 + 10)],
      "cok-buyuk.jpg",
      { type: "image/jpeg" },
    );
    fireEvent.change(input!, { target: { files: [buyukDosya] } });

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));
    await screen.findByRole("button", { name: "Çocuğa ver" });

    expect(window.localStorage.getItem(ODEV_FOTO_STORAGE_KEY)).toBeNull();
  });

  it("negatif: localStorage.setItem hata fırlatırsa akış bozulmaz ve ödev hazır görünür", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        durum: "tamam",
        odev: matematikOrnek,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError", "QuotaExceededError");
    });

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));
    const cocugaVer = await screen.findByRole("button", {
      name: "Çocuğa ver",
    });

    expect(cocugaVer).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("yeni ödev hazırlanmaya başlarken eski adimadim.odev.foto anahtarı silinir", async () => {
    window.localStorage.setItem(
      ODEV_FOTO_STORAGE_KEY,
      "data:image/jpeg;base64,eski",
    );

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({
        durum: "hata",
        kod: "okunamadi",
        mesaj: "Fotoğraf okunamadı.",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    sahteDosyaSec(container);

    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    await waitFor(() => {
      expect(screen.getByText("Fotoğraf okunamadı.")).toBeTruthy();
    });

    expect(window.localStorage.getItem(ODEV_FOTO_STORAGE_KEY)).toBeNull();
  });

  it("Adım'ın sesi: Erkek sesi seçilince localStorage 'erkek' olur ve Dinle sesliOku'yu Puck ile çağırır", () => {
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);
    const durdurSpy = vi.spyOn(sesIstemci, "durdur");

    const { unmount } = render(<VeliSayfasi />);
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );

    const kadinRadio = screen.getByRole("radio", { name: "Kadın sesi" });
    const erkekRadio = screen.getByRole("radio", { name: "Erkek sesi" });
    expect(kadinRadio.getAttribute("aria-checked")).toBe("true");
    expect(erkekRadio.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(erkekRadio);
    expect(window.localStorage.getItem(SES_TERCIHI_ANAHTARI)).toBe("erkek");
    expect(erkekRadio.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Dinle" }));
    expect(sesliOkuSpy).toHaveBeenCalledWith(SES_ORNEK_METIN, { ses: "Puck" });

    unmount();
    expect(durdurSpy).toHaveBeenCalled();
  });

  it("Çıkış düğmesi DELETE /api/veli-giris sonrası window.location.replace('/') çağırır", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    });
    vi.stubGlobal("fetch", fetchMock);

    const replaceMock = vi.fn<(url: string | URL) => void>();
    vi.stubGlobal("location", {
      href: window.location.href,
      origin: window.location.origin,
      pathname: "/veli",
      search: "",
      hash: "",
      assign: vi.fn(),
      replace: replaceMock,
      reload: vi.fn(),
    });

    render(<VeliSayfasi />);
    fireEvent.click(screen.getByRole("button", { name: "Profil ve ayarlar" }));
    fireEvent.click(screen.getByRole("button", { name: "Çıkış yap" }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledTimes(1);
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/veli-giris", {
      method: "DELETE",
    });
    expect(replaceMock).toHaveBeenCalledWith("/");
    expect(pushMock).not.toHaveBeenCalled();
  });
});

describe("/veli fotoğraf seçimi", () => {
  const UYARI = "Bu dosya bir fotoğraf değil. JPG, PNG veya WEBP seçer misin?";
  const asilCreate = URL.createObjectURL;
  const asilRevoke = URL.revokeObjectURL;
  let createMock: ReturnType<typeof vi.fn<(nesne: Blob) => string>>;
  let revokeMock: ReturnType<typeof vi.fn<(url: string) => void>>;

  beforeEach(() => {
    let sayac = 0;
    createMock = vi.fn<(nesne: Blob) => string>(
      () => `blob:onizleme-${++sayac}`,
    );
    revokeMock = vi.fn<(url: string) => void>();
    URL.createObjectURL = createMock;
    URL.revokeObjectURL = revokeMock;
  });

  afterEach(() => {
    cleanup();
    URL.createObjectURL = asilCreate;
    URL.revokeObjectURL = asilRevoke;
  });

  const resim = (ad: string) => new File(["x"], ad, { type: "image/png" });
  const metin = () => new File(["x"], "notlar.txt", { type: "text/plain" });

  function ogeler(container: HTMLElement) {
    return {
      alan: container.querySelector<HTMLLabelElement>("label[for]")!,
      input: container.querySelector<HTMLInputElement>('input[type="file"]')!,
      buton: screen.getByRole<HTMLButtonElement>("button", {
        name: "Ödevi hazırla",
      }),
    };
  }

  const birak = (alan: HTMLElement, dosya: File) =>
    fireEvent.drop(alan, { dataTransfer: { files: [dosya] } });

  const secilenMetniBul = (ad: string) =>
    screen.getByText(
      (_icerik, oge) =>
        oge?.tagName === "SPAN" &&
        oge.textContent === `Seçilen fotoğraf: ${ad}`,
    );

  it("alana resim bırakınca ad ve önizleme görünür, buton aktif olur", () => {
    const { container } = render(<VeliSayfasi />);
    const { alan, buton } = ogeler(container);
    expect(buton.disabled).toBe(true);

    birak(alan, resim("birakilan.png"));

    expect(secilenMetniBul("birakilan.png")).toBeTruthy();
    expect(
      screen.getByAltText("Seçilen fotoğrafın önizlemesi").getAttribute("src"),
    ).toBe("blob:onizleme-1");
    expect(screen.getByText(/^Değiştir/)).toBeTruthy();
    expect(buton.disabled).toBe(false);
  });

  it("negatif: resim olmayan dosya bırakılınca uyarı görünür, buton pasif kalır", () => {
    const { container } = render(<VeliSayfasi />);
    const { alan, buton } = ogeler(container);

    birak(alan, metin());

    expect(screen.getByRole("alert").textContent).toBe(UYARI);
    expect(buton.disabled).toBe(true);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("negatif: input'tan resim olmayan dosya seçilince aynı uyarı çıkar", () => {
    const { container } = render(<VeliSayfasi />);
    const { input, buton } = ogeler(container);

    fireEvent.change(input, { target: { files: [metin()] } });

    expect(screen.getByRole("alert").textContent).toBe(UYARI);
    expect(buton.disabled).toBe(true);
  });

  it("negatif: geçersiz dosya önceki seçimi değiştirmez; yeni resim uyarıyı kaldırır", () => {
    const { container } = render(<VeliSayfasi />);
    const { alan, buton } = ogeler(container);

    birak(alan, resim("ilk.png"));
    birak(alan, metin());

    expect(secilenMetniBul("ilk.png")).toBeTruthy();
    expect(buton.disabled).toBe(false);
    expect(screen.getByRole("alert").textContent).toBe(UYARI);

    birak(alan, resim("ikinci.png"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("negatif: image/gif ve image/heic reddedilir, uyarı görünür ve buton pasif kalır", () => {
    const { container } = render(<VeliSayfasi />);
    const { alan, buton } = ogeler(container);

    birak(alan, new File(["gif"], "anim.gif", { type: "image/gif" }));
    expect(screen.getByRole("alert").textContent).toBe(UYARI);
    expect(buton.disabled).toBe(true);
    expect(createMock).not.toHaveBeenCalled();

    birak(alan, new File(["heic"], "foto.heic", { type: "image/heic" }));
    expect(screen.getByRole("alert").textContent).toBe(UYARI);
    expect(buton.disabled).toBe(true);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("image/webp fotoğrafı kabul edilir ve buton aktif olur", () => {
    const { container } = render(<VeliSayfasi />);
    const { alan, buton } = ogeler(container);

    birak(alan, new File(["webp"], "odev.webp", { type: "image/webp" }));

    expect(screen.queryByRole("alert")).toBeNull();
    expect(secilenMetniBul("odev.webp")).toBeTruthy();
    expect(buton.disabled).toBe(false);
  });

  it("input'tan seçimden sonra input değeri boşaltılır", () => {
    const { container } = render(<VeliSayfasi />);
    const { input } = ogeler(container);
    const degerYaz = vi.fn();
    Object.defineProperty(input, "value", {
      configurable: true,
      get: () => "",
      set: degerYaz,
    });

    fireEvent.change(input, { target: { files: [resim("secilen.png")] } });

    expect(degerYaz).toHaveBeenCalledWith("");
    expect(secilenMetniBul("secilen.png")).toBeTruthy();
  });

  it("dragOver varsayılanı engellenir ve alan vurgulanır, ayrılınca söner", () => {
    const { container } = render(<VeliSayfasi />);
    const { alan } = ogeler(container);
    const dataTransfer = { dropEffect: "none", files: [] };

    expect(fireEvent.dragOver(alan, { dataTransfer })).toBe(false);
    expect(dataTransfer.dropEffect).toBe("copy");
    expect(alan.dataset.surukleniyor).toBe("true");

    fireEvent.dragLeave(alan);
    expect(alan.dataset.surukleniyor).toBe("false");
  });

  it("önizleme adresi değişince ve sayfa kapanınca bırakılır", () => {
    const { container, unmount } = render(<VeliSayfasi />);
    const { alan } = ogeler(container);

    birak(alan, resim("a.png"));
    expect(revokeMock).not.toHaveBeenCalled();
    birak(alan, resim("b.png"));
    expect(revokeMock).toHaveBeenLastCalledWith("blob:onizleme-1");
    unmount();
    expect(revokeMock).toHaveBeenLastCalledWith("blob:onizleme-2");
  });

  it("Fotoğrafı kaldır düğmesi seçimi, önizlemeyi ve uyarıları temizler; sonra yeni dosya seçilebilir", () => {
    const { container } = render(<VeliSayfasi />);
    const { alan, buton } = ogeler(container);

    expect(
      screen.queryByRole("button", { name: "Fotoğrafı kaldır" }),
    ).toBeNull();

    birak(alan, resim("ilk.png"));
    birak(alan, metin());
    expect(screen.getByRole("alert").textContent).toBe(UYARI);

    const kaldirButon = screen.getByRole<HTMLButtonElement>("button", {
      name: "Fotoğrafı kaldır",
    });
    fireEvent.click(kaldirButon);

    expect(buton.disabled).toBe(true);
    expect(screen.queryByAltText("Seçilen fotoğrafın önizlemesi")).toBeNull();
    expect(revokeMock).toHaveBeenCalledWith("blob:onizleme-1");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByText(
        "Ödev sayfasının fotoğrafını çek, seç ya da buraya bırak",
      ),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Fotoğrafı kaldır" }),
    ).toBeNull();

    birak(alan, resim("yeni.png"));
    expect(secilenMetniBul("yeni.png")).toBeTruthy();
    expect(
      screen.getByAltText("Seçilen fotoğrafın önizlemesi").getAttribute("src"),
    ).toBe("blob:onizleme-2");
    expect(buton.disabled).toBe(false);
  });

  it("Fotoğrafı kaldır düğmesi hazır ödev kartını temizler ve istek sürerken pasif olur", async () => {
    let yanitVer!: (value: unknown) => void;
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          yanitVer = resolve;
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<VeliSayfasi />);
    const { alan } = ogeler(container);

    birak(alan, resim("odev.png"));
    fireEvent.click(screen.getByRole("button", { name: "Ödevi hazırla" }));

    await waitFor(() => {
      const kaldirSirada = screen.getByRole<HTMLButtonElement>("button", {
        name: "Fotoğrafı kaldır",
        hidden: true,
      });
      expect(kaldirSirada.disabled).toBe(true);
    });

    yanitVer({
      ok: true,
      status: 200,
      json: async () => ({
        durum: "tamam",
        odev: matematikOrnek,
      }),
    });

    await screen.findByRole("button", { name: "Çocuğa ver" });

    const kaldirButon = screen.getByRole<HTMLButtonElement>("button", {
      name: "Fotoğrafı kaldır",
    });
    expect(kaldirButon.disabled).toBe(false);

    fireEvent.click(kaldirButon);
    expect(screen.queryByRole("button", { name: "Çocuğa ver" })).toBeNull();
    expect(revokeMock).toHaveBeenCalledWith("blob:onizleme-1");
  });
});

describe("/fiyatlar sayfası", () => {
  it("negatif: sayfada kart numarası veya CVV gibi hiçbir input alanı yoktur", async () => {
    const { container } = render(await FiyatlarSayfasi());

    expect(container.querySelectorAll("input").length).toBe(0);
    expect(
      screen.getAllByText(/Demo sürüm — gerçek ödeme alınmaz/i).length,
    ).toBeGreaterThan(0);

    // Aile planı seçilip ödeme simülasyonu açıldığında da input yoktur
    fireEvent.click(screen.getByRole("button", { name: "Aile planını seç" }));
    expect(container.querySelectorAll("input").length).toBe(0);
  });

  it("Aile planı ödeme simülasyonu planı yazmaz (negatif) ve /veli?plan_sec=aile_aylik rotasına gider", async () => {
    const assignMock = vi.fn();
    const orijinalLocation = window.location;
    Object.defineProperty(window, "location", {
      value: { ...orijinalLocation, assign: assignMock },
      configurable: true,
      writable: true,
    });

    try {
      render(await FiyatlarSayfasi());

      fireEvent.click(screen.getByRole("button", { name: "Aile planını seç" }));
      fireEvent.click(
        screen.getByRole("button", { name: "Demo: ödemeyi simüle et" }),
      );

      expect(planOku()).toEqual({ tur: "ucretsiz" });
      expect(screen.getByText("Demo: ödeme simüle edildi")).toBeTruthy();
      expect(assignMock).toHaveBeenCalledWith("/veli?plan_sec=aile_aylik");
    } finally {
      Object.defineProperty(window, "location", {
        value: orijinalLocation,
        configurable: true,
        writable: true,
      });
    }
  });
});

describe("/tanitim tanıtım sayfası", () => {
  it("3 adımı, Sokratik vaadi, kaynaklı DEHB cümlesini ve CTA bağlantılarını içerir", () => {
    render(<TanitimSayfasi />);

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
