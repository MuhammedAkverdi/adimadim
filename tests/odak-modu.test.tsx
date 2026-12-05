import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { odevDogrula } from "@/lib/schema";
import { sesTercihiYaz } from "@/lib/ses/ayar";
import * as sesIstemci from "@/lib/ses/istemci";
import type { Odev } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";
import demoTurkceJson from "../fixtures/turkce-okuma.json";

const matSonuc = odevDogrula(demoMatematikJson);
if (!matSonuc.ok) throw new Error("Demo matematik fixture geçersiz.");
const MAT_ODEV: Odev = matSonuc.odev;

const trSonuc = odevDogrula(demoTurkceJson);
if (!trSonuc.ok) throw new Error("Demo türkçe fixture geçersiz.");
const TR_ODEV: Odev = trSonuc.odev;

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => false,
  };
});

function odakAc() {
  document.documentElement.dataset.mod = "odak";
}

function odakKapat() {
  delete document.documentElement.dataset.mod;
}

beforeEach(() => {
  window.localStorage.clear();
  sesIstemci.sesIstemcisiniSifirla();
  odakKapat();
});

afterEach(() => {
  cleanup();
  odakKapat();
  sesIstemci.sesIstemcisiniSifirla();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Odak (DEHB) modu — MatematikAkisi", () => {
  it("Odak açık: Timer yok, 'N kart kaldı' var, 'Şimdi:' satırı duruma göre güncellenir; kapalı: Timer var, 'Şimdi:' yok (negatif)", () => {
    vi.spyOn(sesIstemci, "sesliOku").mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);

    // Negatif: Odak kapalı
    const { unmount } = render(<MatematikAkisi odev={MAT_ODEV} />);
    expect(screen.getByRole("timer")).toBeTruthy();
    expect(screen.queryByTestId("simdi-satiri")).toBeNull();
    expect(screen.queryByText(/kart kaldı/)).toBeNull();
    unmount();

    // Pozitif: Odak açık
    odakAc();
    render(<MatematikAkisi odev={MAT_ODEV} />);

    expect(screen.queryByRole("timer")).toBeNull();
    expect(
      screen.getByText(`${MAT_ODEV.sorular.length} kart kaldı`),
    ).toBeTruthy();
    expect(screen.getByText("Şimdi: soruyu oku.")).toBeTruthy();

    // Cevap kutusuna odaklanınca
    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.focus(kutu);
    expect(screen.getByText("Şimdi: defterinde çöz, cevabı yaz.")).toBeTruthy();

    // Yanlış cevapta
    fireEvent.change(kutu, { target: { value: "999" } });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    expect(
      screen.getByText("Şimdi: bir daha bak, istersen yardım iste."),
    ).toBeTruthy();
  });

  it("Odak açıkken kendin_isaretle sorusunda da cevap kutusu odaklanınca Şimdi satırı güncellenir", () => {
    vi.spyOn(sesIstemci, "sesliOku").mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);
    odakAc();

    const kendinOdev: Odev = {
      surum: 1,
      ders: "matematik",
      baslik: "Defter Çalışması",
      sorular: [
        {
          id: "kendin-1",
          no: 1,
          tur: "acik_uclu",
          govde: "Defterine iki eşit grup çiz.",
          kontrol: "kendin_isaretle",
          cevap_turu: "metin",
          mikro_adimlar: [
            {
              yonerge: "İki çember çiz.",
              sokratik_ipuclari: ["Kaç grup çizeceksin?"],
            },
          ],
        },
      ],
    };

    render(<MatematikAkisi odev={kendinOdev} />);
    expect(screen.getByText("Şimdi: soruyu oku.")).toBeTruthy();

    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.focus(kutu);
    expect(screen.getByText("Şimdi: defterinde çöz, cevabı yaz.")).toBeTruthy();
  });

  it("Odak'ta 2 karttan sonra 45 sn mola açılır ve Hazırım 15 sn sonra etkinleşir; kapalıyken 2'de mola yok, 3'te mola var (negatif)", () => {
    vi.useFakeTimers();
    vi.spyOn(sesIstemci, "sesliOku").mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);

    function soruCoz(cevap: string) {
      const kutu = screen.getByLabelText("Cevabın");
      fireEvent.change(kutu, { target: { value: cevap } });
      fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
      fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));
    }

    // Negatif: Odak kapalı — 2 karttan sonra mola yok, 3. karttan sonra mola var
    const { unmount } = render(<MatematikAkisi odev={MAT_ODEV} />);
    soruCoz(MAT_ODEV.sorular[0].dogru_cevap ?? "9");
    soruCoz(MAT_ODEV.sorular[1].dogru_cevap ?? "8");
    expect(screen.queryByText("Mola zamanı!")).toBeNull();
    soruCoz(MAT_ODEV.sorular[2].dogru_cevap ?? "6");
    expect(screen.getByText("Mola zamanı!")).toBeTruthy();
    expect(screen.getByText("1:00")).toBeTruthy();
    unmount();

    // Pozitif: Odak açık — 2 karttan sonra 45 sn mola, Hazırım 15 sn sonra etkin
    odakAc();
    render(<MatematikAkisi odev={MAT_ODEV} />);
    soruCoz(MAT_ODEV.sorular[0].dogru_cevap ?? "9");
    soruCoz(MAT_ODEV.sorular[1].dogru_cevap ?? "8");

    expect(screen.getByText("Mola zamanı!")).toBeTruthy();
    expect(screen.getByText("0:45")).toBeTruthy();
    expect(
      screen.getByText("Ayağa kalk, kollarını yukarı uzat."),
    ).toBeTruthy();

    const hazirimBtn = screen.getByRole("button", { name: "Hazırım" });
    expect((hazirimBtn as HTMLButtonElement).disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(14_000);
    });
    expect(
      (screen.getByRole("button", { name: "Hazırım" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(
      (screen.getByRole("button", { name: "Hazırım" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Hazırım" }));
    expect(screen.getByText(MAT_ODEV.sorular[2].govde)).toBeTruthy();
  });

  it("Odak'ta yeni kartta sesliOku bir kez çağrılır, etkileşimde durdur çağrılır; kapalıda otomatik çağrılmaz (negatif)", () => {
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);
    const durdurSpy = vi.spyOn(sesIstemci, "durdur");

    // Negatif: Odak kapalı
    const { unmount } = render(<MatematikAkisi odev={MAT_ODEV} />);
    expect(sesliOkuSpy).not.toHaveBeenCalled();
    unmount();

    // Pozitif: Odak açık
    sesliOkuSpy.mockClear();
    durdurSpy.mockClear();
    sesTercihiYaz("erkek");
    odakAc();

    render(<MatematikAkisi odev={MAT_ODEV} />);
    expect(sesliOkuSpy).toHaveBeenCalledTimes(1);
    expect(sesliOkuSpy).toHaveBeenCalledWith(MAT_ODEV.sorular[0].govde, {
      ses: "Puck",
    });

    // Başka bir öğeye tıklanınca ses durur
    fireEvent.pointerDown(screen.getByLabelText("Cevabın"));
    expect(durdurSpy).toHaveBeenCalled();
  });

  it("Odak'ta doğru cevapta StarBurst render edilmez, statik ✓ görünür", () => {
    vi.spyOn(sesIstemci, "sesliOku").mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);
    odakAc();

    render(<MatematikAkisi odev={MAT_ODEV} />);
    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, {
      target: { value: MAT_ODEV.sorular[0].dogru_cevap ?? "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(screen.queryByTestId("star-burst")).toBeNull();
    expect(screen.getByText("✓")).toBeTruthy();
    expect(screen.getByText("Harika!")).toBeTruthy();
  });
});

describe("Odak (DEHB) modu — TurkceAkisi ve OkumaPaneli", () => {
  it("Odak'ta okuma metni tek cümle görünür, 'Sonraki cümle' ile ilerler ve son cümlede 'Okudum, sorulara geç' açılır", () => {
    vi.spyOn(sesIstemci, "sesliOku").mockResolvedValue(undefined);
    vi.spyOn(sesIstemci, "onYukle").mockResolvedValue(undefined);

    const cumleler = TR_ODEV.metin!.cumleler;
    expect(cumleler.length).toBeGreaterThan(2);

    // Negatif: Odak kapalı — tüm cümleler aynı anda görünür
    const { unmount } = render(<TurkceAkisi odev={TR_ODEV} />);
    expect(screen.getByText(cumleler[0].metin)).toBeTruthy();
    expect(screen.getByText(cumleler[1].metin)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sonraki cümle" })).toBeNull();
    unmount();

    // Pozitif: Odak açık — tek cümle görünür, diğerleri gizli
    odakAc();
    render(<TurkceAkisi odev={TR_ODEV} />);

    expect(screen.getByText(cumleler[0].metin)).toBeTruthy();
    expect(screen.queryByText(cumleler[1].metin)).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Okudum, sorulara geç" }),
    ).toBeNull();

    // Sonraki cümle ile ilerle
    fireEvent.click(screen.getByRole("button", { name: "Sonraki cümle" }));
    expect(screen.queryByText(cumleler[0].metin)).toBeNull();
    expect(screen.getByText(cumleler[1].metin)).toBeTruthy();

    // Önceki ile geri dön
    fireEvent.click(screen.getByRole("button", { name: "Önceki" }));
    expect(screen.getByText(cumleler[0].metin)).toBeTruthy();
    expect(screen.queryByText(cumleler[1].metin)).toBeNull();

    // Son cümleye kadar ilerle
    for (let i = 0; i < cumleler.length - 1; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Sonraki cümle" }));
    }
    expect(screen.getByText(cumleler[cumleler.length - 1].metin)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sonraki cümle" })).toBeNull();

    const gecBtn = screen.getByRole("button", {
      name: "Okudum, sorulara geç",
    });
    expect(gecBtn).toBeTruthy();
    fireEvent.click(gecBtn);

    // İlk soru kartında "Şimdi:" satırı ve "N kart kaldı" var, StarBurst yok
    expect(screen.getByText("Şimdi: soruyu oku.")).toBeTruthy();
    expect(
      screen.getByText(`${TR_ODEV.sorular.length} kart kaldı`),
    ).toBeTruthy();
  });
});
