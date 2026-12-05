import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import { AyarlarPaneli, ProfilDugmesi } from "@/components/ayarlar";
import { GUNLUK_YUKLEME_STORAGE_KEY } from "@/components/parent/gunlukSinir";
import { VeliPaneli } from "@/components/parent/VeliPaneli";
import { TopBar } from "@/components/ui/TopBar";
import {
  cihazVerileriniSil,
  PROFIL_ANAHTARI,
  profilDogrula,
  profilOku,
  profilYaz,
  VARSAYILAN_PROFIL,
} from "@/lib/profil";
import { SES_ORNEK_METIN } from "@/lib/ses/ayar";

const mockPush = vi.fn();
let mockOkunanMetin: string | null = null;
let mockSesHazir = true;

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("@/lib/ses/useSes", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ses/useSes")>();
  return {
    ...actual,
    useSesHazir: () => mockSesHazir,
    useOkunanMetin: () => mockOkunanMetin,
  };
});

describe("Profil verisi (src/lib/profil.ts)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.mod;
    mockPush.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("geçerli profil kaydını yazar ve okur (ad boşluklarını kırpar)", () => {
    const sonuc = profilYaz({ ad: "  Ece  ", sinif: 4, avatar: "sefkatli" });
    expect(sonuc.ok).toBe(true);
    expect(sonuc.profil).toEqual({
      ad: "Ece",
      sinif: 4,
      avatar: "sefkatli",
    });
    expect(profilOku()).toEqual({
      ad: "Ece",
      sinif: 4,
      avatar: "sefkatli",
    });
  });

  it("bozuk JSON okunduğunda çökmeden varsayılan profili döner", () => {
    window.localStorage.setItem(PROFIL_ANAHTARI, "{bozuk-json");
    expect(profilOku()).toEqual(VARSAYILAN_PROFIL);
  });

  it("bilinmeyen avatar, geçersiz sınıf (5) ve 21+ karakter adı reddeder / varsayılana döner", () => {
    expect(
      profilDogrula({ ad: "Ali", sinif: 3, avatar: "ejderha" }),
    ).toEqual(VARSAYILAN_PROFIL);
    expect(
      profilDogrula({ ad: "Ali", sinif: 5, avatar: "mutlu" }),
    ).toEqual(VARSAYILAN_PROFIL);
    expect(
      profilDogrula({ ad: "a".repeat(21), sinif: 2, avatar: "mutlu" }),
    ).toEqual(VARSAYILAN_PROFIL);

    const redSinif = profilYaz({ ad: "Ali", sinif: 5, avatar: "mutlu" });
    expect(redSinif.ok).toBe(false);

    const redUzunAd = profilYaz({
      ad: "a".repeat(21),
      sinif: 3,
      avatar: "mutlu",
    });
    expect(redUzunAd.ok).toBe(false);

    const redAvatar = profilYaz({ ad: "Ali", sinif: 3, avatar: "yok" });
    expect(redAvatar.ok).toBe(false);
    expect(window.localStorage.getItem(PROFIL_ANAHTARI)).toBeNull();
  });
});

describe("ProfilDugmesi ve AyarlarPaneli", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.mod;
    mockPush.mockReset();
    mockOkunanMetin = null;
    mockSesHazir = true;
  });

  afterEach(() => {
    cleanup();
  });

  it("veli kapsamında profil düğmesine tıklayınca tüm bölümler sırayla görünür; X ve Esc kapatır, odak düğmeye döner", () => {
    render(<ProfilDugmesi kapsam="veli" />);

    const profilDugmesi = screen.getByRole("button", {
      name: "Profil ve ayarlar",
    });
    expect(profilDugmesi.getAttribute("aria-haspopup")).toBe("dialog");
    expect(profilDugmesi.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("dialog")).toBeNull();

    // Aç
    fireEvent.click(profilDugmesi);
    const dialog = screen.getByRole("dialog", { name: "Profil ve ayarlar" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(profilDugmesi.getAttribute("aria-expanded")).toBe("true");

    // Bölüm başlıkları sırayla var
    const basliklar = within(dialog)
      .getAllByRole("heading", { level: 3 })
      .map((el) => el.textContent?.trim());
    expect(basliklar).toEqual([
      "Profil",
      "Çalışma modu",
      "Adım'ın sesi",
      "Plan durumu",
      "Örnek ödevle dene",
      "Gizlilik",
    ]);

    // Plan durumunda "ödev hakkı" metni kullanılır
    expect(within(dialog).getByText(/Bugün 0\/1 ödev hakkı/i)).toBeTruthy();
    expect(
      within(dialog).getByText(/Kalan günlük hak: 1 ödev hakkı\./i),
    ).toBeTruthy();
    expect(within(dialog).getByText(/Günde 15 ödeve kadar/i)).toBeTruthy();
    expect(dialog.textContent).not.toMatch(/3 ödev/i);
    expect(dialog.textContent).not.toMatch(/\b50\b/);

    // Esc ile kapat → odak profil düğmesine döner
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(profilDugmesi);

    // Tekrar aç ve X düğmesiyle kapat → odak profil düğmesine döner
    fireEvent.click(profilDugmesi);
    const kapatDugmesi = screen.getByRole("button", { name: "Kapat" });
    fireEvent.click(kapatDugmesi);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(profilDugmesi);
  });

  it("kapsam='cocuk' olduğunda Plan durumu ve Gizlilik DOM'da yoktur; Profil/Çalışma modu/Adım'ın sesi vardır", () => {
    render(<ProfilDugmesi kapsam="cocuk" />);
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Profil ve ayarlar" });

    const basliklar = within(dialog)
      .getAllByRole("heading", { level: 3 })
      .map((el) => el.textContent?.trim());
    expect(basliklar).toEqual([
      "Profil",
      "Çalışma modu",
      "Adım'ın sesi",
      "Örnek ödevle dene",
    ]);
    expect(within(dialog).queryByText("Plan durumu")).toBeNull();
    expect(within(dialog).queryByText("Gizlilik")).toBeNull();
    expect(
      within(dialog).queryByRole("button", {
        name: "Bu cihazdaki verileri sil",
      }),
    ).toBeNull();
  });

  it("kapsam verilmezse varsayılan çocuk (fail-closed) davranır; hassas bölümler render edilmez", () => {
    render(<ProfilDugmesi />);
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Profil ve ayarlar" });

    expect(within(dialog).queryByText("Plan durumu")).toBeNull();
    expect(within(dialog).queryByText("Gizlilik")).toBeNull();
    expect(
      within(dialog).queryByRole("button", {
        name: "Bu cihazdaki verileri sil",
      }),
    ).toBeNull();
    expect(
      within(dialog).getByRole("heading", { name: "Profil" }),
    ).toBeTruthy();
  });

  it("Dinle düğmesi 'Dinle' ve 'Dinleniyor…' durumlarında aynı sabit genişlik sınıfına ve whitespace-nowrap'a sahiptir", () => {
    mockOkunanMetin = null;
    const { rerender } = render(
      <AyarlarPaneli acik onKapat={vi.fn()} kapsam="cocuk" />,
    );

    const dinleDugmesi = screen.getByRole("button", { name: "Dinle" });
    expect(dinleDugmesi.getAttribute("aria-pressed")).toBe("false");
    expect(dinleDugmesi.className).toContain("w-[132px]");
    expect(dinleDugmesi.className).not.toContain("w-[168px]");
    expect(dinleDugmesi.className).toContain("whitespace-nowrap");
    expect(dinleDugmesi.className).toContain("justify-center");
    const baslangicSinifi = dinleDugmesi.className;

    mockOkunanMetin = SES_ORNEK_METIN;
    rerender(<AyarlarPaneli acik onKapat={vi.fn()} kapsam="cocuk" />);

    const dinleniyorDugmesi = screen.getByRole("button", {
      name: "Dinleniyor…",
    });
    expect(dinleniyorDugmesi.getAttribute("aria-pressed")).toBe("true");
    expect(dinleniyorDugmesi.className).toBe(baslangicSinifi);
  });

  it("ses satırı tek satırdır (flex-nowrap), radiogroup ile Dinle aynı kapsayıcının doğrudan çocuklarıdır ve Dinle sağdadır; eski flex-col düzeni yoktur", () => {
    render(<AyarlarPaneli acik onKapat={vi.fn()} kapsam="cocuk" />);

    const radiogroup = screen.getByRole("radiogroup", { name: "Adım'ın sesi" });
    const dinleDugmesi = screen.getByRole("button", { name: "Dinle" });
    const kapsayici = radiogroup.parentElement;

    expect(kapsayici).not.toBeNull();
    expect(dinleDugmesi.parentElement).toBe(kapsayici);
    expect(kapsayici?.className).toContain("flex-nowrap");
    expect(kapsayici?.className).not.toContain("flex-col");
    expect(radiogroup.className).toContain("flex-nowrap");
    expect(radiogroup.className).not.toContain("flex-wrap");

    const cocuklar = Array.from(kapsayici?.children ?? []);
    expect(cocuklar).toEqual([radiogroup, dinleDugmesi]);
    expect(cocuklar.indexOf(dinleDugmesi)).toBeGreaterThan(
      cocuklar.indexOf(radiogroup),
    );
  });

  it("sesHazir false olduğunda Dinle düğmesi render edilmez, ses satırı tek satır kapsayıcısını korur", () => {
    mockSesHazir = false;
    render(<AyarlarPaneli acik onKapat={vi.fn()} kapsam="cocuk" />);

    const radiogroup = screen.getByRole("radiogroup", { name: "Adım'ın sesi" });
    expect(screen.queryByRole("button", { name: "Dinle" })).toBeNull();
    expect(radiogroup.parentElement?.className).toContain("flex-nowrap");
    expect(radiogroup.parentElement?.className).not.toContain("flex-col");
  });

  it("avatar seçimi ve ad girişi localStorage'a yazılır; /cocuk başlığı adı gösterir, boşken eski başlık", () => {
    render(<CocukKarsilamaSayfasi />);

    // Ad boşken mevcut başlık
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Merhaba! Bugün ne çalışıyoruz?",
    );

    // Paneli aç, avatar seç, ad yaz, sınıf seç
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    const dialog = screen.getByRole("dialog");

    // /cocuk sayfasında Plan durumu ve Gizlilik yok
    expect(within(dialog).queryByText("Plan durumu")).toBeNull();
    expect(
      within(dialog).queryByRole("button", {
        name: "Bu cihazdaki verileri sil",
      }),
    ).toBeNull();

    const avatarSecenek = within(dialog).getByRole("radio", {
      name: "Sevinçli kaplumbağa",
    });
    fireEvent.click(avatarSecenek);

    const adInput = within(dialog).getByLabelText("Adın");
    fireEvent.change(adInput, { target: { value: "Deniz" } });

    const sinifSecenek = within(dialog).getByRole("radio", {
      name: "4. sınıf",
    });
    fireEvent.click(sinifSecenek);

    const kaydedilen = JSON.parse(
      window.localStorage.getItem(PROFIL_ANAHTARI) ?? "null",
    );
    expect(kaydedilen).toEqual({
      ad: "Deniz",
      sinif: 4,
      avatar: "sevincli",
    });

    // /cocuk başlığı adı gösterir
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Merhaba Deniz! Bugün ne çalışıyoruz?",
    );
  });

  it("verileri sil: ilk tıkta hiçbir şey silinmez; 'Evet, sil' yalnız adimadim. anahtarlarını siler ve /'e yönlendirir", () => {
    window.localStorage.setItem(
      PROFIL_ANAHTARI,
      JSON.stringify({ ad: "Mert", sinif: 2, avatar: "dusunen" }),
    );
    window.localStorage.setItem("adimadim.ses", "erkek");
    window.localStorage.setItem("baska.uygulama", "kalmali");

    render(<ProfilDugmesi kapsam="veli" />);
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );

    // İlk tık: satır içi onay çıkar, hiçbir şey silinmez
    fireEvent.click(
      screen.getByRole("button", { name: "Bu cihazdaki verileri sil" }),
    );
    expect(window.localStorage.getItem(PROFIL_ANAHTARI)).not.toBeNull();
    expect(window.localStorage.getItem("adimadim.ses")).toBe("erkek");
    expect(window.localStorage.getItem("baska.uygulama")).toBe("kalmali");
    expect(mockPush).not.toHaveBeenCalled();

    // Vazgeç: yine hiçbir şey silinmez
    fireEvent.click(screen.getByRole("button", { name: "Vazgeç" }));
    expect(window.localStorage.getItem(PROFIL_ANAHTARI)).not.toBeNull();

    // İki adımlı onay: Evet, sil
    fireEvent.click(
      screen.getByRole("button", { name: "Bu cihazdaki verileri sil" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Evet, sil" }));

    expect(window.localStorage.getItem(PROFIL_ANAHTARI)).toBeNull();
    expect(window.localStorage.getItem("adimadim.ses")).toBeNull();
    expect(window.localStorage.getItem("baska.uygulama")).toBe("kalmali");
    expect(mockPush).toHaveBeenCalledWith("/");
  });

  it("cihazVerileriniSil doğrudan çağrıldığında yalnız adimadim. anahtarlarını temizler", () => {
    window.localStorage.setItem("adimadim.odak", "true");
    window.localStorage.setItem("dis.anahtar", "korunur");
    cihazVerileriniSil();
    expect(window.localStorage.getItem("adimadim.odak")).toBeNull();
    expect(window.localStorage.getItem("dis.anahtar")).toBe("korunur");
  });
});

describe("VeliPaneli sadeleşme ve günlük sınır regresyonu", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.mod;
    mockPush.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("/veli ana içeriğinde taşınan bölümler yok, panelde var; 'Ödevin fotoğrafı' numarasız", () => {
    render(<VeliPaneli />);

    expect(
      screen.getByRole("heading", { name: "Ödevin fotoğrafı" }),
    ).toBeTruthy();
    expect(screen.queryByText("1. Ödevin fotoğrafı")).toBeNull();
    expect(screen.queryByText("Çalışma modu")).toBeNull();
    expect(screen.queryByText("Plan durumu")).toBeNull();
    expect(screen.queryByText("Örnek ödevle dene")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Akşam özeti" }),
    ).toBeTruthy();

    // Panel açılınca taşınan bölümler orada
    fireEvent.click(
      screen.getByRole("button", { name: "Profil ve ayarlar" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Profil ve ayarlar" });
    expect(
      within(dialog).getByRole("heading", { name: "Çalışma modu" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByRole("heading", { name: "Plan durumu" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByRole("heading", { name: "Örnek ödevle dene" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByRole("heading", { name: "Gizlilik" }),
    ).toBeTruthy();
  });

  it("günlük sınır dolunca yükleme alanındaki uyarı hâlâ görünür", () => {
    const bugun = new Date();
    const yil = bugun.getFullYear();
    const ay = String(bugun.getMonth() + 1).padStart(2, "0");
    const gun = String(bugun.getDate()).padStart(2, "0");
    window.localStorage.setItem(
      GUNLUK_YUKLEME_STORAGE_KEY,
      JSON.stringify({ tarih: `${yil}-${ay}-${gun}`, sayi: 3 }),
    );

    render(<VeliPaneli />);

    expect(screen.getByText(/Bugün kalan: 0 ödev hakkı/i)).toBeTruthy();
    expect(
      screen.getByText(/Bugünlük 1 ödev hakkın doldu/i),
    ).toBeTruthy();
  });
});

describe("TopBar logo bağlantısı", () => {
  afterEach(() => {
    cleanup();
  });

  it("logo maskot ve yazısı '/' ana sayfa bağlantısıdır ve children hâlâ render edilir", () => {
    render(
      <TopBar>
        <button type="button">Test düğmesi</button>
      </TopBar>,
    );

    const logoBaglantisi = screen.getByRole("link", {
      name: "AdımAdım ana sayfa",
    });
    expect(logoBaglantisi.getAttribute("href")).toBe("/");
    expect(within(logoBaglantisi).getByText("AdımAdım")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Test düğmesi" }),
    ).toBeTruthy();
  });

  it("children verilmeden de logo bağlantısı düzgün render edilir", () => {
    render(<TopBar />);

    const logoBaglantisi = screen.getByRole("link", {
      name: "AdımAdım ana sayfa",
    });
    expect(logoBaglantisi.getAttribute("href")).toBe("/");
  });
});
