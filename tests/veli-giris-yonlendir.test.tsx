import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VeliGirisFormu } from "@/components/giris/VeliGirisFormu";

let sonrakiParametre: string | null = null;

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (anahtar: string) => (anahtar === "sonra" ? sonrakiParametre : null),
  }),
}));

describe("VeliGirisFormu — tam sayfa yönlendirme", () => {
  let replaceMock: ReturnType<typeof vi.fn<(url: string | URL) => void>>;

  beforeEach(() => {
    sonrakiParametre = null;
    replaceMock = vi.fn<(url: string | URL) => void>();
    vi.stubGlobal("location", {
      href: window.location.href,
      origin: window.location.origin,
      pathname: "/giris",
      search: "",
      hash: "",
      assign: vi.fn(),
      replace: replaceMock,
      reload: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function formuDoldurVeGonder(kullanici = "admin", sifre = "admin") {
    fireEvent.change(screen.getByLabelText("Kullanıcı adı"), {
      target: { value: kullanici },
    });
    fireEvent.change(screen.getByLabelText("Şifre"), {
      target: { value: sifre },
    });
    fireEvent.click(screen.getByRole("button", { name: "Giriş yap" }));
  }

  it("başarılı girişte window.location.replace /veli ile çağrılır", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<VeliGirisFormu />);
    formuDoldurVeGonder();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledTimes(1);
    });
    expect(replaceMock).toHaveBeenCalledWith("/veli");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/veli-giris",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("başarılı girişte sonra=/ozet parametresiyle /ozet adresine gider", async () => {
    sonrakiParametre = "/ozet";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<VeliGirisFormu />);
    formuDoldurVeGonder();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledTimes(1);
    });
    expect(replaceMock).toHaveBeenCalledWith("/ozet");
  });

  it("negatif: hatalı girişte (401) window.location.replace çağrılmaz", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<VeliGirisFormu />);
    formuDoldurVeGonder("admin", "yanlis");

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("hatalı");
    });
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("negatif: sonra=https://kotu.example açık yönlendirme girişiminde /veli ile çağrılır", async () => {
    sonrakiParametre = "https://kotu.example";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<VeliGirisFormu />);
    formuDoldurVeGonder();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledTimes(1);
    });
    expect(replaceMock).toHaveBeenCalledWith("/veli");
  });
});
