import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import { ProfilDugmesi } from "@/components/ayarlar";
import { GUNLUK_YUKLEME_STORAGE_KEY } from "@/components/parent/gunlukSinir";
import { VeliPaneli } from "@/components/parent/VeliPaneli";
import {
  cihazVerileriniSil,
  PROFIL_ANAHTARI,
  profilDogrula,
  profilOku,
  profilYaz,
  VARSAYILAN_PROFIL,
} from "@/lib/profil";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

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
  });

  afterEach(() => {
    cleanup();
  });

  it("profil düğmesine tıklayınca dialog açılır; bölüm başlıkları sırayla görünür; X ve Esc kapatır, odak düğmeye döner", () => {
    render(<ProfilDugmesi />);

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

    render(<ProfilDugmesi />);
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

    expect(screen.getByText(/Bugün kalan: 0 ödev/i)).toBeTruthy();
    expect(
      screen.getByText(/Bugünlük 3 ödev hakkın doldu/i),
    ).toBeTruthy();
  });
});
