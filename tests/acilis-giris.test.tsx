import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnaSayfa from "@/app/page";
import { VeliGirisFormu } from "@/components/giris/VeliGirisFormu";
import { VeliPaneli } from "@/components/parent/VeliPaneli";

const pushMock = vi.fn();
const replaceMock = vi.fn();
let sonraParametresi: string | null = null;

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
  useSearchParams: () => ({
    get: (anahtar: string) => (anahtar === "sonra" ? sonraParametresi : null),
  }),
}));

const EMOJI_DESENI = /\p{Extended_Pictographic}/u;

describe("Açılış sayfası (/)", () => {
  afterEach(() => {
    cleanup();
  });

  it("Öğrenci (/cocuk) ve Veli (/veli) düğmelerini SVG ikonla ve emojisiz gösterir", () => {
    render(<AnaSayfa />);

    const ogrenciLink = screen.getByRole("link", { name: "Öğrenci" });
    const veliLink = screen.getByRole("link", { name: "Veli" });

    expect(ogrenciLink.getAttribute("href")).toBe("/cocuk");
    expect(veliLink.getAttribute("href")).toBe("/veli");
    expect(ogrenciLink.querySelector("svg")).not.toBeNull();
    expect(veliLink.querySelector("svg")).not.toBeNull();
    expect(EMOJI_DESENI.test(ogrenciLink.textContent ?? "")).toBe(false);
    expect(EMOJI_DESENI.test(veliLink.textContent ?? "")).toBe(false);

    expect(
      screen.getByRole("link", { name: "AdımAdım nedir?" }).getAttribute("href"),
    ).toBe("/tanitim");
    expect(
      screen.getByRole("link", { name: "Fiyatlar" }).getAttribute("href"),
    ).toBe("/fiyatlar");
  });
});

describe("VeliGirisFormu (/giris)", () => {
  const eskiFetch = globalThis.fetch;

  beforeEach(() => {
    replaceMock.mockReset();
    sonraParametresi = null;
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = eskiFetch;
  });

  it("hatalı girişte sakin uyarı gösterir, yönlendirme yapmaz ve alanları temizlemez (negatif)", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ durum: "hata" }), { status: 401 }),
    ) as unknown as typeof fetch;

    render(<VeliGirisFormu />);

    const kullaniciGirdi = screen.getByLabelText("Kullanıcı adı") as HTMLInputElement;
    const sifreGirdi = screen.getByLabelText("Şifre") as HTMLInputElement;

    fireEvent.change(kullaniciGirdi, { target: { value: "admin" } });
    fireEvent.change(sifreGirdi, { target: { value: "yanlis" } });
    fireEvent.click(screen.getByRole("button", { name: "Giriş yap" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Kullanıcı adı veya şifre hatalı.",
      );
    });

    expect(replaceMock).not.toHaveBeenCalled();
    expect(kullaniciGirdi.value).toBe("admin");
    expect(sifreGirdi.value).toBe("yanlis");
  });

  it("dış adres içeren sonra parametresini engeller ve /veli sayfasına gider (negatif)", async () => {
    sonraParametresi = "https://kotu.example";
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ durum: "tamam" }), { status: 200 }),
    ) as unknown as typeof fetch;

    render(<VeliGirisFormu />);

    fireEvent.change(screen.getByLabelText("Kullanıcı adı"), {
      target: { value: "admin" },
    });
    fireEvent.change(screen.getByLabelText("Şifre"), {
      target: { value: "admin" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Giriş yap" }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/veli");
    });
  });

  it("izinli /ozet sonra parametresine yönlendirir", async () => {
    sonraParametresi = "/ozet";
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ durum: "tamam" }), { status: 200 }),
    ) as unknown as typeof fetch;

    render(<VeliGirisFormu />);

    fireEvent.change(screen.getByLabelText("Kullanıcı adı"), {
      target: { value: "admin" },
    });
    fireEvent.change(screen.getByLabelText("Şifre"), {
      target: { value: "admin" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Giriş yap" }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/ozet");
    });
  });
});

describe("VeliPaneli — çıkış düğmesi", () => {
  const eskiFetch = globalThis.fetch;

  beforeEach(() => {
    pushMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = eskiFetch;
  });

  it("Çıkış düğmesi DELETE /api/veli-giris çağırır ve / sayfasına döner", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ durum: "tamam" }), { status: 200 }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<VeliPaneli />);

    const cikisDugmesi = screen.getByRole("button", { name: "Çıkış" });
    expect(cikisDugmesi.querySelector("svg")).not.toBeNull();

    fireEvent.click(cikisDugmesi);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/veli-giris", {
        method: "DELETE",
      });
      expect(pushMock).toHaveBeenCalledWith("/");
    });
  });
});
