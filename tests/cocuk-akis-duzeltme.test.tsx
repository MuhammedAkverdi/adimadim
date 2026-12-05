import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import KutlamaSayfasi from "@/app/cocuk/bitti/page";
import {
  MatematikIstemci,
  ODEV_STORAGE_KEY,
} from "@/app/cocuk/matematik/MatematikIstemci";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import TurkceSayfasi from "@/app/cocuk/turkce/page";
import { KART_SURESI_SN, MatematikAkisi } from "@/components/child";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula } from "@/lib/schema";
import { sesIstemcisiniSifirla } from "@/lib/ses/istemci";
import { aktifOturum, oturumlariOku } from "@/lib/session/oturum";
import type { Odev } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";
import demoTurkceJson from "../fixtures/turkce-okuma.json";

const demoMatSonuc = odevDogrula(demoMatematikJson);
if (!demoMatSonuc.ok) throw new Error("Demo matematik fixture geçersiz.");
const DEMO_MAT: Odev = demoMatSonuc.odev;

const demoTurkceSonuc = odevDogrula(demoTurkceJson);
if (!demoTurkceSonuc.ok) throw new Error("Demo türkçe fixture geçersiz.");
const DEMO_TURKCE: Odev = demoTurkceSonuc.odev;

const pushMock = vi.fn();
let sorgu = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => new URLSearchParams(sorgu),
}));

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => false,
  };
});

beforeEach(() => {
  sorgu = "";
  pushMock.mockReset();
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  sesIstemcisiniSifirla();
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const SECENEKLI_ODEV: Odev = {
  surum: 1,
  ders: "matematik",
  baslik: "Seçenekli Alıştırma",
  sorular: [
    {
      id: "sec-1",
      no: 1,
      tur: "coktan_secmeli",
      govde: "24 elmayı 4 sepete eşit paylaştırırsak her sepette kaç elma olur?",
      kontrol: "otomatik",
      cevap_turu: "secenek",
      dogru_cevap: "B",
      secenekler: [
        { harf: "A", metin: "5" },
        { harf: "B", metin: "6" },
        { harf: "C", metin: "7" },
      ],
      mikro_adimlar: [
        {
          yonerge: "24'ü 4'e bölmek için 4'er ritmik say.",
          sokratik_ipuclari: [
            "4'ten başlayarak 24'e kadar sayalım mı?",
            "Kaç kere 4 dediğimizi parmaklarınla say.",
            "Bulduğun sayıyı gösteren şıkkı seç.",
          ],
        },
      ],
    },
    {
      id: "sec-2",
      no: 2,
      tur: "islem",
      govde: "12 / 3 = ?",
      kontrol: "otomatik",
      cevap_turu: "sayi",
      dogru_cevap: "4",
      mikro_adimlar: [
        {
          yonerge: "12 içinde kaç tane 3 var?",
          sokratik_ipuclari: [
            "3'er ritmik sayalım.",
            "3, 6, 9, 12 — kaç sayı söyledin?",
            "Sonucu kutuya yaz.",
          ],
        },
      ],
    },
  ],
};

describe("T12: biten ödev anahtarı temizliği", () => {
  it("gerçek matematik ödevi bitince adimadim.odev.aktif silinir", () => {
    const tekSoru = { ...DEMO_MAT, sorular: [DEMO_MAT.sorular[0]] };
    window.localStorage.setItem(ODEV_STORAGE_KEY, JSON.stringify(tekSoru));

    render(<MatematikIstemci />);
    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: tekSoru.sorular[0].dogru_cevap },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Bitir" }));

    expect(window.localStorage.getItem(ODEV_STORAGE_KEY)).toBeNull();
    expect(pushMock).toHaveBeenCalledWith("/cocuk/bitti");
  });

  it("negatif: demo matematik ödevi bitince adimadim.odev.aktif silinmez", () => {
    const kayitli = JSON.stringify(DEMO_MAT);
    window.localStorage.setItem(ODEV_STORAGE_KEY, kayitli);
    sorgu = "demo=1";

    render(<MatematikIstemci />);
    for (let i = 0; i < DEMO_MAT.sorular.length; i++) {
      const soru = DEMO_MAT.sorular[i];
      if (soru.kontrol === "kendin_isaretle") {
        fireEvent.click(screen.getByRole("button", { name: "Yaptım" }));
      } else if (soru.cevap_turu === "secenek") {
        const dogruSecenek = soru.secenekler?.find(
          (s) => s.harf === soru.dogru_cevap,
        );
        fireEvent.click(
          screen.getByRole("button", {
            name: new RegExp(`^${soru.dogru_cevap}\\s*${dogruSecenek?.metin ?? ""}`),
          }),
        );
        fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
      } else {
        fireEvent.change(screen.getByLabelText("Cevabın"), {
          target: { value: soru.dogru_cevap },
        });
        fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
      }
      const sonMu = i === DEMO_MAT.sorular.length - 1;
      fireEvent.click(
        screen.getByRole("button", { name: sonMu ? "Bitir" : "Sonraki soru" }),
      );
      const devamBtn = screen.queryByRole("button", { name: "Hazırım, devam" });
      if (devamBtn) fireEvent.click(devamBtn);
    }

    expect(window.localStorage.getItem(ODEV_STORAGE_KEY)).toBe(kayitli);
  });

  it("gerçek Türkçe ödevi bitince adimadim.odev.aktif silinir; demo bitince silinmez", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (input === "/api/defter") {
        return new Response(
          JSON.stringify({
            tamam: true,
            yanit: {
              durum: "tamam",
              adim_aciklamasi: "",
              sokratik_soru: "",
              tesvik: "Harika yazmışsın!",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 503 });
    });

    const defterFotoYukle = () => {
      const dosyaGirdisi = screen.getByTestId("defter-dosya-girdisi");
      const dosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
        type: "image/jpeg",
      });
      fireEvent.change(dosyaGirdisi, { target: { files: [dosya] } });
    };

    const tekTurkce = {
      ...DEMO_TURKCE,
      metin: undefined,
      sorular: [
        {
          id: "t-1",
          no: 1,
          tur: "acik_uclu" as const,
          govde: "Defterine bir cümle yaz.",
          kontrol: "kendin_isaretle" as const,
          cevap_turu: "metin" as const,
          mikro_adimlar: [
            {
              yonerge: "Kısa bir cümle yaz.",
              sokratik_ipuclari: ["İpucu 1", "İpucu 2", "İpucu 3"],
            },
          ],
        },
      ],
    };
    window.localStorage.setItem(ODEV_STORAGE_KEY, JSON.stringify(tekTurkce));

    render(<TurkceSayfasi />);
    defterFotoYukle();
    fireEvent.click(await screen.findByRole("button", { name: "Bitir" }));

    expect(window.localStorage.getItem(ODEV_STORAGE_KEY)).toBeNull();

    // Negatif: demo modunda kayıtlı ödev korunur
    cleanup();
    const kayitli = JSON.stringify(DEMO_MAT);
    window.localStorage.setItem(ODEV_STORAGE_KEY, kayitli);
    sorgu = "demo=1";

    render(<TurkceSayfasi />);
    fireEvent.click(
      screen.getByRole("button", { name: "Okudum, sorulara geç" }),
    );
    let molaGoruldu = false;
    for (let i = 0; i < DEMO_TURKCE.sorular.length; i++) {
      const soru = DEMO_TURKCE.sorular[i];
      const sonMu = i === DEMO_TURKCE.sorular.length - 1;
      if (soru.kontrol === "kendin_isaretle") {
        defterFotoYukle();
        fireEvent.click(
          await screen.findByRole("button", {
            name: sonMu ? "Bitir" : "Sonraki soru",
          }),
        );
      } else {
        if (soru.cevap_turu === "secenek") {
          const dogruSecenek = soru.secenekler?.find(
            (s) => s.harf === soru.dogru_cevap,
          );
          fireEvent.click(
            screen.getByRole("button", {
              name: new RegExp(`^${soru.dogru_cevap}\\s*${dogruSecenek?.metin ?? ""}`),
            }),
          );
        } else {
          fireEvent.change(screen.getByRole("textbox", { name: "Cevabın" }), {
            target: { value: soru.dogru_cevap },
          });
          fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
        }
        fireEvent.click(
          screen.getByRole("button", { name: sonMu ? "Bitir" : "Sonraki soru" }),
        );
      }
      const devamBtn = screen.queryByRole("button", { name: "Hazırım, devam" });
      if (devamBtn) {
        molaGoruldu = true;
        const molaMetni = document.body.textContent ?? "";
        for (const denetlenecek of DEMO_TURKCE.sorular) {
          if (denetlenecek.dogru_cevap) {
            expect(
              cevabiIceriyorMu(molaMetni, denetlenecek.dogru_cevap),
            ).toBe(false);
            if (denetlenecek.cevap_turu === "secenek") {
              const secenek = denetlenecek.secenekler?.find(
                (s) => s.harf === denetlenecek.dogru_cevap,
              );
              if (secenek) {
                expect(cevabiIceriyorMu(molaMetni, secenek.metin)).toBe(false);
              }
            }
          }
          for (const kabul of denetlenecek.kabul_edilen_cevaplar ?? []) {
            expect(cevabiIceriyorMu(molaMetni, kabul)).toBe(false);
          }
        }
        fireEvent.click(devamBtn);
      }
    }

    expect(molaGoruldu).toBe(true);
    expect(window.localStorage.getItem(ODEV_STORAGE_KEY)).toBe(kayitli);
  });
});

describe("T12: yenileyince kaldığı yerden devam", () => {
  it("aynı ödevde yeniden mount olunca yeni oturum açmaz ve kaldığı sorudan devam eder", () => {
    window.localStorage.setItem(ODEV_STORAGE_KEY, JSON.stringify(DEMO_MAT));

    const { unmount } = render(<MatematikIstemci />);
    const ilkOturumId = aktifOturum()?.id;
    expect(ilkOturumId).toBeTruthy();

    // 1. soruyu çöz ve 2. soruya geç
    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: DEMO_MAT.sorular[0].dogru_cevap },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));
    expect(screen.getByText(DEMO_MAT.sorular[1].govde)).toBeTruthy();

    // Sayfa yenileme simülasyonu
    unmount();
    render(<MatematikIstemci />);

    expect(aktifOturum()?.id).toBe(ilkOturumId);
    expect(oturumlariOku()).toHaveLength(0);
    expect(screen.getByText(DEMO_MAT.sorular[1].govde)).toBeTruthy();
  });

  it("negatif: farklı ödevde yeniden mount olunca yeni oturum açar ve 1. sorudan başlar", () => {
    window.localStorage.setItem(ODEV_STORAGE_KEY, JSON.stringify(DEMO_MAT));

    const { unmount } = render(<MatematikIstemci />);
    const ilkOturumId = aktifOturum()?.id;
    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: DEMO_MAT.sorular[0].dogru_cevap },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));

    unmount();

    // Farklı bir ödev yaz
    window.localStorage.setItem(
      ODEV_STORAGE_KEY,
      JSON.stringify(SECENEKLI_ODEV),
    );
    render(<MatematikIstemci />);

    expect(aktifOturum()?.id).toBeTruthy();
    expect(aktifOturum()?.id).not.toBe(ilkOturumId);
    expect(screen.getByText(SECENEKLI_ODEV.sorular[0].govde)).toBeTruthy();
  });
});

describe("T12: 3 yanlıştan sonra kilit, şıklı boş kontrol, Sesli Oku, mola", () => {
  it("negatif: 3 yanlıştan sonra cevap kutusu, Kontrol et ve Yardım iste pasif; Sonraki soru aktif; cevap sızmaz", () => {
    const ilkSoru = DEMO_MAT.sorular[0];
    const dogru = ilkSoru.dogru_cevap ?? "9";
    render(<MatematikAkisi odev={DEMO_MAT} />);

    const kutu = screen.getByLabelText("Cevabın") as HTMLInputElement;
    const kontrolBtn = screen.getByRole("button", {
      name: "Kontrol et",
    }) as HTMLButtonElement;

    for (const yanlis of ["1", "2", "3"]) {
      fireEvent.change(kutu, { target: { value: yanlis } });
      fireEvent.click(kontrolBtn);
    }

    expect(
      screen.getByText("Bu soruya velinle birlikte bakın."),
    ).toBeTruthy();
    expect(kutu.disabled).toBe(true);
    expect(kontrolBtn.disabled).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Yardım iste" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (
        screen.getByRole("button", {
          name: "Sonraki soru",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
    expect(cevabiIceriyorMu(document.body.textContent ?? "", dogru)).toBe(
      false,
    );
  });

  it("negatif: şıklı soruda 3 yanlıştan sonra şıklar, Kontrol et ve Yardım iste pasif olur", () => {
    render(<MatematikAkisi odev={SECENEKLI_ODEV} />);

    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole("button", { name: /A\s*5/ }));
      fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    }

    expect(
      screen.getByText("Bu soruya velinle birlikte bakın."),
    ).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: /A\s*5/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: /B\s*6/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Kontrol et" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Yardım iste" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      screen.getByRole("button", { name: "Sonraki soru" }),
    ).toBeTruthy();
  });

  it("şıklı soruda seçim yokken boş kontrol mesajı gösterir", () => {
    render(<MatematikAkisi odev={SECENEKLI_ODEV} />);

    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(
      screen.getByText("Önce bir seçenek seç, sonra kontrol edelim."),
    ).toBeTruthy();
  });

  it("hem Audio hem speechSynthesis yokken Sesli Oku düğmesi gösterilmez", () => {
    vi.stubGlobal("Audio", undefined);
    vi.stubGlobal("speechSynthesis", undefined);
    vi.stubGlobal("SpeechSynthesisUtterance", undefined);

    render(<MatematikAkisi odev={DEMO_MAT} />);
    expect(screen.queryByRole("button", { name: "Sesli Oku" })).toBeNull();
  });

  it("speechSynthesis yokken Audio varsa Sesli Oku görünür ve /api/ses ile çalar", async () => {
    const playMock = vi.fn().mockResolvedValue(undefined);
    const pauseMock = vi.fn();
    class SahteAudio {
      src = "";
      currentTime = 0;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      play = playMock;
      pause = pauseMock;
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
    vi.stubGlobal("SpeechSynthesisUtterance", undefined);
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: vi.fn(() => "blob:sahte-ses"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });

    try {
      render(<MatematikAkisi odev={DEMO_MAT} />);
      const dugme = screen.getByRole("button", { name: "Sesli Oku" });
      fireEvent.click(dugme);

      await waitFor(() => {
        expect(playMock).toHaveBeenCalledTimes(1);
      });
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/ses",
        expect.objectContaining({ method: "POST" }),
      );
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

  it("negatif: /api/ses hata verip speechSynthesis de yokken Sesli Oku tıklaması çökmez", async () => {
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
    vi.stubGlobal("SpeechSynthesisUtterance", undefined);

    render(<MatematikAkisi odev={DEMO_MAT} />);
    const dugme = screen.getByRole("button", { name: "Sesli Oku" });
    expect(() => fireEvent.click(dugme)).not.toThrow();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sesli Oku" })).toBeTruthy();
    });
    expect(playMock).not.toHaveBeenCalled();
  });

  it("süre dolunca mola aynı sorunun adımını gösterir ve Hazırım, devam sonrası sayaç sıfırlanır", () => {
    vi.useFakeTimers();
    render(<MatematikAkisi odev={DEMO_MAT} />);

    act(() => {
      vi.advanceTimersByTime(KART_SURESI_SN * 1000);
    });
    expect(screen.getByText("Kısa bir mola ister misin?")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Mola ver" }));
    expect(screen.getByText("Mola zamanı!")).toBeTruthy();
    expect(
      screen.getByText(`Adım 1 / ${DEMO_MAT.sorular.length}`),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Hazırım, devam" }));
    expect(screen.queryByText("Kısa bir mola ister misin?")).toBeNull();
    expect(screen.getByText(DEMO_MAT.sorular[0].govde)).toBeTruthy();
  });
});

describe("T12: /cocuk güncel durum ve dar ekran sınıfları", () => {
  it("/cocuk storage, focus ve visibilitychange olaylarında güncel ödevi gösterir", () => {
    render(<CocukKarsilamaSayfasi />);
    expect(
      screen.getByText("Velinden ödev fotoğrafı çekmesini iste."),
    ).toBeTruthy();

    window.localStorage.setItem(ODEV_STORAGE_KEY, JSON.stringify(DEMO_MAT));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(
      screen.getByRole("link", { name: "Ödevine başla" }).getAttribute("href"),
    ).toBe("/cocuk/matematik");

    window.localStorage.setItem(ODEV_STORAGE_KEY, JSON.stringify(DEMO_TURKCE));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(
      screen.getByRole("link", { name: "Ödevine başla" }).getAttribute("href"),
    ).toBe("/cocuk/turkce");

    window.localStorage.removeItem(ODEV_STORAGE_KEY);
    act(() => {
      window.dispatchEvent(new Event("storage"));
    });
    expect(
      screen.getByText("Velinden ödev fotoğrafı çekmesini iste."),
    ).toBeTruthy();
  });

  it("cevap kutusu ve /cocuk ile /cocuk/bitti maskotları dar ekran sınıflarına sahiptir", () => {
    render(<MatematikAkisi odev={DEMO_MAT} />);
    const kutu = screen.getByLabelText("Cevabın");
    expect(kutu.className).toContain("w-full");
    expect(kutu.className).toContain("max-w-[260px]");

    cleanup();
    render(<CocukKarsilamaSayfasi />);
    const cocukMaskot = screen.getByAltText(/maskot/i);
    expect(cocukMaskot.className).toContain("max-w-full");
    expect(cocukMaskot.className).toContain("h-auto");

    cleanup();
    render(<KutlamaSayfasi />);
    const bittiMaskot = screen.getByAltText(/maskot/i);
    expect(bittiMaskot.className).toContain("max-w-full");
    expect(bittiMaskot.className).toContain("h-auto");
  });
});
