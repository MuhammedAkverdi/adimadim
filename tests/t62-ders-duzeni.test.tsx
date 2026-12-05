import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { YardimPaneli } from "@/components/child/YardimPaneli";
import { SoruKarti } from "@/components/reading/SoruKarti";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import type { Odev, Soru } from "@/lib/types";

let reducedMotionAktif = false;

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => reducedMotionAktif,
  };
});

function ornekSoru(no: number, govde: string, ders: "turkce" | "matematik" = "turkce"): Soru {
  return {
    id: `${ders}-soru-${no}`,
    no,
    tur: "acik_uclu",
    govde,
    cevap_turu: "metin",
    kontrol: "kendin_isaretle",
    mikro_adimlar: [
      {
        yonerge: "Cümleyi dikkatlice oku.",
        sokratik_ipuclari: ["İki kelimeye odaklan.", "Biri diğeriyle karşıt anlamlı."],
      },
    ],
  };
}

function ornekOdev(ders: "turkce" | "matematik", soruSayisi: number, ilkGovde: string): Odev {
  return {
    surum: 1,
    ders,
    baslik: ders === "turkce" ? "Zıt Anlamlı Kelimeler" : "Bölme Alıştırması",
    sorular: Array.from({ length: soruSayisi }, (_, i) =>
      ornekSoru(i + 1, i === 0 ? ilkGovde : `Soru ${i + 1} metni burada.`, ders),
    ),
  };
}

function YardimTestSarmalayici({ baslangicAcik = false }: { baslangicAcik?: boolean }) {
  const [acik, setAcik] = useState(baslangicAcik);
  const tetikleyiciRef = useRef<HTMLButtonElement | null>(null);
  return (
    <div>
      <button
        ref={tetikleyiciRef}
        type="button"
        onClick={() => setAcik(true)}
      >
        Yardım iste
      </button>
      <YardimPaneli
        acik={acik}
        onKapat={() => setAcik(false)}
        tetikleyiciRef={tetikleyiciRef}
        id="test-yardim"
      >
        <p>Yardım içeriği</p>
      </YardimPaneli>
    </div>
  );
}

beforeEach(() => {
  reducedMotionAktif = false;
  delete document.documentElement.dataset.mod;
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete document.documentElement.dataset.mod;
});

describe("T62 üst bölge tek satır ve kompakt düzen", () => {
  it("TurkceAkisi 14 soruda Ana sayfa -> StepTrack -> Geri/İleri tek nav kapsayıcısında", () => {
    const odev = ornekOdev(
      "turkce",
      14,
      "\"Yaşlı adam, genç torununa masal anlattı.\" cümlesindeki zıt anlamlı kelimeleri yaz.",
    );
    render(<TurkceAkisi odev={odev} />);

    const header = screen.getByRole("banner");
    expect(header.getAttribute("data-kompakt")).toBe("true");

    const nav = screen.getByRole("navigation", { name: "Kart gezinme" });
    expect(nav.className).toContain("lg:flex");
    expect(nav.className).toContain("lg:flex-nowrap");

    const anaSayfa = within(nav).getByRole("link", { name: "Ana sayfaya dön" });
    const stepTrack = within(nav).getByTestId("step-track");
    const geri = within(nav).getByRole("button", { name: "Önceki kart" });
    const ileri = within(nav).getByRole("button", { name: "Sonraki kart" });

    expect(
      anaSayfa.compareDocumentPosition(stepTrack) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      stepTrack.compareDocumentPosition(geri) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      geri.compareDocumentPosition(ileri) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(stepTrack.getAttribute("data-pencere")).toBe("true");
    expect(within(stepTrack).getAllByRole("listitem")).toHaveLength(14);
    expect(within(stepTrack).getByRole("list").className).toContain("flex-nowrap");
  });

  it("MatematikAkisi üst bölgesinde Ana sayfa -> StepTrack -> Geri/İleri aynı kapsayıcıda", () => {
    const odev = ornekOdev(
      "matematik",
      12,
      "24 elma 4 arkadaşa eşit paylaştırılırsa her birine kaç elma düşer?",
    );
    render(<MatematikAkisi odev={odev} demoModu />);

    const header = screen.getByRole("banner");
    expect(header.getAttribute("data-kompakt")).toBe("true");

    const nav = screen.getByRole("navigation", { name: "Kart gezinme" });
    const anaSayfa = within(nav).getByRole("link", { name: "Ana sayfaya dön" });
    const stepTrack = within(nav).getByTestId("step-track");
    const geri = within(nav).getByRole("button", { name: "Önceki kart" });

    expect(
      anaSayfa.compareDocumentPosition(stepTrack) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      stepTrack.compareDocumentPosition(geri) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe("T62 soru kartı taşma/kaydırma kontrolü", () => {
  it("kısa soruda data-uzun-soru false olur, soru metni alanı her zaman overflow-y-auto taşır (T75)", () => {
    const kisaSoru = ornekSoru(
      1,
      "\"Yaşlı adam, genç torununa masal anlattı.\" cümlesindeki zıt anlamlı kelimeleri yaz.",
    );
    render(<SoruKarti soru={kisaSoru} sonSoruMu={false} onSonraki={vi.fn()} />);

    const metinAlani = screen.getByTestId("soru-metni-alani");
    expect(metinAlani.getAttribute("data-uzun-soru")).toBe("false");
    expect(metinAlani.className).toContain("overflow-y-auto");
  });

  it("çok uzun soruda (>= 200 karakter) yalnızca soru metni alanında overflow-y-auto devreye girer", () => {
    const uzunMetin = "A".repeat(220);
    const uzunSoru = ornekSoru(1, uzunMetin);
    render(<SoruKarti soru={uzunSoru} sonSoruMu={false} onSonraki={vi.fn()} />);

    const metinAlani = screen.getByTestId("soru-metni-alani");
    expect(metinAlani.getAttribute("data-uzun-soru")).toBe("true");
    expect(metinAlani.className).toContain("overflow-y-auto");
  });

  it("MatematikAkisi kısa ve uzun soruda data-uzun-soru özniteliğini korur ve overflow-y-auto taşır (T75)", () => {
    const kisaOdev = ornekOdev("matematik", 2, "18 / 3 işlemi kaç eder?");
    const { unmount } = render(<MatematikAkisi odev={kisaOdev} demoModu />);
    const kisaAlan = screen.getByTestId("soru-metni-alani");
    expect(kisaAlan.getAttribute("data-uzun-soru")).toBe("false");
    expect(kisaAlan.className).toContain("overflow-y-auto");
    unmount();

    const uzunOdev = ornekOdev("matematik", 2, "B".repeat(210));
    render(<MatematikAkisi odev={uzunOdev} demoModu />);
    const uzunAlan = screen.getByTestId("soru-metni-alani");
    expect(uzunAlan.getAttribute("data-uzun-soru")).toBe("true");
    expect(uzunAlan.className).toContain("overflow-y-auto");
  });
});

describe("T62 YardimPaneli TopBar altı ve kayma geçişi", () => {
  it("normal modda TopBar altından başlar, kayma geçiş sınıfı vardır ve kapanma animasyonu bitince DOM'dan kalkar", () => {
    vi.useFakeTimers();
    render(<YardimTestSarmalayici />);

    const tetikleyici = screen.getByRole("button", { name: "Yardım iste" });
    fireEvent.click(tetikleyici);

    const kapsayici = screen.getByTestId("yardim-kapsayici");
    expect(kapsayici.className).toContain("top-[52px]");
    expect(kapsayici.className).toContain("sm:top-[60px]");
    expect(kapsayici.className).not.toContain("inset-0");

    const arkaplan = screen.getByTestId("yardim-arkaplan");
    expect(arkaplan.className).toContain("absolute");
    expect(arkaplan.className).not.toContain("fixed");

    const panel = screen.getByRole("dialog");
    expect(panel.className).toContain("transition-transform");
    expect(panel.className).toContain("duration-[250ms]");

    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));
    expect(document.activeElement).toBe(tetikleyici);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("yardim-bolumu").className).toContain("translate-x-full");

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
  });

  it("Esc tuşu paneli kapatır ve odağı tetikleyici düğmeye döndürür", () => {
    vi.useFakeTimers();
    render(<YardimTestSarmalayici />);

    const tetikleyici = screen.getByRole("button", { name: "Yardım iste" });
    fireEvent.click(tetikleyici);
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.activeElement).toBe(tetikleyici);

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
  });

  it("Odak modunda geçiş sınıfı yoktur ve anında kapanır (negatif)", () => {
    document.documentElement.dataset.mod = "odak";
    render(<YardimTestSarmalayici />);

    const tetikleyici = screen.getByRole("button", { name: "Yardım iste" });
    fireEvent.click(tetikleyici);

    const panel = screen.getByRole("dialog");
    expect(panel.className).not.toContain("transition-transform");
    expect(panel.className).not.toContain("duration-[250ms]");

    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(document.activeElement).toBe(tetikleyici);
  });

  it("prefers-reduced-motion açıkken geçiş sınıfı yoktur ve anında kapanır (negatif)", () => {
    reducedMotionAktif = true;
    render(<YardimTestSarmalayici />);

    const tetikleyici = screen.getByRole("button", { name: "Yardım iste" });
    fireEvent.click(tetikleyici);

    const panel = screen.getByRole("dialog");
    expect(panel.className).not.toContain("transition-transform");
    expect(panel.className).not.toContain("duration-[250ms]");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(document.activeElement).toBe(tetikleyici);
  });
});
