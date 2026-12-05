import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { odevDogrula } from "@/lib/schema";
import {
  devamDurumuOku,
  odevImzasiOlustur,
} from "@/lib/session/devam";
import * as oturumModul from "@/lib/session/oturum";
import type { Odev } from "@/lib/types";
import turkceFixture from "../fixtures/turkce-okuma.json";

function fixtureYukle(): Odev {
  const sonuc = odevDogrula(turkceFixture);
  if (!sonuc.ok) {
    throw new Error("turkce-okuma fixture geçersiz");
  }
  return sonuc.odev;
}

describe("Türkçe / Fen / Sosyal sayfa yenileme devamı (T71)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("1. soru doğru, 2. atlandı, 3.'te kalındı → yenilemede okuma atlanır, 3. soru açılır, aynı oturum sürer", () => {
    const odev = fixtureYukle();
    const { unmount } = render(<TurkceAkisi odev={odev} />);

    const ilkOturum = oturumModul.aktifOturum();
    expect(ilkOturum).not.toBeNull();
    const ilkOturumId = ilkOturum!.id;

    // Okuma ekranından sorulara geç
    fireEvent.click(screen.getByRole("button", { name: /Okudum, sorulara geç/i }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      odev.sorular[0].govde,
    );

    // 1. soruyu doğru çöz
    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "cumartesi" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kontrol et/i }));
    expect(screen.getByText(/Harika! Doğru yaptın/i)).toBeTruthy();

    // 2. soruya geç ve atla (İleri ile 3. soruya geç)
    fireEvent.click(screen.getByRole("button", { name: /Sonraki soru/i }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      odev.sorular[1].govde,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sonraki kart" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      odev.sorular[2].govde,
    );

    unmount();

    // Yeniden bağlanmada yeni oturumBaslat çağrılmamalı
    const baslatSpy = vi.spyOn(oturumModul, "oturumBaslat");
    render(<TurkceAkisi odev={odev} />);

    expect(baslatSpy).not.toHaveBeenCalled();
    expect(oturumModul.aktifOturum()?.id).toBe(ilkOturumId);

    // Okuma ekranı atlandı, doğrudan 3. soru açık
    expect(screen.queryByRole("button", { name: /Okudum, sorulara geç/i })).toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      odev.sorular[2].govde,
    );

    // Çubukta 1 ✓ (bitti), 2 ? (atlandı), 3 şimdi
    expect(screen.getByRole("listitem", { name: "Adım 1, bitti" })).toBeTruthy();
    const atlananTas = screen.getByRole("listitem", {
      name: "Adım 2: atlandı, sonra dönebilirsin",
    });
    expect(atlananTas.textContent).toContain("?");
    expect(screen.getByRole("listitem", { name: "Adım 3, şimdi" })).toBeTruthy();

    // "Metne bak" aynen çalışır
    fireEvent.click(screen.getByRole("button", { name: /Metne bak/i }));
    expect(screen.getByText(odev.metin!.baslik!)).toBeTruthy();

    // 1. soruya dönülünce T70: salt okunur boş kutu + "Bu soruyu çözdün."
    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));
    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      odev.sorular[0].govde,
    );
    const kutu = screen.getByLabelText("Cevabın") as HTMLInputElement;
    expect(kutu.disabled).toBe(true);
    expect(kutu.value).toBe("");
    expect(screen.getByText("Bu soruyu çözdün.")).toBeTruthy();

    // İlk soruda Geri ile metne dönülebilir
    fireEvent.click(screen.getByRole("button", { name: "Önceki kart" }));
    expect(screen.getByRole("button", { name: /Okudum, sorulara geç/i })).toBeTruthy();
  });

  it("farklı ödevde (imza farklı) yeni oturum açılır ve okuma ekranından başlar", () => {
    const odev1 = fixtureYukle();
    const odev2: Odev = {
      ...odev1,
      baslik: "Farklı Okuma Ödevi",
      sorular: odev1.sorular.map((s) => ({ ...s, id: `yeni-${s.id}` })),
    };

    const { unmount } = render(<TurkceAkisi odev={odev1} />);
    const ilkOturumId = oturumModul.aktifOturum()!.id;
    fireEvent.click(screen.getByRole("button", { name: /Okudum, sorulara geç/i }));
    unmount();

    const baslatSpy = vi.spyOn(oturumModul, "oturumBaslat");
    render(<TurkceAkisi odev={odev2} />);

    expect(baslatSpy).toHaveBeenCalledTimes(1);
    expect(oturumModul.aktifOturum()?.id).not.toBe(ilkOturumId);
    expect(screen.getByRole("button", { name: /Okudum, sorulara geç/i })).toBeTruthy();
  });

  it("bitmiş oturumda yeni oturum açılır ve okuma ekranından başlar", () => {
    const odev = fixtureYukle();
    const { unmount } = render(<TurkceAkisi odev={odev} />);
    const ilkOturumId = oturumModul.aktifOturum()!.id;

    fireEvent.click(screen.getByRole("button", { name: /Okudum, sorulara geç/i }));
    oturumModul.oturumuBitir(Date.now());
    unmount();

    const baslatSpy = vi.spyOn(oturumModul, "oturumBaslat");
    render(<TurkceAkisi odev={odev} />);

    expect(baslatSpy).toHaveBeenCalledTimes(1);
    expect(oturumModul.aktifOturum()?.id).not.toBe(ilkOturumId);
    expect(screen.getByRole("button", { name: /Okudum, sorulara geç/i })).toBeTruthy();
  });

  it("aktif kayıtta oturum_bitti olayı varsa devamDurumuOku devam döndürmez", () => {
    const odev = fixtureYukle();
    const imza = odevImzasiOlustur(odev, false);
    window.localStorage.setItem(
      oturumModul.AKTIF_OTURUM_ANAHTARI,
      JSON.stringify({
        id: "bitmis-1",
        ders: "turkce",
        baslangic: 1000,
        odevImzasi: imza,
        soruIndeks: 2,
        olaylar: [
          { tip: "kart_basladi", soru_id: odev.sorular[0].id, zaman: 1001 },
          { tip: "oturum_bitti", zaman: 1002 },
        ],
      }),
    );

    expect(devamDurumuOku(odev, false)).toEqual({
      oturumId: null,
      soruIndeks: 0,
      cozulenler: [],
    });
  });

  it("demo ve gerçek ödev ayrı imzayla ayrışır", () => {
    const odev = fixtureYukle();
    const { unmount } = render(<TurkceAkisi odev={odev} demoModu={true} />);
    const demoOturumId = oturumModul.aktifOturum()!.id;
    fireEvent.click(screen.getByRole("button", { name: /Okudum, sorulara geç/i }));
    unmount();

    expect(devamDurumuOku(odev, true).oturumId).toBe(demoOturumId);
    expect(devamDurumuOku(odev, false).oturumId).toBeNull();

    const baslatSpy = vi.spyOn(oturumModul, "oturumBaslat");
    render(<TurkceAkisi odev={odev} demoModu={false} />);

    expect(baslatSpy).toHaveBeenCalledTimes(1);
    expect(oturumModul.aktifOturum()?.id).not.toBe(demoOturumId);
    expect(screen.getByRole("button", { name: /Okudum, sorulara geç/i })).toBeTruthy();
  });

  it("okuma ekranında hiç kart başlamadan yenilenince aynı oturumla okuma ekranında kalır", () => {
    const odev = fixtureYukle();
    const { unmount } = render(<TurkceAkisi odev={odev} />);
    const ilkOturumId = oturumModul.aktifOturum()!.id;
    unmount();

    const baslatSpy = vi.spyOn(oturumModul, "oturumBaslat");
    render(<TurkceAkisi odev={odev} />);

    expect(baslatSpy).not.toHaveBeenCalled();
    expect(oturumModul.aktifOturum()?.id).toBe(ilkOturumId);
    expect(screen.getByRole("button", { name: /Okudum, sorulara geç/i })).toBeTruthy();
  });
});
