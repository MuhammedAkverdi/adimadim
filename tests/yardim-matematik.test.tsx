import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child";
import { odevDogrula } from "@/lib/schema";
import type { Odev, OturumOlayi } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";

const demoSonuc = odevDogrula(demoMatematikJson);
if (!demoSonuc.ok) {
  throw new Error("Demo matematik fixture geçersiz.");
}
const DEMO_ODEV: Odev = demoSonuc.odev;

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => false,
  };
});

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("T21: Sade matematik kartı ve tek açılır Yardım bölümü", () => {
  it("ilk görünümde yönerge ve 'Bu adımı yaptım' görünmez; 'Yardım iste' ile açılır, 'Kapat' ile kapanır", () => {
    const ilkSoru = DEMO_ODEV.sorular[0];
    expect(ilkSoru.mikro_adimlar.length).toBeGreaterThan(1);

    render(<MatematikAkisi odev={DEMO_ODEV} />);

    const yardimBtn = screen.getByRole("button", { name: "Yardım iste" });
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("false");
    expect(yardimBtn.getAttribute("aria-controls")).toBe("yardim-bolumu");

    // Negatif: başlangıçta kart sade — yönerge, küçük adım ilerletme, İpucu al, Adım'a anlat, Defter görünmez
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(screen.queryByText(ilkSoru.mikro_adimlar[0].yonerge)).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: "Bu adımı yaptım, sıradaki küçük adım",
      }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Adım'a anlat" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Defterimi göster" }),
    ).toBeNull();

    // Pozitif: Yardım iste'ye basınca bölüm açılır ve öğeler görünür
    fireEvent.click(yardimBtn);
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByTestId("yardim-bolumu")).toBeTruthy();
    expect(screen.getByText(ilkSoru.mikro_adimlar[0].yonerge)).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Bu adımı yaptım, sıradaki küçük adım",
      }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "İpucu al" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Adım'a anlat" })).toBeTruthy();
    // Negatif: 1. yanlıştan önce Defterimi göster yoktur
    expect(
      screen.queryByRole("button", { name: "Defterimi göster" }),
    ).toBeNull();

    // Kapat düğmesi bölümü kapatır
    const panel = screen.getByTestId("yardim-bolumu");
    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("false");
    fireEvent.transitionEnd(panel);
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(screen.queryByText(ilkSoru.mikro_adimlar[0].yonerge)).toBeNull();
  });

  it("negatif: bölümü açmak ipucu olayı yazmaz; 'İpucu al' ipucu_acildi olayını yazar", () => {
    const olaylar: OturumOlayi[] = [];
    render(
      <MatematikAkisi odev={DEMO_ODEV} onOlay={(olay) => olaylar.push(olay)} />,
    );

    const yardimBtn = screen.getByRole("button", { name: "Yardım iste" });
    fireEvent.click(yardimBtn);
    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));
    fireEvent.click(yardimBtn);

    expect(olaylar.filter((o) => o.tip === "ipucu_acildi")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    const ipucuOlaylari = olaylar.filter((o) => o.tip === "ipucu_acildi");
    expect(ipucuOlaylari).toHaveLength(1);
    expect(ipucuOlaylari[0].seviye).toBe(1);
  });

  it("yanlış cevap + canlı ipucu yanıtı gelince bölüm açılmaz, balon kart içinde görünür", async () => {
    const canliYanit = "Dörder ritmik saymayı bir kez daha deneyelim mi?";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: true,
          yanit: canliYanit,
          yanilgi_turu: "islem",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<MatematikAkisi odev={DEMO_ODEV} />);

    const yardimBtn = screen.getByRole("button", { name: "Yardım iste" });
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("false");

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "8" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    await waitFor(() => {
      expect(screen.getByTestId("adim-balonu")).toBeTruthy();
      expect(screen.getByText(canliYanit)).toBeTruthy();
    });

    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("false");
    expect(
      screen.queryByRole("button", { name: "Defterimi göster" }),
    ).toBeNull();
  });

  it("negatif: /api/ipucu hata döndürünce bölüm açılmaz ve 'Bir daha bakalım.' görünür", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: false,
          kod: "ag",
          mesaj: "Bağlantıda kısa bir sorun oldu.",
        }),
        { status: 503, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<MatematikAkisi odev={DEMO_ODEV} />);

    const yardimBtn = screen.getByRole("button", { name: "Yardım iste" });

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "8" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(screen.getByText("Bir daha bakalım.")).toBeTruthy();

    await waitFor(() => {
      expect(screen.queryByTestId("adim-balonu")).toBeNull();
    });

    expect(yardimBtn.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(screen.getByText("Bir daha bakalım.")).toBeTruthy();
  });

  it("sonraki soruya geçince yardım bölümü kapalı başlar ve Odak modunda da aynı çalışır", () => {
    document.documentElement.dataset.mod = "odak";
    render(<MatematikAkisi odev={DEMO_ODEV} />);

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    expect(screen.getByTestId("yardim-bolumu")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: DEMO_ODEV.sorular[0].dogru_cevap ?? "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));

    const ikinciSoru = DEMO_ODEV.sorular[1];
    expect(screen.getByText(ikinciSoru.govde)).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Yardım iste" })
        .getAttribute("aria-expanded"),
    ).toBe("false");
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(screen.queryByText(ikinciSoru.mikro_adimlar[0].yonerge)).toBeNull();
  });
});
