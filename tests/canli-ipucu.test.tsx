import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi, ODEV_FOTO_STORAGE_KEY } from "@/components/child";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula } from "@/lib/schema";
import type { Odev } from "@/lib/types";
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

describe("Canlı ipucu ve Adım'a anlat (MatematikAkisi)", () => {
  it("1. yanlışta /api/ipucu çağrılır, cocugunCevabi gönderilir, yanıt balonda görünür ve dogru_cevap ekranda yoktur", async () => {
    const ilkSoru = DEMO_ODEV.sorular[0];
    const dogruCevap = ilkSoru.dogru_cevap ?? "9";
    const canliYanit = "Grupları tek tek sayıp yeniden kontrol edelim mi?";

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: true,
          yanit: canliYanit,
          yanilgi_turu: "islem",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<MatematikAkisi odev={DEMO_ODEV} demoModu={false} />);

    const kutu = screen.getByLabelText("Cevabın");
    const kontrolBtn = screen.getByRole("button", { name: "Kontrol et" });

    fireEvent.change(kutu, { target: { value: "8" } });
    fireEvent.click(kontrolBtn);

    await waitFor(() => {
      expect(screen.getByText(canliYanit)).toBeTruthy();
    });

    expect(screen.getByText("Adım diyor ki:")).toBeTruthy();
    const ipucuCagrilari = fetchMock.mock.calls.filter(
      ([cagriUrl]) => cagriUrl === "/api/ipucu",
    );
    expect(ipucuCagrilari).toHaveLength(1);

    const [url, init] = ipucuCagrilari[0];
    expect(url).toBe("/api/ipucu");
    expect(init?.method).toBe("POST");
    const gonderilen = JSON.parse(String(init?.body)) as {
      soru: { govde: string; dogru_cevap: string };
      cocugunCevabi?: string;
    };
    expect(gonderilen.cocugunCevabi).toBe("8");
    expect(gonderilen.soru.govde).toBe(ilkSoru.govde);
    expect(gonderilen.soru.dogru_cevap).toBe(dogruCevap);

    expect(
      cevabiIceriyorMu(document.body.textContent ?? "", dogruCevap),
    ).toBe(false);
  });

  it("/api/ipucu 503 döndürünce balon görünmez ve 'Bir daha bakalım.' korunur", async () => {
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

    render(<MatematikAkisi odev={DEMO_ODEV} demoModu={false} />);

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "8" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(screen.getByText("Bir daha bakalım.")).toBeTruthy();

    await waitFor(() => {
      expect(screen.queryByTestId("adim-balonu")).toBeNull();
    });

    expect(screen.getByText("Bir daha bakalım.")).toBeTruthy();
  });

  it("Adım'a anlat: SpeechRecognition yokken yalnız metin kutusu görünür, gönderilince yanıt balonda görünür", async () => {
    const oncekiSpeech = Object.getOwnPropertyDescriptor(
      window,
      "SpeechRecognition",
    );
    const oncekiWebkit = Object.getOwnPropertyDescriptor(
      window,
      "webkitSpeechRecognition",
    );
    Reflect.deleteProperty(window, "SpeechRecognition");
    Reflect.deleteProperty(window, "webkitSpeechRecognition");

    const anlatYanit = "Harika başlangıç! Şimdi iki grubu bir araya sayalım mı?";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: true,
          yanit: anlatYanit,
          yanilgi_turu: "kavram",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    try {
      render(<MatematikAkisi odev={DEMO_ODEV} demoModu={false} />);

      fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
      fireEvent.click(screen.getByRole("button", { name: "Adım'a anlat" }));

      expect(screen.queryByRole("button", { name: "Konuş" })).toBeNull();
      const metinKutusu = screen.getByLabelText("Nasıl düşündüğünü yaz");
      expect(metinKutusu).toBeTruthy();

      fireEvent.change(metinKutusu, {
        target: { value: "Önce 27'den 3 çıkardım" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Gönder" }));

      await waitFor(() => {
        expect(screen.getByText(anlatYanit)).toBeTruthy();
      });

      const ipucuCagrilari = fetchMock.mock.calls.filter(
        ([cagriUrl]) => cagriUrl === "/api/ipucu",
      );
      expect(ipucuCagrilari).toHaveLength(1);
      const [, init] = ipucuCagrilari[0];
      const gonderilen = JSON.parse(String(init?.body)) as {
        cocugunAnlattigi?: string;
      };
      expect(gonderilen.cocugunAnlattigi).toBe("Önce 27'den 3 çıkardım");
    } finally {
      if (oncekiSpeech) {
        Object.defineProperty(window, "SpeechRecognition", oncekiSpeech);
      }
      if (oncekiWebkit) {
        Object.defineProperty(window, "webkitSpeechRecognition", oncekiWebkit);
      }
    }
  });
});

describe("Ödev sayfana bak (OdevSayfasi)", () => {
  it("localStorage anahtarı yokken düğme gösterilmez", () => {
    render(<MatematikAkisi odev={DEMO_ODEV} demoModu={false} />);
    expect(
      screen.queryByRole("button", { name: "Ödev sayfana bak" }),
    ).toBeNull();
  });

  it("geçersiz (data:image/ olmayan) değer varken düğme gösterilmez", () => {
    window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, "javascript:alert(1)");
    render(<MatematikAkisi odev={DEMO_ODEV} demoModu={false} />);
    expect(
      screen.queryByRole("button", { name: "Ödev sayfana bak" }),
    ).toBeNull();
  });

  it("localStorage anahtarı varken düğme görünür, katman açılır ve Esc ile kapanır", () => {
    window.localStorage.setItem(
      ODEV_FOTO_STORAGE_KEY,
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII=",
    );

    render(<MatematikAkisi odev={DEMO_ODEV} demoModu={false} />);

    const acBtn = screen.getByRole("button", { name: "Ödev sayfana bak" });
    fireEvent.click(acBtn);

    expect(screen.getByRole("dialog", { name: "Ödev sayfası" })).toBeTruthy();
    expect(screen.getByAltText("Ödev sayfası")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Kapat" })).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: "Ödev sayfası" })).toBeNull();
  });
});
