import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AnswerBox,
  Button,
  Card,
  Chip,
  Mascot,
  type MascotHal,
  OdakToggle,
  SpeechBubble,
  StarBurst,
  StepTrack,
  StickyNote,
  Timer,
  TopBar,
} from "@/components/ui";

const reducedMotionMock = vi.fn(() => false);

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof import("motion/react")>(
    "motion/react",
  );
  return {
    ...actual,
    useReducedMotion: () => reducedMotionMock(),
  };
});

beforeEach(() => {
  reducedMotionMock.mockReturnValue(false);
  delete document.documentElement.dataset.mod;
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Button", () => {
  it("üç varyantta render olur ve tıklama çalışır", () => {
    const onClick = vi.fn();
    render(
      <div>
        <Button varyant="ana" ikon="/ikon/onay.svg" onClick={onClick}>
          Kontrol et
        </Button>
        <Button varyant="ikincil" ikon="/ikon/hoparlor.svg">
          Sesli Oku
        </Button>
        <Button varyant="ipucu" ikon="/ikon/ampul.svg">
          İpucu iste
        </Button>
      </div>,
    );

    const ana = screen.getByRole("button", { name: "Kontrol et" });
    const ikincil = screen.getByRole("button", { name: "Sesli Oku" });
    const ipucu = screen.getByRole("button", { name: "İpucu iste" });

    expect(ana).toBeTruthy();
    expect(ikincil).toBeTruthy();
    expect(ipucu).toBeTruthy();

    fireEvent.click(ana);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disabled iken tıklama onClick'i çağırmaz", () => {
    const onClick = vi.fn();
    render(
      <Button varyant="ana" disabled onClick={onClick}>
        Pasif
      </Button>,
    );

    const btn = screen.getByRole("button", { name: "Pasif" });
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Timer", () => {
  it("90/120 için 1:30 ve %75 çubuk gösterir", () => {
    render(<Timer kalanSn={90} toplamSn={120} />);
    expect(screen.getByText("1:30")).toBeTruthy();
    expect(screen.getByTestId("timer-bar").style.width).toBe("75%");
  });

  it("kalanSn negatif olduğunda 0:00 ve boş çubuk gösterir", () => {
    render(<Timer kalanSn={-5} toplamSn={120} />);
    expect(screen.getByText("0:00")).toBeTruthy();
    expect(screen.getByTestId("timer-bar").style.width).toBe("0%");
  });

  it("toplamSn = 0 veya NaN olduğunda çökmez ve 0:00 gösterir", () => {
    const { rerender } = render(<Timer kalanSn={30} toplamSn={0} />);
    expect(screen.getByText("0:00")).toBeTruthy();
    expect(screen.getByTestId("timer-bar").style.width).toBe("0%");

    rerender(<Timer kalanSn={Number.NaN} toplamSn={120} />);
    expect(screen.getByText("0:00")).toBeTruthy();
    expect(screen.getByTestId("timer-bar").style.width).toBe("0%");
  });
});

describe("StepTrack & StepStone", () => {
  it("normal değerlerde taşları ve Türkçe etiketleri gösterir", () => {
    render(<StepTrack toplam={6} simdiki={2} />);
    expect(screen.getByText("Adım 2 / 6")).toBeTruthy();
    expect(screen.getByLabelText("Adım 1, bitti")).toBeTruthy();
    expect(screen.getByLabelText("Adım 2, şimdi")).toBeTruthy();
    expect(screen.getByLabelText("Adım 3, sırada")).toBeTruthy();
  });

  it("simdiki aralık dışındaysa sınıra çeker (9 / 6 -> Adım 6 / 6)", () => {
    render(<StepTrack toplam={6} simdiki={9} />);
    expect(screen.getByText("Adım 6 / 6")).toBeTruthy();
    expect(screen.getByLabelText("Adım 6, şimdi")).toBeTruthy();
  });

  it("toplam = 0 olduğunda çökmez", () => {
    render(<StepTrack toplam={0} simdiki={1} />);
    expect(screen.getByText("Adım 0 / 0")).toBeTruthy();
  });
});

describe("SpeechBubble", () => {
  it("seviye = 0 için İpucu 1 / 3 ve 1 dolu nokta gösterir", () => {
    render(<SpeechBubble seviye={0}>İlk ipucu</SpeechBubble>);
    expect(screen.getByText("İpucu 1 / 3")).toBeTruthy();
    const dots = screen.getAllByTestId("hint-dot");
    expect(dots.filter((d) => d.dataset.filled === "true")).toHaveLength(1);
  });

  it("seviye = 5 için İpucu 3 / 3 ve 3 dolu nokta gösterir", () => {
    render(<SpeechBubble seviye={5}>Son ipucu</SpeechBubble>);
    expect(screen.getByText("İpucu 3 / 3")).toBeTruthy();
    const dots = screen.getAllByTestId("hint-dot");
    expect(dots.filter((d) => d.dataset.filled === "true")).toHaveLength(3);
  });
});

describe("OdakToggle", () => {
  it("tıklayınca html data-mod='odak' koyar ve tekrar tıklayınca kaldırır", () => {
    render(<OdakToggle />);
    const toggle = screen.getByRole("switch", { name: "Odak modu" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(toggle);
    expect(document.documentElement.dataset.mod).toBe("odak");
    expect(toggle.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(toggle);
    expect(document.documentElement.dataset.mod).toBeUndefined();
    expect(toggle.getAttribute("aria-checked")).toBe("false");
  });

  it("localStorage.setItem hata fırlatırken çökmez", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    render(<OdakToggle />);
    const toggle = screen.getByRole("switch", { name: "Odak modu" });

    expect(() => fireEvent.click(toggle)).not.toThrow();
    expect(document.documentElement.dataset.mod).toBe("odak");
    expect(toggle.getAttribute("aria-checked")).toBe("true");
  });
});

describe("StarBurst", () => {
  it("standart modda 7 yıldız render eder", () => {
    const { container } = render(<StarBurst aktif />);
    expect(screen.getByTestId("star-burst")).toBeTruthy();
    expect(container.querySelectorAll("svg")).toHaveLength(7);
  });

  it("data-mod='odak' iken boş render eder", () => {
    document.documentElement.dataset.mod = "odak";
    const { container } = render(<StarBurst aktif />);
    expect(container.innerHTML).toBe("");
  });

  it("reduced-motion aktifken boş render eder", () => {
    reducedMotionMock.mockReturnValue(true);
    const { container } = render(<StarBurst aktif />);
    expect(container.innerHTML).toBe("");
  });
});

describe("Mascot", () => {
  it("bilinmeyen hal verildiğinde kaplumbaga-mutlu.svg kullanır", () => {
    render(<Mascot hal={"bilinmeyen" as MascotHal} />);
    const img = screen.getByRole("img");
    expect(img.getAttribute("src")).toContain("kaplumbaga-mutlu.svg");
  });

  it("sevincli ve dusunen hallerini doğru görselle gösterir", () => {
    const { rerender } = render(<Mascot hal="sevincli" />);
    expect(screen.getByRole("img").getAttribute("src")).toContain(
      "kaplumbaga-sevincli.svg",
    );

    rerender(<Mascot hal="dusunen" />);
    expect(screen.getByRole("img").getAttribute("src")).toContain(
      "kaplumbaga-dusunen.svg",
    );
  });
});

describe("Card, Chip, StickyNote, AnswerBox, TopBar", () => {
  it("sunumsal bileşenler ve AnswerBox kontrollü giriş çalışır", () => {
    const handleChange = vi.fn();
    render(
      <div>
        <TopBar>
          <Chip renk="mavi">Soru 1</Chip>
        </TopBar>
        <Card>
          <StickyNote>Defterine yaz.</StickyNote>
          <AnswerBox
            value="14"
            onChange={handleChange}
            aria-label="Cevap kutusu"
            inputMode="numeric"
          />
        </Card>
      </div>,
    );

    expect(screen.getByText("AdımAdım")).toBeTruthy();
    expect(screen.getByText("Soru 1")).toBeTruthy();
    expect(screen.getByText("Defterine yaz.")).toBeTruthy();

    const input = screen.getByLabelText("Cevap kutusu") as HTMLInputElement;
    expect(input.value).toBe("14");
    expect(input.getAttribute("inputmode")).toBe("numeric");

    fireEvent.change(input, { target: { value: "23" } });
    expect(handleChange).toHaveBeenCalledWith("23");
  });
});
