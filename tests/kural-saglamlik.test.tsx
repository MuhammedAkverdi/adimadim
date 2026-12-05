import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import OzetSayfasi from "@/app/(veli)/ozet/page";
import VeliSayfasi from "@/app/(veli)/veli/page";
import KutlamaSayfasi from "@/app/cocuk/bitti/page";
import MatematikSayfasi from "@/app/cocuk/matematik/page";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import TurkceSayfasi from "@/app/cocuk/turkce/page";
import { sesIstemcisiniSifirla } from "@/lib/ses/istemci";

const pushMock = vi.fn();
let aramaParametreleri = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(aramaParametreleri),
}));

const orijinalLocalStorage = Object.getOwnPropertyDescriptor(
  window,
  "localStorage",
);
const orijinalSpeechSynthesis = Object.getOwnPropertyDescriptor(
  window,
  "speechSynthesis",
);

function hataliLocalStorageKur(getterHatali = false): void {
  if (getterHatali) {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("localStorage erişimi kapalı");
      },
    });
    return;
  }

  const bozukDepo: Storage = {
    get length(): number {
      throw new Error("localStorage length hatası");
    },
    clear() {
      throw new Error("localStorage clear hatası");
    },
    getItem() {
      throw new Error("localStorage getItem hatası");
    },
    key() {
      throw new Error("localStorage key hatası");
    },
    removeItem() {
      throw new Error("localStorage removeItem hatası");
    },
    setItem() {
      throw new Error("localStorage setItem hatası");
    },
  };

  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: bozukDepo,
  });
}

function speechSynthesisUndefinedYap(): void {
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    writable: true,
    value: undefined,
  });
}

beforeEach(() => {
  pushMock.mockReset();
  aramaParametreleri = "";
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  sesIstemcisiniSifirla();
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (orijinalLocalStorage) {
    Object.defineProperty(window, "localStorage", orijinalLocalStorage);
  }
  if (orijinalSpeechSynthesis) {
    Object.defineProperty(window, "speechSynthesis", orijinalSpeechSynthesis);
  } else {
    Reflect.deleteProperty(window, "speechSynthesis");
  }
});

describe("Sağlamlık: bozuk/kapalı localStorage ve tanımsız speechSynthesis", () => {
  it("negatif: localStorage her metod çağrısında hata fırlatırken çocuk sayfaları çökmez", () => {
    hataliLocalStorageKur(false);

    // /cocuk
    render(<CocukKarsilamaSayfasi />);
    expect(screen.getByText("Merhaba! Bugün ne çalışıyoruz?")).toBeTruthy();
    expect(screen.getByText("Örnek ödevle dene")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    const odakDugmesi = screen.getByRole("switch", { name: "Odak modu" });
    fireEvent.click(odakDugmesi);
    fireEvent.click(odakDugmesi);
    cleanup();

    // /cocuk/matematik (ödev yok)
    render(<MatematikSayfasi />);
    expect(screen.getByText("Ödev bulunamadı")).toBeTruthy();
    cleanup();

    // /cocuk/matematik?demo=1 (etkileşim dahil)
    aramaParametreleri = "demo=1";
    render(<MatematikSayfasi />);
    expect(screen.getByText("36 ÷ 4 = ?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    fireEvent.click(screen.getByRole("button", { name: "Anladım, deniyorum" }));
    cleanup();

    // /cocuk/turkce (ödev yok)
    aramaParametreleri = "";
    render(<TurkceSayfasi />);
    expect(screen.getByText("Ödev bulunamadı")).toBeTruthy();
    cleanup();

    // /cocuk/turkce?demo=1 (etkileşim dahil)
    aramaParametreleri = "demo=1";
    render(<TurkceSayfasi />);
    fireEvent.click(
      screen.getByRole("button", { name: "Okudum, sorulara geç" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    cleanup();

    // /cocuk/bitti
    aramaParametreleri = "";
    render(<KutlamaSayfasi />);
    expect(screen.getByText("Bugün çalışmaya hazırız")).toBeTruthy();
  });

  it("negatif: localStorage her çağrıda hata fırlatırken /ozet ve /veli çökmez", () => {
    hataliLocalStorageKur(false);

    render(<OzetSayfasi />);
    expect(screen.getByText("Çalışma özeti")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Veli paneline git" })).toBeTruthy();
    cleanup();

    render(<VeliSayfasi />);
    expect(
      screen.getByText("İyi akşamlar! Bu akşam ne çalışıyoruz?"),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    fireEvent.click(screen.getByRole("switch", { name: "Odak modu" }));
  });

  it("negatif: window.localStorage getter'ı doğrudan hata fırlatsa da sayfalar çökmez", () => {
    hataliLocalStorageKur(true);

    render(<CocukKarsilamaSayfasi />);
    expect(screen.getByText("Merhaba! Bugün ne çalışıyoruz?")).toBeTruthy();
    cleanup();

    render(<OzetSayfasi />);
    expect(screen.getByText("Çalışma özeti")).toBeTruthy();
    cleanup();

    render(<VeliSayfasi />);
    expect(
      screen.getByText("İyi akşamlar! Bu akşam ne çalışıyoruz?"),
    ).toBeTruthy();
  });

  it("negatif: hem Audio hem speechSynthesis undefined iken tüm çocuk sayfaları çökmez ve sesli okuma düğmeleri gizlenir", () => {
    vi.stubGlobal("Audio", undefined);
    speechSynthesisUndefinedYap();
    expect(window.speechSynthesis).toBeUndefined();

    // /cocuk
    render(<CocukKarsilamaSayfasi />);
    expect(screen.getByText("Merhaba! Bugün ne çalışıyoruz?")).toBeTruthy();
    cleanup();

    // /cocuk/matematik?demo=1
    aramaParametreleri = "demo=1";
    render(<MatematikSayfasi />);
    expect(screen.getByText("36 ÷ 4 = ?")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sesli Oku" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    expect(screen.queryByRole("button", { name: "Sesli Oku" })).toBeNull();
    cleanup();

    // /cocuk/turkce?demo=1
    render(<TurkceSayfasi />);
    expect(screen.getByText("Tospik Sabah Yürüyüşünde")).toBeTruthy();
    expect(screen.queryByLabelText("1. cümleyi dinle")).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Okudum, sorulara geç" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    fireEvent.click(screen.getByRole("button", { name: "Metne bak" }));
    cleanup();

    // /cocuk/bitti
    aramaParametreleri = "";
    render(<KutlamaSayfasi />);
    expect(screen.getByText("Bugün çalışmaya hazırız")).toBeTruthy();
  });

  it("negatif: speechSynthesis undefined iken Audio varsa düğmeler görünür ve /api/ses hata verse de tıklama çökmez", async () => {
    class SahteAudio {
      src = "";
      currentTime = 0;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      play = vi.fn().mockResolvedValue(undefined);
      pause = vi.fn();
    }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      headers: new Headers(),
    });

    vi.stubGlobal("Audio", SahteAudio);
    vi.stubGlobal("fetch", fetchMock);
    speechSynthesisUndefinedYap();

    // /cocuk/matematik?demo=1
    aramaParametreleri = "demo=1";
    render(<MatematikSayfasi />);
    const matDugme = screen.getByRole("button", { name: "Sesli Oku" });
    expect(() => fireEvent.click(matDugme)).not.toThrow();
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    cleanup();

    // /cocuk/turkce?demo=1
    render(<TurkceSayfasi />);
    const turkceDugme = screen.getByLabelText("1. cümleyi dinle");
    expect(() => fireEvent.click(turkceDugme)).not.toThrow();
    await waitFor(() => {
      expect(screen.getByLabelText("1. cümleyi dinle")).toBeTruthy();
    });
  });
});
