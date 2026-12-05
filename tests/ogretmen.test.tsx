import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ORNEK_SINIF, OgretmenOnizleme } from "@/components/teacher";

const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(
  navigator,
  "clipboard",
);

function setNavigatorClipboard(value: unknown) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value,
  });
}

describe("OgretmenOnizleme", () => {
  afterEach(() => {
    cleanup();
    if (originalClipboardDescriptor) {
      Object.defineProperty(
        navigator,
        "clipboard",
        originalClipboardDescriptor,
      );
    } else {
      setNavigatorClipboard(undefined);
    }
  });

  it("Önizleme, örnek veri, sınıf başlığı, tablo caption'ı ve yüzdeleri metin olarak gösterir", () => {
    const { container } = render(<OgretmenOnizleme />);

    expect(screen.getByText("Önizleme")).toBeTruthy();
    expect(screen.getAllByText(/örnek veri/i).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: "Sınıf: 3-B (örnek)" }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "En çok ipucu istenen soru: 4. soru — yarın tahtada birlikte çözmeyi deneyin",
      ),
    ).toBeTruthy();

    const table = screen.getByRole("table");
    const caption = table.querySelector("caption");
    expect(caption).toBeTruthy();
    expect(caption?.textContent).toMatch(/3-B \(örnek\)/);

    const scrollWrapper = table.parentElement;
    expect(scrollWrapper?.className).toContain("overflow-x-auto");

    for (const soru of ORNEK_SINIF.sorular) {
      expect(container.textContent).toContain(`%${soru.kendiCozduYuzde}`);
      expect(container.textContent).toContain(`%${soru.ipucuAldiYuzde}`);
      expect(container.textContent).toContain(`%${soru.velisiyleBakacakYuzde}`);
    }
  });

  it("clipboard varsa sınıf bağlantısını kopyalar", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setNavigatorClipboard({ writeText });

    render(<OgretmenOnizleme />);

    fireEvent.click(
      screen.getByRole("button", { name: "Sınıf bağlantısı oluştur" }),
    );

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
    });
    expect(writeText.mock.calls[0]?.[0]).toContain("/veli?sinif=3B");
    expect(screen.getByRole("status").textContent).toContain(
      "Sınıf bağlantısı kopyalandı.",
    );
  });

  it("clipboard yoksa çökmez ve /veli?sinif=3B metnini gösterir (negatif)", async () => {
    setNavigatorClipboard(undefined);

    render(<OgretmenOnizleme />);

    fireEvent.click(
      screen.getByRole("button", { name: "Sınıf bağlantısı oluştur" }),
    );

    await waitFor(() => {
      const status = screen.getByRole("status");
      expect(status.textContent).toContain("/veli?sinif=3B");
    });
  });

  it("clipboard hata fırlatırsa çökmez ve /veli?sinif=3B metnini gösterir (negatif)", async () => {
    const writeText = vi
      .fn()
      .mockRejectedValue(new Error("Clipboard permission denied"));
    setNavigatorClipboard({ writeText });

    render(<OgretmenOnizleme />);

    fireEvent.click(
      screen.getByRole("button", { name: "Sınıf bağlantısı oluştur" }),
    );

    await waitFor(() => {
      const status = screen.getByRole("status");
      expect(status.textContent).toContain("/veli?sinif=3B");
      expect(status.textContent).toContain("otomatik kopyalanamadı");
    });
  });
});
