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
import { sesTercihiYaz } from "@/lib/ses/ayar";
import * as sesIstemci from "@/lib/ses/istemci";
import type { Ders, Odev } from "@/lib/types";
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

function yardimPaneliniAc() {
  fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
}

function defterFotoYukle() {
  const dosyaGirdisi = screen.getByTestId("defter-dosya-girdisi");
  const dosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
    type: "image/jpeg",
  });
  fireEvent.change(dosyaGirdisi, { target: { files: [dosya] } });
}

describe("T41: Matematikte her zaman Defterimi oku (yazılı + sesli geri bildirim)", () => {
  it("otomatik matematik sorusunda Yardım panelinde görünür (kapalıyken kartta yok)", () => {
    render(<MatematikAkisi odev={DEMO_ODEV} />);

    expect(
      screen.queryByRole("button", { name: "Defterimi oku" }),
    ).toBeNull();

    yardimPaneliniAc();
    const dialog = screen.getByRole("dialog", { name: "Yardım" });
    const defterOkuBtn = screen.getByRole("button", { name: "Defterimi oku" });

    expect(defterOkuBtn).toBeTruthy();
    expect(dialog.contains(defterOkuBtn)).toBe(true);
  });

  it.each<Ders>(["turkce", "fen", "sosyal"])(
    "negatif: %s dersinde Defterimi oku düğmesi görünmez",
    (ders) => {
      const digerDersOdev: Odev = { ...DEMO_ODEV, ders };
      render(<MatematikAkisi odev={digerDersOdev} />);

      expect(
        screen.queryByRole("button", { name: "Defterimi oku" }),
      ).toBeNull();
    },
  );

  it("hata_bulundu: balon metni ve sesliOku aynı metinle çağrılır; yanlış sayacı artmaz (negatif)", async () => {
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);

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
              tesvik: "Çok yaklaştın!",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      });

    render(<MatematikAkisi odev={DEMO_ODEV} />);

    yardimPaneliniAc();
    defterFotoYukle();

    const beklenenMetin =
      "Onlar basamağını toplarken eldeyi atlamışsın. Elde kalanı onlar basamağına eklersek ne olur?";

    await waitFor(() => {
      expect(screen.getByTestId("adim-balonu")).toBeTruthy();
      expect(screen.getByText(beklenenMetin)).toBeTruthy();
    });

    expect(sesliOkuSpy).toHaveBeenCalledWith(beklenenMetin, { ses: "Aoede" });

    // /api/defter isteğinde dogru_cevap ve ara_degerler gönderilmeli
    const defterCagrisi = fetchMock.mock.calls.find(
      ([url]) => url === "/api/defter",
    );
    expect(defterCagrisi).toBeTruthy();
    const formData = defterCagrisi?.[1]?.body as FormData;
    const soruJson = JSON.parse(String(formData.get("soru"))) as {
      govde: string;
      dogru_cevap?: string;
      ara_degerler?: string[];
    };
    expect(soruJson.dogru_cevap).toBe(DEMO_ODEV.sorular[0].dogru_cevap);
    const beklenenAraDegerler = DEMO_ODEV.sorular[0].mikro_adimlar
      .map((a) => a.dogru_ara_deger)
      .filter((v): v is string => Boolean(v));
    if (beklenenAraDegerler.length > 0) {
      expect(soruJson.ara_degerler).toEqual(beklenenAraDegerler);
    }

    // Negatif: yanlış sayacı artmadı — 2 kez Kontrol et ile yanlış yapınca hâlâ kilitlenmez
    const girdi = screen.getByLabelText("Cevabın") as HTMLInputElement;
    const kontrolBtn = screen.getByRole("button", {
      name: "Kontrol et",
    }) as HTMLButtonElement;

    fireEvent.change(girdi, { target: { value: "1" } });
    fireEvent.click(kontrolBtn);
    expect(kontrolBtn.disabled).toBe(false);

    fireEvent.change(girdi, { target: { value: "2" } });
    fireEvent.click(kontrolBtn);
    expect(kontrolBtn.disabled).toBe(false);
  });

  it("tamam: yazılı + sesli teşvik verir, otomatik geçiş yapmaz, kutu ve Kontrol et aynı kalır (negatif)", async () => {
    sesTercihiYaz("erkek");
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: true,
          yanit: {
            durum: "tamam",
            adim_aciklamasi: "",
            sokratik_soru: "",
            tesvik: "Harika çözmüşsün!",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<MatematikAkisi odev={DEMO_ODEV} />);

    const ilkSoruGovde = DEMO_ODEV.sorular[0].govde;
    yardimPaneliniAc();
    defterFotoYukle();

    const beklenenMetin =
      "Harika çözmüşsün! Şimdi sonucu kutuya yaz ve Kontrol et'e bas.";

    await waitFor(() => {
      expect(screen.getByText(beklenenMetin)).toBeTruthy();
    });

    expect(sesliOkuSpy).toHaveBeenCalledWith(beklenenMetin, { ses: "Puck" });

    // Negatif: otomatik geçiş yok, aynı soru, kutu ve Kontrol et etkin
    expect(screen.getByText(ilkSoruGovde)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sonraki soru" })).toBeNull();
    const girdi = screen.getByLabelText("Cevabın") as HTMLInputElement;
    const kontrolBtn = screen.getByRole("button", {
      name: "Kontrol et",
    }) as HTMLButtonElement;
    expect(girdi.disabled).toBe(false);
    expect(kontrolBtn.disabled).toBe(false);
  });

  it("beklerken 'Adım defterini okuyor…' gösterir ve dogru_yolda durumunda sesli + yazılı döner", async () => {
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);

    let coz: ((yanit: Response) => void) | undefined;
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      if (input === "/api/ses") {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return new Promise<Response>((resolve) => {
        coz = resolve;
      });
    });

    render(<MatematikAkisi odev={DEMO_ODEV} />);
    yardimPaneliniAc();
    defterFotoYukle();

    expect(screen.getByText("Adım defterini okuyor…")).toBeTruthy();

    await waitFor(() => {
      expect(typeof coz).toBe("function");
    });

    coz?.(
      new Response(
        JSON.stringify({
          tamam: true,
          yanit: {
            durum: "dogru_yolda",
            adim_aciklamasi: "İlk adımı güzel kurmuşsun.",
            sokratik_soru: "Şimdi ikinci toplama işlemini yapalım mı?",
            tesvik: "Süper gidiyorsun!",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const beklenen =
      "Süper gidiyorsun! Şimdi ikinci toplama işlemini yapalım mı?";

    await waitFor(() => {
      expect(screen.getByText(beklenen)).toBeTruthy();
    });
    expect(sesliOkuSpy).toHaveBeenCalledWith(beklenen, { ses: "Aoede" });
  });

  it("API 503 döndüğünde sakin mesaj verir, sesli okur ve çökmez", async () => {
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: false,
          kod: "sunucu",
          mesaj: "Geçici servis hatası",
        }),
        { status: 503, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<MatematikAkisi odev={DEMO_ODEV} />);
    yardimPaneliniAc();
    defterFotoYukle();

    const beklenen =
      "Şu an defterine bakamadım, kutuya yazarak devam edebilirsin.";

    await waitFor(() => {
      expect(screen.getByText(beklenen)).toBeTruthy();
    });
    expect(sesliOkuSpy).toHaveBeenCalledWith(beklenen, { ses: "Aoede" });
    expect(screen.getByLabelText("Cevabın")).toBeTruthy();
  });

  it("negatif: Yardım bölümünde ilk anda da 1. yanlıştan sonra da 'Defterimi göster' yoktur", () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ tamam: false, kod: "ag", mesaj: "Hata" }),
        { status: 503 },
      ),
    );

    render(<MatematikAkisi odev={DEMO_ODEV} />);

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    expect(
      screen.queryByRole("button", { name: "Defterimi göster" }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));

    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "8" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));

    expect(
      screen.queryByRole("button", { name: "Defterimi göster" }),
    ).toBeNull();
  });

  it("Odak modunda ikon düğme olarak çalışır ve geri bildirimi yazılı + sesli verir", async () => {
    document.documentElement.dataset.mod = "odak";
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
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
      ),
    );

    render(<MatematikAkisi odev={DEMO_ODEV} />);

    yardimPaneliniAc();
    const dialog = screen.getByRole("dialog", { name: "Yardım" });
    const defterOkuBtn = screen.getByRole("button", { name: "Defterimi oku" });
    expect(dialog.contains(defterOkuBtn)).toBe(true);

    defterFotoYukle();

    const beklenen =
      "Fotoğraf net değil, biraz yaklaştırıp tekrar çeker misin?";
    await waitFor(() => {
      expect(screen.getByText(beklenen)).toBeTruthy();
    });
    expect(sesliOkuSpy).toHaveBeenCalledWith(beklenen, { ses: "Aoede" });
  });
});
