import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OkumaPaneli } from "@/components/reading/OkumaPaneli";
import type { OkumaMetni } from "@/lib/types";

const ORNEK_METIN: OkumaMetni = {
  baslik: "Kısa Parça",
  cumleler: [
    { no: 1, metin: "Tospik güneşli bir sabah uyandı." },
    { no: 2, metin: "Bahçede sarı bir kelebek gördü." },
  ],
};

describe("Denetim — OkumaPaneli TTS koruması", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("window.speechSynthesis undefined iken dinle düğmesini gizler, render ve unmount çökmez", () => {
    vi.stubGlobal("speechSynthesis", undefined);
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        rate = 1;
        constructor(public text: string) {}
      }
    );

    const { unmount } = render(<OkumaPaneli metin={ORNEK_METIN} />);
    expect(screen.getByText(ORNEK_METIN.cumleler[0].metin)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /dinle/ })).toBeNull();
    expect(() => unmount()).not.toThrow();
  });

  it("speechSynthesis.speak işlev değilse dinle düğmesini gizler ve çökmez", () => {
    vi.stubGlobal("speechSynthesis", {});
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        rate = 1;
        constructor(public text: string) {}
      }
    );

    const { unmount } = render(<OkumaPaneli metin={ORNEK_METIN} />);
    expect(screen.queryByRole("button", { name: /dinle/ })).toBeNull();
    expect(() => unmount()).not.toThrow();
  });

  it("speechSynthesis.speak hata fırlattığında tıklama OkumaPaneli'ni çökertmez", () => {
    const speak = vi.fn(() => {
      throw new Error("TTS kullanılamıyor");
    });
    const cancel = vi.fn();

    vi.stubGlobal("speechSynthesis", { speak, cancel });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        rate = 1;
        constructor(public text: string) {}
      }
    );

    const { unmount } = render(<OkumaPaneli metin={ORNEK_METIN} />);
    const dugme = screen.getByRole("button", { name: "1. cümleyi dinle" });
    expect(() => fireEvent.click(dugme)).not.toThrow();
    expect(speak).toHaveBeenCalledTimes(1);
    expect(() => unmount()).not.toThrow();
  });

  it("speechSynthesis.cancel tıklamada ve unmount sırasında hata fırlattığında çökmez", () => {
    const speak = vi.fn();
    const cancel = vi.fn(() => {
      throw new Error("cancel hatası");
    });

    vi.stubGlobal("speechSynthesis", { speak, cancel });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        rate = 1;
        constructor(public text: string) {}
      }
    );

    const { unmount } = render(<OkumaPaneli metin={ORNEK_METIN} />);
    const dugme = screen.getByRole("button", { name: "1. cümleyi dinle" });
    expect(() => fireEvent.click(dugme)).not.toThrow();
    expect(() => unmount()).not.toThrow();
  });
});
