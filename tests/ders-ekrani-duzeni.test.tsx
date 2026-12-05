import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { StepTrack } from "@/components/ui/StepTrack";
import { odevDogrula } from "@/lib/schema";
import matematikFixture from "../fixtures/matematik-bolme.json";
import turkceFixture from "../fixtures/turkce-okuma.json";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/cocuk",
}));

function fixtureYukle(ham: unknown) {
  const sonuc = odevDogrula(ham);
  if (!sonuc.ok) {
    throw new Error(`Fixture geçersiz: ${sonuc.hatalar.join(", ")}`);
  }
  return sonuc.odev;
}

function onceGelirMi(onceki: Element, sonraki: Element): boolean {
  return Boolean(
    onceki.compareDocumentPosition(sonraki) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("Ders ekranı düzeni ve kaydırmasız ekran (T54)", () => {
  it("MatematikAkisi, TurkceAkisi ve /cocuk kökü h-[100dvh] ve overflow-hidden taşır", () => {
    const matOdev = fixtureYukle(matematikFixture);
    const { container: matContainer, unmount: matUnmount } = render(
      <MatematikAkisi odev={matOdev} />,
    );
    const matKok = matContainer.firstElementChild as HTMLElement;
    expect(matKok.className).toContain("h-[100dvh]");
    expect(matKok.className).toContain("overflow-hidden");
    matUnmount();

    const turOdev = fixtureYukle(turkceFixture);
    const { container: turContainer, unmount: turUnmount } = render(
      <TurkceAkisi odev={turOdev} />,
    );
    const turOkumaKok = turContainer.firstElementChild as HTMLElement;
    expect(turOkumaKok.className).toContain("h-[100dvh]");
    expect(turOkumaKok.className).toContain("overflow-hidden");

    fireEvent.click(screen.getByRole("button", { name: "Okudum, sorulara geç" }));
    const turSoruKok = turContainer.firstElementChild as HTMLElement;
    expect(turSoruKok.className).toContain("h-[100dvh]");
    expect(turSoruKok.className).toContain("overflow-hidden");
    turUnmount();

    const { container: cocukContainer } = render(<CocukKarsilamaSayfasi />);
    const cocukKok = cocukContainer.firstElementChild as HTMLElement;
    expect(cocukKok.className).toContain("h-[100dvh]");
    expect(cocukKok.className).toContain("overflow-hidden");
  });

  it("Matematik ve Türkçe soru ekranlarında DOM sırası: gezinme satırı → adım çubuğu → kart ve StepTrack TopBar içinde değil", () => {
    const matOdev = fixtureYukle(matematikFixture);
    const { container: matContainer, unmount: matUnmount } = render(
      <MatematikAkisi odev={matOdev} />,
    );

    const matHeader = matContainer.querySelector("header") as HTMLElement;
    const matNav = screen.getByRole("navigation", { name: "Kart gezinme" });
    const matTrack = screen.getByTestId("step-track");
    const matKart = screen.getByTestId("soru-karti");

    expect(matHeader.contains(matTrack)).toBe(false);
    expect(onceGelirMi(matNav, matTrack)).toBe(true);
    expect(onceGelirMi(matTrack, matKart)).toBe(true);
    matUnmount();

    const turOdev = fixtureYukle(turkceFixture);
    const { container: turContainer } = render(<TurkceAkisi odev={turOdev} />);
    fireEvent.click(screen.getByRole("button", { name: "Okudum, sorulara geç" }));

    const turHeader = turContainer.querySelector("header") as HTMLElement;
    const turNav = screen.getByRole("navigation", { name: "Kart gezinme" });
    const turTrack = screen.getByTestId("step-track");
    const turKart = screen.getByTestId("soru-karti");

    expect(turHeader.contains(turTrack)).toBe(false);
    expect(onceGelirMi(turNav, turTrack)).toBe(true);
    expect(onceGelirMi(turTrack, turKart)).toBe(true);
  });

  it("StepTrack ortalı (justify-center); toplam=14 7 taşlık pencerede, toplam=4 penceresiz sabit boyutta", () => {
    const { unmount } = render(<StepTrack toplam={14} simdiki={3} />);
    const track14 = screen.getByTestId("step-track");
    expect(track14.className).toContain("justify-center");
    expect(track14.getAttribute("data-pencere")).toBe("true");
    expect(within(track14).getByTestId("step-track-pencere")).toBeTruthy();
    const taslar14 = within(track14).getAllByRole("listitem");
    expect(taslar14).toHaveLength(14);
    expect(taslar14[0].className).toContain("sm:h-9");
    expect(taslar14[0].className).toContain("sm:w-11");
    expect(taslar14[0].className).toContain("shrink-0");
    unmount();

    render(<StepTrack toplam={4} simdiki={2} />);
    const track4 = screen.getByTestId("step-track");
    expect(track4.className).toContain("justify-center");
    expect(track4.getAttribute("data-pencere")).toBe("false");
    expect(within(track4).queryByTestId("step-track-pencere")).toBeNull();
    const taslar4 = within(track4).getAllByRole("listitem");
    expect(taslar4).toHaveLength(4);
    expect(taslar4[0].className).toContain("sm:h-9");
    expect(taslar4[0].className).toContain("sm:w-11");
    expect(taslar4[0].className).toContain("shrink-0");
  });
});

describe("Sağdan açılan Yardım paneli (T54)", () => {
  it("Matematik: kapalıyken kart içinde yardım içeriği yok; açılınca dialog 'Yardım' gelir; Esc ve X kapatır, odak düğmeye döner", () => {
    const matOdev = fixtureYukle(matematikFixture);
    render(<MatematikAkisi odev={matOdev} />);

    // Negatif: panel kapalıyken yardım içeriği DOM'da yok
    expect(screen.queryByRole("dialog", { name: "Yardım" })).toBeNull();
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Adım'a anlat" })).toBeNull();

    const yardimBtn = screen.getByRole("button", { name: "Yardım iste" });
    expect(yardimBtn.getAttribute("aria-haspopup")).toBe("dialog");
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(yardimBtn);

    const dialog = screen.getByRole("dialog", { name: "Yardım" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("true");
    expect(within(dialog).getByRole("button", { name: "İpucu al" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Adım'a anlat" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Defterimi oku" })).toBeTruthy();

    // Esc kapatır ve odak düğmeye döner
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Yardım" })).toBeNull();
    expect(document.activeElement).toBe(yardimBtn);

    // Tekrar aç ve X ile kapat
    fireEvent.click(yardimBtn);
    const dialog2 = screen.getByRole("dialog", { name: "Yardım" });
    fireEvent.click(within(dialog2).getByRole("button", { name: "Kapat" }));
    expect(screen.queryByRole("dialog", { name: "Yardım" })).toBeNull();
    expect(document.activeElement).toBe(yardimBtn);
  });

  it("Matematik: panel içinden ipucu açma, Adım'a anlat gönderme ve Defterimi oku çalışır", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/ipucu")) {
        return new Response(
          JSON.stringify({ tamam: true, yanit: "Önce sayıları alt alta yaz." }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/api/defter")) {
        return new Response(
          JSON.stringify({
            tamam: true,
            yanit: {
              durum: "hata_bulundu",
              adim_aciklamasi: "Güzel başlamışsın!",
              sokratik_soru: "Birler basamağını tekrar kontrol et.",
              tesvik: "Çok yaklaştın!",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const matOdev = fixtureYukle(matematikFixture);
    render(<MatematikAkisi odev={matOdev} />);

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    const dialog = screen.getByRole("dialog", { name: "Yardım" });

    // Adım'a anlat gönderme
    fireEvent.click(within(dialog).getByRole("button", { name: "Adım'a anlat" }));
    const textarea = within(dialog).getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "Sayıları toplamaya çalıştım." } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Gönder" }));

    await waitFor(() => {
      expect(within(dialog).getByText("Önce sayıları alt alta yaz.")).toBeTruthy();
    });

    // Defterimi oku dosya seçimi
    const dosyaInput = dialog.querySelector('input[type="file"]') as HTMLInputElement;
    expect(dosyaInput).toBeTruthy();
    const sahteFoto = new File(["abc"], "defter.jpg", { type: "image/jpeg" });
    fireEvent.change(dosyaInput, { target: { files: [sahteFoto] } });

    await waitFor(() => {
      expect(
        within(dialog).getByText(/Birler basamağını tekrar kontrol et\./),
      ).toBeTruthy();
    });

    // İpucu al
    fireEvent.click(within(dialog).getByRole("button", { name: "İpucu al" }));
    expect(
      screen.getByText("Cevabı ben söylemem; sen bulacaksın. Ben yanındayım."),
    ).toBeTruthy();
  });

  it("Türkçe SoruKarti: panel kapalıyken yardım yok; açılınca dialog içinde İpucu al var; X ve Esc kapatır", () => {
    const turOdev = fixtureYukle(turkceFixture);
    render(<TurkceAkisi odev={turOdev} />);

    fireEvent.click(screen.getByRole("button", { name: "Okudum, sorulara geç" }));

    expect(screen.queryByRole("dialog", { name: "Yardım" })).toBeNull();
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();

    const yardimBtn = screen.getByRole("button", { name: "Yardım iste" });
    expect(yardimBtn.getAttribute("aria-haspopup")).toBe("dialog");

    fireEvent.click(yardimBtn);
    const dialog = screen.getByRole("dialog", { name: "Yardım" });
    const ipucuBtn = within(dialog).getByRole("button", { name: "İpucu al" });
    fireEvent.click(ipucuBtn);
    expect(within(dialog).getByTestId("ipucu-alani")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Yardım" })).toBeNull();
    expect(document.activeElement).toBe(yardimBtn);
  });
});
