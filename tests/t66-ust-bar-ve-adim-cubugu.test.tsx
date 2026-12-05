import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KartGezinme } from "@/components/child/KartGezinme";
import {
  GORUNUR_TAS_SAYISI,
  StepTrack,
  TAS_BOSLUK_PX,
  TAS_GENISLIK_PX,
  kaydirmaHedefiHesapla,
} from "@/components/ui/StepTrack";
import { TopBar } from "@/components/ui/TopBar";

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

describe("TopBar logo boyutu", () => {
  it("kompakt true ve false iken logo görseli ve başlık sınıfları birebir aynıdır (kompakt küçültmez)", () => {
    const { rerender } = render(<TopBar kompakt={false} />);
    const normalImg = screen.getByAltText("AdımAdım logosu");
    const normalBaslik = screen.getByText("AdımAdım");
    const normalImgSinif = normalImg.className;
    const normalBaslikSinif = normalBaslik.className;

    expect(normalImg.getAttribute("width")).toBe("64");
    expect(normalImg.getAttribute("height")).toBe("50");
    expect(normalImgSinif).toContain("sm:w-[64px]");
    expect(normalImgSinif).toContain("sm:h-[50px]");
    expect(normalImgSinif).toContain("w-[48px]");
    expect(normalImgSinif).toContain("h-[38px]");
    expect(normalImgSinif).not.toContain("max-height");
    expect(normalBaslikSinif).toContain("sm:text-[40px]");
    expect(normalBaslikSinif).toContain("text-[28px]");
    expect(normalBaslikSinif).not.toContain("max-height");

    rerender(<TopBar kompakt />);
    const kompaktImg = screen.getByAltText("AdımAdım logosu");
    const kompaktBaslik = screen.getByText("AdımAdım");

    expect(kompaktImg.className).toBe(normalImgSinif);
    expect(kompaktBaslik.className).toBe(normalBaslikSinif);
    expect(kompaktImg.getAttribute("width")).toBe("64");
    expect(kompaktImg.getAttribute("height")).toBe("50");
  });
});

describe("KartGezinme sabit düğme boyutu", () => {
  it("Ana sayfa, Geri ve İleri düğmeleri sabit boyut sınıfları taşır ve dış className düğmeleri değiştirmez", () => {
    const onGeri = vi.fn();
    const onIleri = vi.fn();

    const { rerender } = render(
      <KartGezinme
        geriMumkun
        ileriMumkun
        onGeri={onGeri}
        onIleri={onIleri}
      />,
    );

    const anaSayfa = screen.getByRole("link", { name: "Ana sayfaya dön" });
    const geri = screen.getByRole("button", { name: "Önceki kart" });
    const ileri = screen.getByRole("button", { name: "Sonraki kart" });

    for (const el of [anaSayfa, geri, ileri]) {
      expect(el.className).toContain("h-[48px]");
      expect(el.className).toContain("sm:h-[52px]");
      expect(el.className).toContain("text-[16px]");
      expect(el.className).toContain("sm:text-[19px]");
      expect(el.className).toContain("px-5");
      expect(el.className).toContain("rounded-[22px]");
    }

    const ilkSiniflar = [anaSayfa.className, geri.className, ileri.className];

    rerender(
      <KartGezinme
        geriMumkun
        ileriMumkun
        onGeri={onGeri}
        onIleri={onIleri}
        className="h-6 text-xs px-1"
      />,
    );

    expect(screen.getByRole("link", { name: "Ana sayfaya dön" }).className).toBe(
      ilkSiniflar[0],
    );
    expect(screen.getByRole("button", { name: "Önceki kart" }).className).toBe(
      ilkSiniflar[1],
    );
    expect(screen.getByRole("button", { name: "Sonraki kart" }).className).toBe(
      ilkSiniflar[2],
    );
  });
});

describe("StepTrack 7 taşlık kayan pencere", () => {
  it("kaydirmaHedefiHesapla 10. taşı ortalar, baş ve sonda kenara yaslar", () => {
    const adim = TAS_GENISLIK_PX + TAS_BOSLUK_PX;
    expect(GORUNUR_TAS_SAYISI).toBe(7);
    expect(kaydirmaHedefiHesapla(5, 3)).toBe(0);
    expect(kaydirmaHedefiHesapla(7, 4)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 1)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 4)).toBe(0);
    expect(kaydirmaHedefiHesapla(15, 10)).toBe(6 * adim);
    expect(kaydirmaHedefiHesapla(15, 15)).toBe(8 * adim);
  });

  it("toplam=15 iken 7 taşlık pencere açılır, 15 taş render edilir; ilk render animasyonsuz, simdiki=10 olunca smooth kayar", () => {
    const scrollToSpy = vi.fn();
    Element.prototype.scrollTo = scrollToSpy;

    const { rerender } = render(<StepTrack toplam={15} simdiki={1} />);
    expect(scrollToSpy).toHaveBeenCalledWith({
      left: 0,
      behavior: "auto",
    });

    rerender(<StepTrack toplam={15} simdiki={10} />);

    const track = screen.getByTestId("step-track");
    expect(track.dataset.pencere).toBe("true");

    const pencere = screen.getByTestId("step-track-pencere");
    expect(pencere.dataset.gorunurTas).toBe("7");
    expect(pencere.className).toContain("sm:w-[372px]");
    expect(pencere.className).toContain("overflow-x-auto");

    const taslar = screen.getAllByRole("listitem");
    expect(taslar).toHaveLength(15);
    expect(taslar[0].className).toContain("shrink-0");
    expect(taslar[0].className).toContain("sm:w-11");

    expect(screen.getByText("Adım 10 / 15")).toBeTruthy();
    expect(scrollToSpy).toHaveBeenLastCalledWith({
      left: kaydirmaHedefiHesapla(15, 10),
      behavior: "smooth",
    });
  });

  it("toplam=5 iken pencere açılmaz, tüm taşlar görünür (negatif)", () => {
    const scrollToSpy = vi.fn();
    Element.prototype.scrollTo = scrollToSpy;

    render(<StepTrack toplam={5} simdiki={3} />);

    expect(screen.getByTestId("step-track").dataset.pencere).toBe("false");
    expect(screen.queryByTestId("step-track-pencere")).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(scrollToSpy).not.toHaveBeenCalled();
  });

  it("Odak modunda animasyonsuz (behavior: auto) kayar (negatif)", () => {
    document.documentElement.dataset.mod = "odak";
    const scrollToSpy = vi.fn();
    Element.prototype.scrollTo = scrollToSpy;

    render(<StepTrack toplam={15} simdiki={10} />);

    expect(scrollToSpy).toHaveBeenCalledWith({
      left: kaydirmaHedefiHesapla(15, 10),
      behavior: "auto",
    });
  });

  it("prefers-reduced-motion aktifken animasyonsuz (behavior: auto) kayar (negatif)", () => {
    reducedMotionMock.mockReturnValue(true);
    const scrollToSpy = vi.fn();
    Element.prototype.scrollTo = scrollToSpy;

    render(<StepTrack toplam={15} simdiki={10} />);

    expect(scrollToSpy).toHaveBeenCalledWith({
      left: kaydirmaHedefiHesapla(15, 10),
      behavior: "auto",
    });
  });

  it("toplam=15 iken atlanan (?) taşa tıklayıp dönme çalışır", () => {
    const onAdimSec = vi.fn();
    Element.prototype.scrollTo = vi.fn();

    render(
      <StepTrack
        toplam={15}
        simdiki={10}
        cozulenler={[0, 1, 3, 4, 5, 6, 7, 8]}
        onAdimSec={onAdimSec}
      />,
    );

    const donDugme = screen.getByRole("button", { name: "3. soruya dön" });
    fireEvent.click(donDugme);
    expect(onAdimSec).toHaveBeenCalledWith(2);
  });
});
