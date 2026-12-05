import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child";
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

function birYanlisYap() {
  fireEvent.change(screen.getByLabelText("Cevabın"), {
    target: { value: "8" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
}

function defterFotoYukle() {
  const dosyaGirdisi = screen.getByTestId("defter-dosya-girdisi");
  const dosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
    type: "image/jpeg",
  });
  fireEvent.change(dosyaGirdisi, { target: { files: [dosya] } });
}

describe("Defterimi göster (DefterKamera + MatematikAkisi)", () => {
  it("ilk yanlıştan önce görünmez; 1. yanlıştan sonra görünür ve hata_bulundu durumunda adım açıklamasını gösterir", async () => {
    const ilkSoru = DEMO_ODEV.sorular[0];
    const dogruCevap = ilkSoru.dogru_cevap ?? "9";

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        if (input === "/api/ipucu") {
          return new Response(
            JSON.stringify({ tamam: false, kod: "ag", mesaj: "Hata" }),
            { status: 503 },
          );
        }
        return new Response(
          JSON.stringify({
            tamam: true,
            yanit: {
              durum: "hata_bulundu",
              adim_aciklamasi: "Onlar basamağını toplarken eldeyi atlamışsın.",
              sokratik_soru: "Elde kalanı onlar basamağına eklersek ne olur?",
              tesvik: "Harika gidiyorsun!",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      });

    render(<MatematikAkisi odev={DEMO_ODEV} />);

    expect(
      screen.queryByRole("button", { name: "Defterimi göster" }),
    ).toBeNull();

    // Yardım bölümü açıkken de ilk yanlıştan önce görünmemeli
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    expect(
      screen.queryByRole("button", { name: "Defterimi göster" }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));

    birYanlisYap();
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));

    const defterBtn = await screen.findByRole("button", {
      name: "Defterimi göster",
    });
    expect(defterBtn).toBeTruthy();

    defterFotoYukle();

    await waitFor(() => {
      expect(
        screen.getByText(
          "Şu adıma bir daha bak: Onlar basamağını toplarken eldeyi atlamışsın.",
        ),
      ).toBeTruthy();
    });

    expect(
      screen.getByText("Elde kalanı onlar basamağına eklersek ne olur?"),
    ).toBeTruthy();

    expect(
      cevabiIceriyorMu(document.body.textContent ?? "", dogruCevap),
    ).toBe(false);

    const defterCagrisi = fetchMock.mock.calls.find(
      ([url]) => url === "/api/defter",
    );
    expect(defterCagrisi).toBeTruthy();
    expect(defterCagrisi?.[1]?.body).toBeInstanceOf(FormData);
  });

  it("okunamadi durumunda yeniden çek mesajını gösterir", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (input === "/api/ipucu") {
        return new Response(
          JSON.stringify({ tamam: false, kod: "ag", mesaj: "Hata" }),
          { status: 503 },
        );
      }
      return new Response(
        JSON.stringify({
          tamam: true,
          yanit: {
            durum: "okunamadi",
            adim_aciklamasi: "",
            sokratik_soru: "",
            tesvik: "",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    render(<MatematikAkisi odev={DEMO_ODEV} />);
    birYanlisYap();
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    await screen.findByRole("button", { name: "Defterimi göster" });

    defterFotoYukle();

    await waitFor(() => {
      expect(
        screen.getByText(
          "Fotoğraf net değil, biraz yaklaştırıp tekrar çeker misin?",
        ),
      ).toBeTruthy();
    });
  });

  it("ağ hatasında çökmez ve sakin yedek mesaj gösterir", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (input === "/api/ipucu") {
        return new Response(
          JSON.stringify({ tamam: false, kod: "ag", mesaj: "Hata" }),
          { status: 503 },
        );
      }
      throw new TypeError("Failed to fetch");
    });

    render(<MatematikAkisi odev={DEMO_ODEV} />);
    birYanlisYap();
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    await screen.findByRole("button", { name: "Defterimi göster" });

    defterFotoYukle();

    await waitFor(() => {
      expect(
        screen.getByText(
          "Şu an defterine bakamadım. Biraz sonra tekrar deneyebilirsin.",
        ),
      ).toBeTruthy();
    });
  });
});
