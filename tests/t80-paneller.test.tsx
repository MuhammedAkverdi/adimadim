import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import VeliLayout from "@/app/(veli)/layout";
import { AyarlarPaneli } from "@/components/ayarlar/AyarlarPaneli";
import { YardimPaneli } from "@/components/child/YardimPaneli";
import { VeliPaneli } from "@/components/parent/VeliPaneli";
import { odakAyarla } from "@/components/ui/useOdak";
import { VELI_CEREZ_ADI, VELI_CEREZ_DEGERI } from "@/lib/veliGiris";

const {
  redirectMock,
  routerPushMock,
  cookiesMock,
  headersMock,
  useReducedMotionMock,
} = vi.hoisted(() => ({
  redirectMock: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  routerPushMock: vi.fn(),
  cookiesMock: vi.fn(),
  headersMock: vi.fn(),
  useReducedMotionMock: vi.fn(() => false),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock }),
  redirect: redirectMock,
}));

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
  headers: headersMock,
}));

vi.mock("motion/react", () => ({
  useReducedMotion: () => useReducedMotionMock(),
}));

afterEach(() => {
  cleanup();
  odakAyarla(false);
  window.localStorage.clear();
  useReducedMotionMock.mockReturnValue(false);
  redirectMock.mockClear();
  routerPushMock.mockClear();
  cookiesMock.mockReset();
  headersMock.mockReset();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("YardimPaneli — arka plan rAF yedeği ve odak tuzağı", () => {
  it("rAF hiç çağrılmasa da 60 ms sonra translate-x-0 olur", () => {
    vi.useFakeTimers();
    const rafSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation(() => 123);
    const cancelRafSpy = vi
      .spyOn(window, "cancelAnimationFrame")
      .mockImplementation(() => {});

    render(
      <YardimPaneli acik={true} onKapat={() => {}}>
        <button type="button">İlk yardım</button>
      </YardimPaneli>,
    );

    const panel = screen.getByTestId("yardim-bolumu");
    expect(rafSpy).toHaveBeenCalledTimes(1);
    expect(panel.className).toContain("translate-x-full");

    act(() => {
      vi.advanceTimersByTime(60);
    });

    expect(panel.className).toContain("translate-x-0");
    expect(panel.className).not.toContain("translate-x-full");
    expect(cancelRafSpy).toHaveBeenCalledWith(123);
  });

  it("Odak ve azaltılmış hareket modunda beklemeden açık render eder (regresyon)", () => {
    odakAyarla(true);
    const rafSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation(() => 1);

    const { unmount } = render(
      <YardimPaneli acik={true} onKapat={() => {}}>
        <button type="button">İpucu</button>
      </YardimPaneli>,
    );

    const odakPanel = screen.getByTestId("yardim-bolumu");
    expect(odakPanel.className).not.toContain("translate-x-full");
    expect(odakPanel.className).not.toContain("transition-transform");
    expect(rafSpy).not.toHaveBeenCalled();

    unmount();
    odakAyarla(false);
    useReducedMotionMock.mockReturnValue(true);

    render(
      <YardimPaneli acik={true} onKapat={() => {}}>
        <button type="button">İpucu</button>
      </YardimPaneli>,
    );

    const azaltilmisPanel = screen.getByTestId("yardim-bolumu");
    expect(azaltilmisPanel.className).not.toContain("translate-x-full");
    expect(azaltilmisPanel.className).not.toContain("transition-transform");
    expect(rafSpy).not.toHaveBeenCalled();
  });

  it("Tab son öğeden ilke, Shift+Tab ilkten sona döner; Escape kapanınca tetikleyiciye odak döner", () => {
    const tetikleyiciRef = createRef<HTMLButtonElement>();
    const onKapat = vi.fn();

    const { rerender } = render(
      <div>
        <button ref={tetikleyiciRef} type="button">
          Yardım aç
        </button>
        <YardimPaneli
          acik={true}
          onKapat={onKapat}
          tetikleyiciRef={tetikleyiciRef}
        >
          <button type="button">Birinci düğme</button>
          <button type="button">Son düğme</button>
        </YardimPaneli>
      </div>,
    );

    const kapatDugmesi = screen.getByRole("button", { name: "Kapat" });
    const sonDugme = screen.getByRole("button", { name: "Son düğme" });

    sonDugme.focus();
    expect(document.activeElement).toBe(sonDugme);
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(kapatDugmesi);

    kapatDugmesi.focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(sonDugme);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onKapat).toHaveBeenCalledTimes(1);

    rerender(
      <div>
        <button ref={tetikleyiciRef} type="button">
          Yardım aç
        </button>
        <YardimPaneli
          acik={false}
          onKapat={onKapat}
          tetikleyiciRef={tetikleyiciRef}
        >
          <button type="button">Birinci düğme</button>
          <button type="button">Son düğme</button>
        </YardimPaneli>
      </div>,
    );

    expect(document.activeElement).toBe(tetikleyiciRef.current);
  });

  it("panel kapalıyken Tab tuşunu yakalamaz (negatif)", () => {
    render(
      <div>
        <button type="button">Dış düğme</button>
        <YardimPaneli acik={false} onKapat={() => {}}>
          <button type="button">İç düğme</button>
        </YardimPaneli>
      </div>,
    );

    const disDugme = screen.getByRole("button", { name: "Dış düğme" });
    disDugme.focus();

    const tabOlayi = new KeyboardEvent("keydown", {
      key: "Tab",
      cancelable: true,
    });
    window.dispatchEvent(tabOlayi);

    expect(tabOlayi.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(disDugme);
  });
});

describe("AyarlarPaneli — odak tuzağı ve mobil ses satırı", () => {
  it("Tab son öğeden ilke, Shift+Tab ilkten sona döner; ses satırı mobilde wrap olur", () => {
    const onKapat = vi.fn();
    render(<AyarlarPaneli acik={true} onKapat={onKapat} kapsam="cocuk" />);

    const dialog = screen.getByRole("dialog");
    const kapatDugmesi = screen.getByRole("button", { name: "Kapat" });
    const sonLink = screen.getByRole("link", { name: "Sosyal örneği" });

    sonLink.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(kapatDugmesi);

    kapatDugmesi.focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(sonLink);

    const sesGrubu = screen.getByRole("radiogroup", { name: "Adım'ın sesi" });
    const sesSatiri = sesGrubu.parentElement;
    expect(sesSatiri?.className).toContain("flex-wrap");
    expect(sesSatiri?.className).toContain("sm:flex-nowrap");
    expect(dialog.contains(kapatDugmesi)).toBe(true);
  });

  it("panel kapalıyken Tab tuşunu yakalamaz (negatif)", () => {
    render(
      <div>
        <button type="button">Dış düğme</button>
        <AyarlarPaneli acik={false} onKapat={() => {}} kapsam="cocuk" />
      </div>,
    );

    const disDugme = screen.getByRole("button", { name: "Dış düğme" });
    disDugme.focus();

    const tabOlayi = new KeyboardEvent("keydown", {
      key: "Tab",
      cancelable: true,
    });
    window.dispatchEvent(tabOlayi);

    expect(tabOlayi.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(disDugme);
  });
});

describe("VeliPaneli — dosya seçimine göre kelime bölme", () => {
  it("dosya yokken break-words kullanır ve break-all içermez; dosya seçilince break-all olur", () => {
    render(<VeliPaneli />);

    const baslangicMetni = screen.getByText(
      "Ödev sayfasının fotoğrafını çek, seç ya da buraya bırak",
    );
    expect(baslangicMetni.className).toContain("break-words");
    expect(baslangicMetni.className).not.toContain("break-all");

    const dosyaInput = document.querySelector<HTMLInputElement>(
      "input[type='file']",
    );
    expect(dosyaInput).not.toBeNull();

    const dosya = new File(["icerik"], "uzun_odev_fotografi_2026.jpg", {
      type: "image/jpeg",
    });
    fireEvent.change(dosyaInput!, { target: { files: [dosya] } });

    const dosyaAdiSpan = screen.getByText("uzun_odev_fotografi_2026.jpg");
    expect(dosyaAdiSpan.className).toContain("break-all");
    expect(dosyaAdiSpan.parentElement?.textContent).toBe(
      "Seçilen fotoğraf: uzun_odev_fotografi_2026.jpg",
    );
    expect(dosyaAdiSpan.parentElement?.className).toContain("break-words");
    expect(dosyaAdiSpan.parentElement?.className).not.toContain("break-all");
  });
});

describe("VeliLayout — yönlendirme yolu doğrulama", () => {
  it("çerez geçersizken /ozet isteğini sonra=%2Fozet ile yönlendirir", async () => {
    cookiesMock.mockResolvedValue({
      get: () => undefined,
    });
    headersMock.mockResolvedValue(new Headers({ "x-pathname": "/ozet" }));

    await expect(
      VeliLayout({ children: <div>Özet</div> }),
    ).rejects.toThrow("NEXT_REDIRECT:/giris?sonra=%2Fozet");
    expect(redirectMock).toHaveBeenCalledWith("/giris?sonra=%2Fozet");
  });

  it("geçersiz veya izinsiz yollarda sonra=%2Fveli olarak döner (negatif)", async () => {
    cookiesMock.mockResolvedValue({
      get: () => undefined,
    });

    for (const gecersizYol of [
      "/admin",
      "//evil.com/ozet",
      "https://evil.com/ozet",
      "/ozet/alt",
    ]) {
      redirectMock.mockClear();
      headersMock.mockResolvedValue(
        new Headers({ "x-pathname": gecersizYol }),
      );

      await expect(
        VeliLayout({ children: <div>Veli</div> }),
      ).rejects.toThrow("NEXT_REDIRECT:/giris?sonra=%2Fveli");
      expect(redirectMock).toHaveBeenCalledWith("/giris?sonra=%2Fveli");
    }
  });

  it("geçerli çerezde yönlendirme yapmadan içeriği döndürür", async () => {
    cookiesMock.mockResolvedValue({
      get: (ad: string) =>
        ad === VELI_CEREZ_ADI ? { value: VELI_CEREZ_DEGERI } : undefined,
    });

    const sonuc = await VeliLayout({ children: <div>İçerik</div> });
    expect(sonuc).toBeTruthy();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
