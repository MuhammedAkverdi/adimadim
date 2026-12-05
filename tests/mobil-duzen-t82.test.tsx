import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/veli",
}));

import CocukSayfasi from "@/app/cocuk/page";
import { YardimPaneli } from "@/components/child/YardimPaneli";
import { PaywallKarti } from "@/components/parent/PaywallKarti";
import { VeliPaneli } from "@/components/parent/VeliPaneli";
import { Button } from "@/components/ui/Button";
import { StepTrack } from "@/components/ui/StepTrack";

function sahteRect(bottom: number): DOMRect {
  return {
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    bottom,
    right: 360,
    width: 360,
    height: bottom,
    toJSON: () => ({}),
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("T82 mobil düzen ve erişilebilirlik düzeltmeleri", () => {
  describe("YardimPaneli üst çubuk ölçümü", () => {
    it("header alt kenarı 96 px ölçülünce panel top: 96px olur ve resize'da güncellenir", () => {
      let altKenar = 96;
      const { rerender } = render(
        <>
          <header data-testid="ust-cubuk">Üst çubuk</header>
          <YardimPaneli acik={false} onKapat={vi.fn()}>
            <p>İpucu</p>
          </YardimPaneli>
        </>,
      );

      const header = screen.getByTestId("ust-cubuk");
      vi.spyOn(header, "getBoundingClientRect").mockImplementation(() =>
        sahteRect(altKenar),
      );

      rerender(
        <>
          <header data-testid="ust-cubuk">Üst çubuk</header>
          <YardimPaneli acik onKapat={vi.fn()}>
            <p>İpucu</p>
          </YardimPaneli>
        </>,
      );

      const kapsayici = screen.getByTestId("yardim-kapsayici");
      expect(kapsayici.style.top).toBe("96px");

      altKenar = 60;
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });
      expect(kapsayici.style.top).toBe("60px");
    });

    it("header yoksa eski fallback sınıfları geçerli kalır (negatif)", () => {
      render(
        <YardimPaneli acik onKapat={vi.fn()}>
          <p>İpucu</p>
        </YardimPaneli>,
      );

      const kapsayici = screen.getByTestId("yardim-kapsayici");
      expect(kapsayici.style.top).toBe("");
      expect(kapsayici.className).toContain("top-[52px]");
      expect(kapsayici.className).toContain("sm:top-[60px]");
    });

    it("header ölçülemiyorsa (bottom 0) eski fallback sınıfları geçerli kalır (negatif)", () => {
      const { rerender } = render(
        <>
          <header data-testid="ust-cubuk">Üst çubuk</header>
          <YardimPaneli acik={false} onKapat={vi.fn()}>
            <p>İpucu</p>
          </YardimPaneli>
        </>,
      );

      const header = screen.getByTestId("ust-cubuk");
      vi.spyOn(header, "getBoundingClientRect").mockReturnValue(sahteRect(0));

      rerender(
        <>
          <header data-testid="ust-cubuk">Üst çubuk</header>
          <YardimPaneli acik onKapat={vi.fn()}>
            <p>İpucu</p>
          </YardimPaneli>
        </>,
      );

      const kapsayici = screen.getByTestId("yardim-kapsayici");
      expect(kapsayici.style.top).toBe("");
      expect(kapsayici.className).toContain("top-[52px]");
      expect(kapsayici.className).toContain("sm:top-[60px]");
    });
  });

  describe("VeliPaneli seçilen dosya adı bölünmesi", () => {
    it("dosya adı span'ında break-all bulunur, önek kapsayıcısında bulunmaz (negatif)", () => {
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:test-foto");
      vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

      const { container } = render(<VeliPaneli />);
      const dosyaInput = container.querySelector<HTMLInputElement>(
        'input[type="file"]',
      );
      expect(dosyaInput).not.toBeNull();

      const dosya = new File(["icerik"], "uzun_odev_fotografi_2026.jpg", {
        type: "image/jpeg",
      });
      fireEvent.change(dosyaInput!, { target: { files: [dosya] } });

      const dosyaAdiSpan = screen.getByText("uzun_odev_fotografi_2026.jpg");
      expect(dosyaAdiSpan.tagName).toBe("SPAN");
      expect(dosyaAdiSpan.className).toContain("break-all");

      const onekKapsayici = dosyaAdiSpan.parentElement;
      expect(onekKapsayici).not.toBeNull();
      expect(onekKapsayici!.textContent).toContain("Seçilen fotoğraf:");
      expect(onekKapsayici!.className).toContain("break-words");
      expect(onekKapsayici!.className).not.toContain("break-all");
    });
  });

  describe("Button satır aralığı ve yükseklik regresyonu", () => {
    it("leading-tight, py-2.5 ve min-h-[76px] içerir; leading-none içermez", () => {
      render(<Button>Devam et</Button>);
      const dugme = screen.getByRole("button", { name: "Devam et" });
      expect(dugme.className).toContain("leading-tight");
      expect(dugme.className).toContain("py-2.5");
      expect(dugme.className).toContain("min-h-[76px]");
      expect(dugme.className).not.toContain("leading-none");
    });
  });

  describe("StepTrack mobil pencere genişliği ve iç boşluğu", () => {
    it("mobilde w-[300px] px-1.5, masaüstünde sm:w-[372px] sm:px-2 aynen kalır", () => {
      render(<StepTrack toplam={10} simdiki={1} />);
      const pencere = screen.getByTestId("step-track-pencere");
      expect(pencere.className).toContain("w-[300px]");
      expect(pencere.className).toContain("px-1.5");
      expect(pencere.className).toContain("sm:w-[372px]");
      expect(pencere.className).toContain("sm:px-2");
      expect(pencere.className).not.toContain("w-[288px]");
      expect(pencere.className).not.toContain("px-0");
    });
  });

  describe("PaywallKarti mobil yerleşimi", () => {
    it("üst blok flex-col sm:flex-row ve metin kutusu min-w-0 flex-1 içerir", () => {
      render(<PaywallKarti />);
      const baslik = screen.getByRole("heading", { level: 3 });
      const metinKutusu = baslik.parentElement;
      const ustBlok = metinKutusu?.parentElement;

      expect(metinKutusu?.className).toContain("min-w-0");
      expect(metinKutusu?.className).toContain("flex-1");
      expect(ustBlok?.className).toContain("flex-col");
      expect(ustBlok?.className).toContain("sm:flex-row");
    });
  });

  describe("Çocuk karşılama başlığı uzun ad taşması", () => {
    it("h1 break-words ve kapsayıcısı min-w-0 içerir", () => {
      render(<CocukSayfasi />);
      const baslik = screen.getByRole("heading", { level: 1 });
      expect(baslik.className).toContain("break-words");
      expect(baslik.parentElement?.className).toContain("min-w-0");
    });
  });
});
