import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MatematikIstemci,
  ODEV_STORAGE_KEY,
  OTURUM_STORAGE_KEY,
} from "@/app/cocuk/matematik/MatematikIstemci";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { odevDogrula } from "@/lib/schema";
import { olayEkle, oturumBaslat } from "@/lib/session/oturum";
import type { Odev } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";

const mockPush = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => mockSearchParams,
}));

function ucSorulukOdevOlustur(): Odev {
  const sonuc = odevDogrula(demoMatematikJson);
  if (!sonuc.ok) {
    throw new Error("Demo matematik fixture geçersiz.");
  }
  return {
    ...sonuc.odev,
    sorular: sonuc.odev.sorular.slice(0, 3),
  };
}

describe("MatematikAkisi ve MatematikIstemci devam eden oturumda çözülen kartlar (T61)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockPush.mockReset();
    mockSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("aktif oturumda 1. soru doğru, 2. atlanmış, 3. soruda kalınmışsa yeniden renderda taşlar ve tamamlanan sayısı korunur", () => {
    const odev = ucSorulukOdevOlustur();
    window.localStorage.setItem(ODEV_STORAGE_KEY, JSON.stringify(odev));

    const oturum = oturumBaslat("matematik", 1_000);
    olayEkle({
      tip: "kart_basladi",
      soru_id: odev.sorular[0].id,
      zaman: 1_001,
    });
    olayEkle({
      tip: "cevap_verildi",
      soru_id: odev.sorular[0].id,
      dogru: true,
      zaman: 1_002,
    });
    olayEkle({
      tip: "kart_basladi",
      soru_id: odev.sorular[1].id,
      zaman: 1_003,
    });
    olayEkle({
      tip: "kart_basladi",
      soru_id: odev.sorular[2].id,
      zaman: 1_004,
    });

    const hamOturum = JSON.parse(
      window.localStorage.getItem(OTURUM_STORAGE_KEY) ?? "{}",
    ) as Record<string, unknown>;
    const soruIdleri = odev.sorular.map((s) => s.id).join(",");
    window.localStorage.setItem(
      OTURUM_STORAGE_KEY,
      JSON.stringify({
        ...hamOturum,
        id: oturum.id,
        odevImzasi: `gercek:${odev.ders}:${odev.baslik}:${odev.sorular.length}:${soruIdleri}`,
        soruIndeks: 2,
      }),
    );

    const { unmount } = render(<MatematikIstemci />);

    expect(screen.getByLabelText("Adım 1, bitti")).toBeTruthy();
    const ikinciTas = screen.getByLabelText("Adım 2: atlandı, sonra dönebilirsin");
    expect(ikinciTas).toBeTruthy();
    expect(ikinciTas.textContent).toContain("?");
    const ucuncuTas = screen.getByLabelText("Adım 3, şimdi");
    expect(ucuncuTas.getAttribute("aria-current")).toBe("step");

    unmount();

    // Doğrudan MatematikAkisi ile bitiş ekranında tamamlanan sayısının 1'den devam ettiği doğrulanır.
    render(
      <MatematikAkisi
        odev={odev}
        baslangicSoruIndeks={2}
        baslangicCozulenler={[0]}
      />,
    );

    expect(screen.getByLabelText("Adım 1, bitti")).toBeTruthy();
    expect(
      screen.getByLabelText("Adım 2: atlandı, sonra dönebilirsin"),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Adım 3, şimdi").getAttribute("aria-current"),
    ).toBe("step");

    const girdi = screen.getByLabelText("Cevabın");
    fireEvent.change(girdi, {
      target: { value: odev.sorular[2].dogru_cevap ?? "7" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Bitir" }));

    expect(screen.getByText("2 görev")).toBeTruthy();
  });

  it("baslangicCozulenler verilmezse önceki kartların hiçbiri bitti (✓) olarak işaretlenmez", () => {
    const odev = ucSorulukOdevOlustur();

    render(<MatematikAkisi odev={odev} baslangicSoruIndeks={2} />);

    expect(screen.queryByLabelText("Adım 1, bitti")).toBeNull();
    expect(screen.queryByLabelText("Adım 2, bitti")).toBeNull();
    expect(
      screen.getByLabelText("Adım 1: atlandı, sonra dönebilirsin"),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Adım 2: atlandı, sonra dönebilirsin"),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Adım 3, şimdi").getAttribute("aria-current"),
    ).toBe("step");

    const girdi = screen.getByLabelText("Cevabın");
    fireEvent.change(girdi, {
      target: { value: odev.sorular[2].dogru_cevap ?? "7" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Bitir" }));

    expect(screen.getByText("1 görev")).toBeTruthy();
  });

  it("geçersiz baslangicCozulenler değerleri (-1, 99, 1.5, tekrar) yok sayılır", () => {
    const odev = ucSorulukOdevOlustur();

    render(
      <MatematikAkisi
        odev={odev}
        baslangicSoruIndeks={2}
        baslangicCozulenler={[-1, 99, 1.5, 0, 0]}
      />,
    );

    expect(screen.getByLabelText("Adım 1, bitti")).toBeTruthy();
    expect(
      screen.getByLabelText("Adım 2: atlandı, sonra dönebilirsin"),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Adım 3, şimdi").getAttribute("aria-current"),
    ).toBe("step");

    // Yalnızca geçerli tekil indeks (0) sayılır; 3. soru çözülünce toplam 2 görev olur.
    const girdi = screen.getByLabelText("Cevabın");
    fireEvent.change(girdi, {
      target: { value: odev.sorular[2].dogru_cevap ?? "7" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Bitir" }));

    expect(screen.getByText("2 görev")).toBeTruthy();
  });
});
