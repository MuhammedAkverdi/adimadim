import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import OzetSayfasi from "@/app/(veli)/ozet/page";
import { ICGORU_ONBELLEK_ANAHTARI } from "@/app/(veli)/ozet/AdiminNotu";
import { olayEkle, oturumBaslat, oturumuBitir } from "@/lib/session/oturum";

function tamamlanmisOturumEkle(zaman = Date.now()) {
  oturumBaslat("matematik", zaman);
  olayEkle({ tip: "cevap_verildi", soru_id: "s1", dogru: true, zaman: zaman + 1000 });
  oturumuBitir(zaman + 2000);
}

const ORNEK_ICGORU = {
  guclu_yan: "Soruları kendi başına sakin bir tempoda tamamladı.",
  zorlanilan: "İki adımlı sorularda bazen ipucu desteği aldı.",
  yarin_oneri: "Yarın masada beş dakika düğmelerle eşleştirme oyunu oynayabilirsiniz.",
};

describe("/ozet — Adım'ın notu", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("oturum yokken İçgörü al düğmesi gösterilmez", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<OzetSayfasi />);
    expect(screen.queryByRole("button", { name: "İçgörü al" })).toBeNull();
    expect(screen.queryByText("Adım'ın notu")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("oturum varken otomatik çağırmaz; düğmeye tıklayınca 3 satır gösterir ve önbelleğe yazar", async () => {
    tamamlanmisOturumEkle();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ durum: "tamam", icgoru: ORNEK_ICGORU }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OzetSayfasi />);
    expect(fetchMock).not.toHaveBeenCalled();

    const dugme = screen.getByRole("button", { name: "İçgörü al" });
    fireEvent.click(dugme);

    const liste = await screen.findByRole("list", { name: "Adım'ın notu" });
    expect(within(liste).getAllByRole("listitem")).toHaveLength(3);
    expect(liste.textContent).toContain(ORNEK_ICGORU.guclu_yan);
    expect(liste.textContent).toContain(ORNEK_ICGORU.zorlanilan);
    expect(liste.textContent).toContain(ORNEK_ICGORU.yarin_oneri);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const onbellek = JSON.parse(
      window.localStorage.getItem(ICGORU_ONBELLEK_ANAHTARI) ?? "null",
    );
    expect(onbellek).toEqual({
      oturumSayisi: 1,
      icgoru: ORNEK_ICGORU,
    });
  });

  it("hata yanıtında sakin hata metni ve mevcut özet birlikte görünür", async () => {
    tamamlanmisOturumEkle();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => ({
        durum: "hata",
        kod: "ag",
        mesaj: "Bağlantıda kısa bir sorun oldu.",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OzetSayfasi />);
    fireEvent.click(screen.getByRole("button", { name: "İçgörü al" }));

    await waitFor(() => {
      expect(screen.getByText("Şu an not hazırlanamadı.")).toBeTruthy();
    });
    expect(screen.getByRole("list", { name: "Son çalışma özeti" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Son çalışmalar" })).toBeTruthy();
  });

  it("önbellek mevcut oturum sayısıyla eşleşiyorsa fetch çağırmadan notu gösterir", () => {
    tamamlanmisOturumEkle();
    window.localStorage.setItem(
      ICGORU_ONBELLEK_ANAHTARI,
      JSON.stringify({
        oturumSayisi: 1,
        icgoru: ORNEK_ICGORU,
      }),
    );

    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<OzetSayfasi />);
    const liste = screen.getByRole("list", { name: "Adım'ın notu" });
    expect(within(liste).getAllByRole("listitem")).toHaveLength(3);
    expect(liste.textContent).toContain(ORNEK_ICGORU.yarin_oneri);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
