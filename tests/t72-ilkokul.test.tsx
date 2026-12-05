import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { metadata as anaSayfaMetadata } from "@/app/page";
import TanitimSayfasi, {
  metadata as tanitimMetadata,
} from "@/app/(site)/tanitim/page";
import { AyarlarPaneli } from "@/components/ayarlar/AyarlarPaneli";
import { VeliPaneli } from "@/components/parent/VeliPaneli";
import {
  DEFTER_METIN_SISTEM_TALIMATI,
  DEFTER_SISTEM_TALIMATI,
} from "@/lib/ai/defter";
import { ICGORU_SISTEM_TALIMATI } from "@/lib/ai/icgoru";
import { IPUCU_SISTEM_TALIMATI } from "@/lib/ai/ipucu";
import { SISTEM_TALIMATI } from "@/lib/ai/istem";
import {
  PROFIL_ANAHTARI,
  SINIF_SECENEKLERI,
  profilOku,
  profilSemasi,
  profilYaz,
} from "@/lib/profil";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("@/components/parent/fotoKucult", () => ({
  ODEV_FOTO_STORAGE_KEY: "adimadim.odev.foto",
  fotoKucult: async (dosya: File) => dosya,
  blobDataUrlYap: async () => null,
  odevFotoYaz: () => {},
  odevFotoSil: () => {},
}));

beforeEach(() => {
  window.localStorage.clear();
  pushMock.mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("T72: Veli üst çubuğu sadeleştirme", () => {
  it("/veli üst çubuğunda (banner) Veli paneli, Ana sayfa ve Çıkış yok; Profil ve ayarlar var", () => {
    render(<VeliPaneli />);

    const banner = screen.getByRole("banner");
    expect(within(banner).queryByText("Veli paneli")).toBeNull();
    expect(within(banner).queryByRole("link", { name: "Ana sayfa" })).toBeNull();
    expect(
      within(banner).queryByRole("button", { name: /Çıkış/i }),
    ).toBeNull();
    expect(
      within(banner).getByRole("button", { name: "Profil ve ayarlar" }),
    ).toBeTruthy();

    // T73: "Ödevin fotoğrafı" başlığı korunur; karttaki sınıf rozeti kaldırıldı
    expect(
      screen.getByRole("heading", { name: "Ödevin fotoğrafı" }),
    ).toBeTruthy();
    expect(screen.queryByText("1–4. sınıf")).toBeNull();
    expect(screen.queryByText("2–4. sınıf")).toBeNull();
  });
});

describe("T72: AyarlarPaneli çıkış düğmesi", () => {
  it("kapsam='veli' iken en son öğe Çıkış yap olur ve DELETE /api/veli-giris sonrası / sayfasına döner", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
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

    render(<AyarlarPaneli acik onKapat={() => {}} kapsam="veli" />);

    const dialog = screen.getByRole("dialog");
    const altNot = within(dialog).getByText("Adım bir yapay zekâ yardımcısıdır.");
    const cikisDugmesi = within(dialog).getByRole("button", {
      name: "Çıkış yap",
    });

    // Çıkış yap düğmesi alt nottan sonra, paneldeki son bölüm olarak yer alır
    expect(
      altNot.compareDocumentPosition(cikisDugmesi) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const bolumlerKapsayici = altNot.closest("footer")?.parentElement;
    expect(bolumlerKapsayici?.lastElementChild?.contains(cikisDugmesi)).toBe(
      true,
    );
    expect(cikisDugmesi.querySelector("svg")).not.toBeNull();

    fireEvent.click(cikisDugmesi);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/");
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/veli-giris", {
      method: "DELETE",
    });
  });

  it("kapsam='cocuk' iken Çıkış yap düğmesi yoktur (negatif)", () => {
    render(<AyarlarPaneli acik onKapat={() => {}} kapsam="cocuk" />);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).queryByRole("button", { name: /Çıkış/i }),
    ).toBeNull();
  });
});

describe("T72: İlkokul 1–4. sınıf profil ve seçenekleri", () => {
  it("sinif: 1 geçerli; sinif: 0 ve 5 reddedilir (negatif); eski sinif: 2 kaydı okunur (regresyon)", () => {
    expect(SINIF_SECENEKLERI).toEqual([1, 2, 3, 4]);

    expect(
      profilSemasi.safeParse({ ad: "Ali", sinif: 1, avatar: "mutlu" }).success,
    ).toBe(true);
    expect(
      profilSemasi.safeParse({ ad: "Ali", sinif: 0, avatar: "mutlu" }).success,
    ).toBe(false);
    expect(
      profilSemasi.safeParse({ ad: "Ali", sinif: 5, avatar: "mutlu" }).success,
    ).toBe(false);

    const yazSonuc = profilYaz({ ad: "Ece", sinif: 1, avatar: "mutlu" });
    expect(yazSonuc.ok).toBe(true);
    expect(profilOku().sinif).toBe(1);

    // Regresyon: eski sinif: 2 kaydı localStorage'dan okunur
    window.localStorage.setItem(
      PROFIL_ANAHTARI,
      JSON.stringify({ ad: "Mert", sinif: 2, avatar: "dusunen" }),
    );
    expect(profilOku()).toEqual({ ad: "Mert", sinif: 2, avatar: "dusunen" });
  });

  it("AyarlarPaneli sınıf seçiminde 1., 2., 3. ve 4. sınıf seçenekleri vardır", () => {
    render(<AyarlarPaneli acik onKapat={() => {}} kapsam="veli" />);

    const sinifGrubu = screen.getByRole("radiogroup", { name: "Sınıfın" });
    expect(within(sinifGrubu).getByRole("radio", { name: "1. sınıf" })).toBeTruthy();
    expect(within(sinifGrubu).getByRole("radio", { name: "2. sınıf" })).toBeTruthy();
    expect(within(sinifGrubu).getByRole("radio", { name: "3. sınıf" })).toBeTruthy();
    expect(within(sinifGrubu).getByRole("radio", { name: "4. sınıf" })).toBeTruthy();
  });
});

describe("T72: Talimat ve tanıtım metinlerinde 1–4. sınıf ve araştırma atfı koruması", () => {
  it("tüm yapay zekâ talimatlarında 2–4. sınıf / 2-4. sınıf kalmadı ve 1–4 var", () => {
    const talimatlar = [
      SISTEM_TALIMATI,
      IPUCU_SISTEM_TALIMATI,
      DEFTER_SISTEM_TALIMATI,
      DEFTER_METIN_SISTEM_TALIMATI,
      ICGORU_SISTEM_TALIMATI,
    ];

    for (const metin of talimatlar) {
      expect(metin).toContain("1–4");
      expect(metin).not.toMatch(/2[–-]4\.\s*sınıf/);
    }
  });

  it("metadata ve tanıtım rozeti 1–4. sınıf içerir; araştırma atfı hâlâ 2–4. sınıf olarak kalır (negatif)", () => {
    expect(String(anaSayfaMetadata.description)).toContain("1–4. sınıf");
    expect(String(anaSayfaMetadata.description)).not.toMatch(/2[–-]4\.\s*sınıf/);

    expect(String(tanitimMetadata.description)).toContain("1–4. sınıf");
    expect(String(tanitimMetadata.description)).not.toMatch(/2[–-]4\.\s*sınıf/);

    render(<TanitimSayfasi />);
    expect(
      screen.getByText("1–4. sınıf · Matematik, Türkçe, Fen ve Sosyal"),
    ).toBeTruthy();
    expect(
      screen.getByText(/Türkiye'de 2–4\. sınıf öğrencileriyle yapılan ulusal/),
    ).toBeTruthy();
  });
});
