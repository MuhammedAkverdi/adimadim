import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { TasmaSolmasi } from "@/components/child/TasmaSolmasi";
import { OkumaPaneli } from "@/components/reading/OkumaPaneli";
import { SoruKarti } from "@/components/reading/SoruKarti";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import type { Odev, OkumaMetni, Soru } from "@/lib/types";

let mockOkunanMetin: string | null = null;
const mockSeslendir = vi.fn();
const mockSesiDurdur = vi.fn();

vi.mock("@/components/reading/sesliOku", () => ({
  useSesliOkumaVar: () => true,
  useOkunanMetin: () => mockOkunanMetin,
  seslendir: (metin: string) => mockSeslendir(metin),
  sesiDurdur: () => mockSesiDurdur(),
  onYukleMetin: () => Promise.resolve(),
  sesVarMi: () => true,
}));

function secenekliSoru(no: number, ders: "matematik" | "turkce" = "matematik"): Soru {
  return {
    id: `${ders}-s${no}`,
    no,
    tur: "coktan_secmeli",
    govde: `${no}. soru metni nedir?`,
    secenekler: [
      { harf: "A", metin: "CokuzunbirkelimetasmamalisecenekA" },
      { harf: "B", metin: "On iki" },
      { harf: "C", metin: "On dört" },
      { harf: "D", metin: "On altı" },
    ],
    kontrol: "otomatik",
    cevap_turu: "secenek",
    dogru_cevap: "A",
    mikro_adimlar: [
      {
        yonerge: "Seçenekleri dikkatle incele.",
        sokratik_ipuclari: ["İlk seçeneğe bak.", "Sorudaki sayıları karşılaştır."],
      },
    ],
  };
}

function matematikOdeviOlustur(): Odev {
  return {
    surum: 1,
    baslik: "Matematik Çalışması",
    ders: "matematik",
    sinif: 3,
    sorular: [
      secenekliSoru(1, "matematik"),
      secenekliSoru(2, "matematik"),
      secenekliSoru(3, "matematik"),
      secenekliSoru(4, "matematik"),
    ],
  };
}

function turkceOdeviOlustur(): Odev {
  return {
    surum: 1,
    baslik: "Türkçe Çalışması",
    ders: "turkce",
    sinif: 3,
    sorular: [
      secenekliSoru(1, "turkce"),
      secenekliSoru(2, "turkce"),
      secenekliSoru(3, "turkce"),
      secenekliSoru(4, "turkce"),
    ],
  };
}

const ORNEK_METIN: OkumaMetni = {
  baslik: "Küçük Kuş",
  cumleler: [
    { no: 1, metin: "Bahçedeki küçük kuş sabah erkenden öttü." },
    { no: 2, metin: "Ağacın dalında neşeyle zıpladı." },
  ],
};

beforeEach(() => {
  mockOkunanMetin = null;
  mockSeslendir.mockReset();
  mockSesiDurdur.mockReset();
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("TasmaSolmasi (A5 bulgu 1 & 13)", () => {
  it("scrollHeight 300 iken minHeight 120px olur ve pt-1 sinifi bulunur", () => {
    const rafKuyruk: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafKuyruk.push(cb);
      return rafKuyruk.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    render(
      <TasmaSolmasi uzunSoru={true} sifirlamaAnahtari="s1-normal">
        <p>Uzun soru içeriği</p>
      </TasmaSolmasi>,
    );

    const alan = screen.getByTestId("soru-metni-alani");
    Object.defineProperty(alan, "scrollHeight", { value: 300, configurable: true });
    Object.defineProperty(alan, "clientHeight", { value: 120, configurable: true });

    act(() => {
      rafKuyruk.forEach((cb) => cb(0));
    });

    expect(alan.style.minHeight).toBe("120px");
    expect(alan.parentElement?.style.minHeight).toBe("120px");
    expect(alan.classList.contains("pt-1")).toBe(true);
  });

  it("kisa soruda (scrollHeight 83) minHeight 83px olur, 120px olmaz", () => {
    const rafKuyruk: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafKuyruk.push(cb);
      return rafKuyruk.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    render(
      <TasmaSolmasi uzunSoru={false} sifirlamaAnahtari="s2-normal">
        <p>Kısa soru</p>
      </TasmaSolmasi>,
    );

    const alan = screen.getByTestId("soru-metni-alani");
    Object.defineProperty(alan, "scrollHeight", { value: 83, configurable: true });
    Object.defineProperty(alan, "clientHeight", { value: 83, configurable: true });

    act(() => {
      rafKuyruk.forEach((cb) => cb(0));
    });

    expect(alan.style.minHeight).toBe("83px");
    expect(alan.style.minHeight).not.toBe("120px");
    expect(alan.parentElement?.style.minHeight).toBe("83px");
  });

  it("sifirlamaAnahtari degisince minHeight yeniden olculur", () => {
    const rafKuyruk: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafKuyruk.push(cb);
      return rafKuyruk.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    const { rerender } = render(
      <TasmaSolmasi uzunSoru={true} sifirlamaAnahtari="s1-normal">
        <p>Uzun soru</p>
      </TasmaSolmasi>,
    );

    const alan = screen.getByTestId("soru-metni-alani");
    Object.defineProperty(alan, "scrollHeight", { value: 300, configurable: true });
    act(() => {
      rafKuyruk.splice(0).forEach((cb) => cb(0));
    });
    expect(alan.style.minHeight).toBe("120px");

    Object.defineProperty(alan, "scrollHeight", { value: 83, configurable: true });
    rerender(
      <TasmaSolmasi uzunSoru={false} sifirlamaAnahtari="s1-odak">
        <p>Kısa soru</p>
      </TasmaSolmasi>,
    );
    act(() => {
      rafKuyruk.splice(0).forEach((cb) => cb(0));
    });
    expect(alan.style.minHeight).toBe("83px");
  });
});

describe("Mola ekrani guvenli ortalama (A5 bulgu 3)", () => {
  it("MatematikAkisi mola main ogelerinde justify-center-safe var, ciplak justify-center yok", () => {
    render(<MatematikAkisi odev={matematikOdeviOlustur()} />);

    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole("button", { name: /CokuzunbirkelimetasmamalisecenekA/ }));
      fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));
      fireEvent.click(screen.getByRole("button", { name: /Sonraki soru/i }));
    }

    expect(screen.getByRole("heading", { name: "Mola zamanı!" })).toBeTruthy();
    const main = document.querySelector("main");
    expect(main).not.toBeNull();
    expect(main?.classList.contains("justify-center-safe")).toBe(true);
    expect(main?.classList.contains("justify-center")).toBe(false);
    expect(main?.classList.contains("overflow-y-auto")).toBe(true);
  });

  it("TurkceAkisi mola main ogelerinde justify-center-safe var, ciplak justify-center yok", () => {
    render(<TurkceAkisi odev={turkceOdeviOlustur()} />);

    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole("button", { name: /CokuzunbirkelimetasmamalisecenekA/ }));
      fireEvent.click(screen.getByRole("button", { name: /Sonraki soru/i }));
    }

    expect(screen.getByRole("heading", { name: "Mola zamanı!" })).toBeTruthy();
    const main = document.querySelector("main");
    expect(main).not.toBeNull();
    expect(main?.classList.contains("justify-center-safe")).toBe(true);
    expect(main?.classList.contains("justify-center")).toBe(false);
    expect(main?.classList.contains("overflow-y-auto")).toBe(true);
  });
});

describe("Matematik secenek tasmasi ve kart overflow (A5 bulgu 9 & 16)", () => {
  it("MatematikAkisi secenek dugmesinde min-w-0, metinde break-words var ve boyut siniflari degismedi", () => {
    render(<MatematikAkisi odev={matematikOdeviOlustur()} />);

    const secenekBtn = screen.getByRole("button", {
      name: /CokuzunbirkelimetasmamalisecenekA/,
    });
    const secenekMetin = screen.getByText("CokuzunbirkelimetasmamalisecenekA");

    expect(secenekBtn.classList.contains("min-w-0")).toBe(true);
    expect(secenekMetin.classList.contains("min-w-0")).toBe(true);
    expect(secenekMetin.classList.contains("break-words")).toBe(true);

    // Negatif: mevcut boyut sınıfları korunur
    expect(secenekBtn.classList.contains("min-h-[52px]")).toBe(true);
    expect(secenekBtn.classList.contains("sm:min-h-[64px]")).toBe(true);
    expect(secenekBtn.classList.contains("text-[18px]")).toBe(true);
    expect(secenekBtn.classList.contains("sm:text-[22px]")).toBe(true);

    // Doğru aşamasında da seçenek düğmeleri korunur
    fireEvent.click(secenekBtn);
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));

    const dogruSecenekBtn = screen.getByRole("button", {
      name: /CokuzunbirkelimetasmamalisecenekA/,
    });
    const dogruSecenekMetin = screen.getByText("CokuzunbirkelimetasmamalisecenekA");
    expect(dogruSecenekBtn.classList.contains("min-w-0")).toBe(true);
    expect(dogruSecenekMetin.classList.contains("min-w-0")).toBe(true);
    expect(dogruSecenekMetin.classList.contains("break-words")).toBe(true);
    expect(dogruSecenekBtn.classList.contains("min-h-[52px]")).toBe(true);
    expect(dogruSecenekBtn.classList.contains("sm:min-h-[64px]")).toBe(true);
  });

  it("SoruKarti ve MatematikAkisi kartlarinda overflow-x-hidden ve overflow-y-auto bulunur", () => {
    const { unmount } = render(
      <SoruKarti
        soru={secenekliSoru(1, "turkce")}
        ders="turkce"
        sonSoruMu={false}
        onSonraki={() => {}}
      />,
    );

    const turkceKart = screen.getByTestId("soru-karti");
    expect(turkceKart.classList.contains("overflow-x-hidden")).toBe(true);
    expect(turkceKart.classList.contains("overflow-y-auto")).toBe(true);
    unmount();

    render(<MatematikAkisi odev={matematikOdeviOlustur()} />);
    const matKart = screen.getByTestId("soru-karti");
    expect(matKart.classList.contains("overflow-x-hidden")).toBe(true);
    expect(matKart.classList.contains("overflow-y-auto")).toBe(true);
  });
});

describe("OkumaPaneli mobil dinleme dugmesi (A5 bulgu 5)", () => {
  it("normal modda dinlenirken mobilde daire boyutu degismez, Dinleniyor metni gizlenir, sm+ siniflari korunur", () => {
    const { rerender } = render(<OkumaPaneli metin={ORNEK_METIN} />);

    const bostaBtn = screen.getByRole("button", { name: "1. cümleyi dinle" });
    expect(bostaBtn.classList.contains("h-12")).toBe(true);
    expect(bostaBtn.classList.contains("w-12")).toBe(true);

    mockOkunanMetin = ORNEK_METIN.cumleler[0].metin;
    rerender(<OkumaPaneli metin={ORNEK_METIN} />);

    const dinleniyorBtn = screen.getByRole("button", {
      name: "1. cümle dinleniyor, durdur",
    });
    expect(dinleniyorBtn.classList.contains("h-12")).toBe(true);
    expect(dinleniyorBtn.classList.contains("w-12")).toBe(true);
    expect(dinleniyorBtn.classList.contains("bg-yesil")).toBe(true);
    expect(dinleniyorBtn.classList.contains("px-3.5")).toBe(false);

    // Mobilde durdur ikonu görünür, "Dinleniyor…" metni gizli
    const durdurIkon = screen.getByTestId("dinleme-durdur-ikon");
    expect(durdurIkon.classList.contains("sm:hidden")).toBe(true);
    const metinSpan = screen.getByText("Dinleniyor…");
    expect(metinSpan.classList.contains("hidden")).toBe(true);
    expect(metinSpan.classList.contains("sm:inline")).toBe(true);

    // Negatif: sm+ sınıfları birebir korunur
    expect(dinleniyorBtn.classList.contains("sm:w-auto")).toBe(true);
    expect(dinleniyorBtn.classList.contains("sm:min-h-[48px]")).toBe(true);
    expect(dinleniyorBtn.classList.contains("sm:px-3.5")).toBe(true);
  });

  it("odak modunda dinlenirken mobilde daire boyutu (h-14 w-14) degismez, sm+ siniflari korunur", () => {
    document.documentElement.dataset.mod = "odak";
    mockOkunanMetin = ORNEK_METIN.cumleler[0].metin;

    render(<OkumaPaneli metin={ORNEK_METIN} />);

    const dinleniyorBtn = screen.getByRole("button", {
      name: "1. cümle dinleniyor, durdur",
    });
    expect(dinleniyorBtn.classList.contains("h-14")).toBe(true);
    expect(dinleniyorBtn.classList.contains("w-14")).toBe(true);
    expect(dinleniyorBtn.classList.contains("bg-yesil")).toBe(true);
    expect(dinleniyorBtn.classList.contains("px-3.5")).toBe(false);

    const durdurIkon = screen.getByTestId("dinleme-durdur-ikon");
    expect(durdurIkon.classList.contains("sm:hidden")).toBe(true);
    const metinSpan = screen.getByText("Dinleniyor…");
    expect(metinSpan.classList.contains("hidden")).toBe(true);
    expect(metinSpan.classList.contains("sm:inline")).toBe(true);

    // Negatif: sm+ sınıfları birebir korunur
    expect(dinleniyorBtn.classList.contains("sm:w-auto")).toBe(true);
    expect(dinleniyorBtn.classList.contains("sm:min-h-[56px]")).toBe(true);
    expect(dinleniyorBtn.classList.contains("sm:min-w-[56px]")).toBe(true);
    expect(dinleniyorBtn.classList.contains("sm:px-3.5")).toBe(true);
  });
});
