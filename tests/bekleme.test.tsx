import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BeklemeKarti } from "@/components/parent/BeklemeKarti";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("BeklemeKarti", () => {
  it("sahte zamanlayıcıyla 0, 5, 15 ve 30. saniyelerde doğru aşama metinlerini gösterir", () => {
    const { container } = render(<BeklemeKarti onVazgec={() => {}} />);

    const durum = screen.getByRole("status");
    expect(durum.getAttribute("aria-live")).toBe("polite");
    expect(durum.textContent).toBe("Fotoğraf küçültülüyor…");
    expect(
      container.querySelectorAll('[data-gecildi="true"]').length,
    ).toBe(1);
    expect(
      container.querySelectorAll('[data-gecildi="false"]').length,
    ).toBe(3);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(durum.textContent).toBe("Sorular okunuyor…");
    expect(
      container.querySelectorAll('[data-gecildi="true"]').length,
    ).toBe(2);

    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(durum.textContent).toBe("Her soru küçük adımlara bölünüyor…");
    expect(
      container.querySelectorAll('[data-gecildi="true"]').length,
    ).toBe(3);

    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(durum.textContent).toBe(
      "İpuçları cevap sızıntısına karşı denetleniyor…",
    );
    expect(
      container.querySelectorAll('[data-gecildi="true"]').length,
    ).toBe(4);
  });

  it("süre notunu ve Vazgeç düğmesini korur", () => {
    const onVazgec = vi.fn();
    render(<BeklemeKarti onVazgec={onVazgec} />);

    expect(screen.getByText(/20–60 saniye sürer/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Vazgeç" }));
    expect(onVazgec).toHaveBeenCalledTimes(1);
  });

  it("negatif: 2. saniyede henüz sonraki aşamaya geçmez", () => {
    render(<BeklemeKarti onVazgec={() => {}} />);

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByRole("status").textContent).toBe(
      "Fotoğraf küçültülüyor…",
    );
  });
});
