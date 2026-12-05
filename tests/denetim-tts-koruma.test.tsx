import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OkumaPaneli } from "@/components/reading/OkumaPaneli";
import { sesIstemcisiniSifirla } from "@/lib/ses/istemci";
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
    sesIstemcisiniSifirla();
    cleanup();
    vi.unstubAllGlobals();
  });

  it("hem Audio hem window.speechSynthesis undefined iken dinle düğmesini gizler, render ve unmount çökmez", () => {
    vi.stubGlobal("Audio", undefined);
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

  it("speechSynthesis undefined iken Audio varsa dinle düğmesi görünür ve /api/ses ile çalar", async () => {
    const playMock = vi.fn().mockResolvedValue(undefined);
    class SahteAudio {
      src = "";
      currentTime = 0;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      play = playMock;
      pause = vi.fn();
    }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "audio/wav" }),
      blob: async () => new Blob(["sahte-ses"], { type: "audio/wav" }),
    });

    const oncekiCreateObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      "createObjectURL",
    );
    const oncekiRevokeObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      "revokeObjectURL",
    );

    vi.stubGlobal("Audio", SahteAudio);
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("speechSynthesis", undefined);
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: vi.fn(() => "blob:okuma-ses"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });

    try {
      const { unmount } = render(<OkumaPaneli metin={ORNEK_METIN} />);
      const dugme = screen.getByRole("button", { name: "1. cümleyi dinle" });
      fireEvent.click(dugme);

      await waitFor(() => {
        expect(playMock).toHaveBeenCalledTimes(1);
      });
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/ses",
        expect.objectContaining({ method: "POST" }),
      );
      expect(() => unmount()).not.toThrow();
    } finally {
      if (oncekiCreateObjectURL) {
        Object.defineProperty(URL, "createObjectURL", oncekiCreateObjectURL);
      } else {
        Reflect.deleteProperty(URL, "createObjectURL");
      }
      if (oncekiRevokeObjectURL) {
        Object.defineProperty(URL, "revokeObjectURL", oncekiRevokeObjectURL);
      } else {
        Reflect.deleteProperty(URL, "revokeObjectURL");
      }
    }
  });

  it("negatif: /api/ses hata verip speechSynthesis de yokken dinle tıklaması çökmez", async () => {
    const playMock = vi.fn().mockResolvedValue(undefined);
    class SahteAudio {
      src = "";
      currentTime = 0;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      play = playMock;
      pause = vi.fn();
    }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      headers: new Headers(),
    });

    vi.stubGlobal("Audio", SahteAudio);
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("speechSynthesis", undefined);

    const { unmount } = render(<OkumaPaneli metin={ORNEK_METIN} />);
    const dugme = screen.getByRole("button", { name: "1. cümleyi dinle" });
    expect(() => fireEvent.click(dugme)).not.toThrow();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "1. cümleyi dinle" }),
      ).toBeTruthy();
    });
    expect(playMock).not.toHaveBeenCalled();
    expect(() => unmount()).not.toThrow();
  });

  it("Audio yok ve speechSynthesis.speak işlev değilse render, tıklama ve unmount çökmez", () => {
    vi.stubGlobal("Audio", undefined);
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
    const dugme = screen.queryByRole("button", { name: "1. cümleyi dinle" });
    if (dugme) {
      expect(() => fireEvent.click(dugme)).not.toThrow();
    }
    expect(() => unmount()).not.toThrow();
  });

  it("speechSynthesis.speak hata fırlattığında tıklama OkumaPaneli'ni çökertmez", async () => {
    const speak = vi.fn(() => {
      throw new Error("TTS kullanılamıyor");
    });
    const cancel = vi.fn();

    vi.stubGlobal("Audio", undefined);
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
    await waitFor(() => {
      expect(speak).toHaveBeenCalledTimes(1);
    });
    expect(() => unmount()).not.toThrow();
  });

  it("speechSynthesis.cancel tıklamada ve unmount sırasında hata fırlattığında çökmez", () => {
    const speak = vi.fn();
    const cancel = vi.fn(() => {
      throw new Error("cancel hatası");
    });

    vi.stubGlobal("Audio", undefined);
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
