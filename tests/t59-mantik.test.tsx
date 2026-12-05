import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextRequest } from "next/server";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import OzetSayfasi from "@/app/(veli)/ozet/page";
import { devamDurumuOku } from "@/app/cocuk/matematik/MatematikIstemci";
import {
  GUNLUK_YUKLEME_STORAGE_KEY,
  yerelTarihAnahtari,
} from "@/components/parent/gunlukSinir";
import { VeliPaneli } from "@/components/parent/VeliPaneli";
import { defterKontrol, type DefterSoru } from "@/lib/ai/defter";
import type { ModelCagirici } from "@/lib/ai/gemini";
import { akisBaslat } from "@/lib/check/akis";
import { planYaz, UCRETSIZ_GUNLUK_LIMIT } from "@/lib/plan";
import { odevDogrula } from "@/lib/schema";
import { olayEkle, oturumBaslat } from "@/lib/session/oturum";
import { VELI_CEREZ_ADI } from "@/lib/veliGiris";
import { proxy } from "@/proxy";
import matematikFixture from "../fixtures/matematik-bolme.json";

const routerPushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: routerPushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    prefetch,
    children,
    ...rest
  }: {
    href: string;
    prefetch?: boolean;
    children: ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} data-prefetch={String(prefetch)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/parent/fotoKucult", () => ({
  ODEV_FOTO_STORAGE_KEY: "adimadim.odev.foto",
  fotoKucult: async (dosya: File) => dosya,
  blobDataUrlYap: async () => null,
  odevFotoYaz: () => {},
  odevFotoSil: () => {},
}));

function ornekOdev() {
  const sonuc = odevDogrula(matematikFixture);
  if (!sonuc.ok) throw new Error("Fixture geçersiz");
  return sonuc.odev;
}

function cerezliIstek(
  yol: string,
  basliklar: Record<string, string> = {},
): NextRequest {
  return new NextRequest(`http://localhost:3000${yol}`, {
    headers: {
      cookie: `${VELI_CEREZ_ADI}=gecerli-demo-cerez`,
      ...basliklar,
    },
  });
}

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState({}, "", "/veli");
  routerPushMock.mockReset();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("T59-1: proxy önceden getirme (prefetch) isteklerinde veli çerezini silmez", () => {
  it("/ isteğinde Next-Router-Prefetch: 1 varsa çerez silinmez", () => {
    const yanit = proxy(cerezliIstek("/", { "Next-Router-Prefetch": "1" }));
    expect(yanit.cookies.get(VELI_CEREZ_ADI)).toBeUndefined();
  });

  it("/cocuk isteğinde Next-Router-Prefetch: 1 ve Sec-Purpose: prefetch varsa çerez silinmez", () => {
    const yanit1 = proxy(
      cerezliIstek("/cocuk", { "Next-Router-Prefetch": "1" }),
    );
    expect(yanit1.cookies.get(VELI_CEREZ_ADI)).toBeUndefined();

    const yanit2 = proxy(
      cerezliIstek("/cocuk/matematik", { "Sec-Purpose": "prefetch" }),
    );
    expect(yanit2.cookies.get(VELI_CEREZ_ADI)).toBeUndefined();

    const yanit3 = proxy(
      cerezliIstek("/", { "next-router-segment-prefetch": "/_tree" }),
    );
    expect(yanit3.cookies.get(VELI_CEREZ_ADI)).toBeUndefined();
  });

  it("başlıksız gerçek gezinme isteğinde / ve /cocuk çerezi siler", () => {
    const anaYanit = proxy(cerezliIstek("/"));
    expect(anaYanit.cookies.get(VELI_CEREZ_ADI)?.maxAge).toBe(0);

    const cocukYanit = proxy(cerezliIstek("/cocuk"));
    expect(cocukYanit.cookies.get(VELI_CEREZ_ADI)?.maxAge).toBe(0);
  });
});

describe("T59-1b: VeliPaneli ve /ozet bağlantılarında prefetch={false}", () => {
  it("VeliPaneli içindeki / ve /cocuk bağlantıları prefetch={false} taşır", () => {
    render(<VeliPaneli />);
    const baglantilar = screen.getAllByRole("link");
    const anaSayfa = screen.getByRole("link", { name: "AdımAdım ana sayfa" });
    expect(anaSayfa.getAttribute("href")).toBe("/");
    expect(anaSayfa.getAttribute("data-prefetch")).toBe("false");

    for (const baglanti of baglantilar) {
      const href = baglanti.getAttribute("href") ?? "";
      if (href === "/" || href.startsWith("/cocuk")) {
        expect(baglanti.getAttribute("data-prefetch")).toBe("false");
      }
    }
  });

  it("/ozet içindeki bağlantılar prefetch={false} taşır", () => {
    render(<OzetSayfasi />);
    const baglantilar = screen.getAllByRole("link");
    expect(baglantilar.length).toBeGreaterThan(0);
    for (const baglanti of baglantilar) {
      expect(baglanti.getAttribute("data-prefetch")).toBe("false");
    }
  });
});

describe("T59-2: akisBaslat ve devamDurumuOku yalnız gerçek çözülen kartları işaretler", () => {
  it("akisBaslat(sorular, 3, [0]) yalnız indeks 0'ı çözülmüş sayar", () => {
    const odev = ornekOdev();
    const durum = akisBaslat(odev.sorular, 3, [0]);
    expect(durum.soruIndeks).toBe(3);
    expect(durum.cozulenSoruIndeksleri).toEqual([0]);
    expect(durum.tamamlananSoruSayisi).toBe(1);
  });

  it("akisBaslat(sorular, 3) cozulenler verilmezse 0..2 çözülmüş sayılmaz", () => {
    const odev = ornekOdev();
    const durum = akisBaslat(odev.sorular, 3);
    expect(durum.soruIndeks).toBe(3);
    expect(durum.cozulenSoruIndeksleri).toEqual([]);
    expect(durum.tamamlananSoruSayisi).toBe(0);
  });

  it("devamDurumuOku yalnızca doğru cevap veya kendin_isaretledi olaylarını çözülenlere ekler", () => {
    const odev = ornekOdev();
    oturumBaslat("matematik", 1000);
    olayEkle({
      tip: "cevap_verildi",
      soru_id: odev.sorular[0].id,
      dogru: true,
      zaman: 1001,
    });
    olayEkle({
      tip: "cevap_verildi",
      soru_id: odev.sorular[1].id,
      dogru: false,
      zaman: 1002,
    });
    olayEkle({
      tip: "kendin_isaretledi",
      soru_id: odev.sorular[3].id,
      zaman: 1003,
    });

    const devam = devamDurumuOku(odev, true);
    expect(devam.cozulenler).toEqual([0, 3]);
  });
});

describe("T59-3: Defterimi oku çoktan seçmeli doğru şık metni sızıntısını yakalar", () => {
  const ORNEK_GORSEL = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  const COKTAN_SECMELI_SORU: DefterSoru = {
    govde: "24 ÷ 4 işleminin sonucu hangi seçenektir?",
    dogru_cevap: "B",
    secenekler: ["5", "6", "7", "8"],
  };

  it("model yanıtı doğru şık metnini ('6') içerirse sızıntı yakalanır ve gecersiz_cikti döner", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify({
        durum: "hata_bulundu",
        adim_aciklamasi: "Sonucu 6 bulmak için tekrar böl.",
        sokratik_soru: "Dörtle hangi sayıyı çarparsak yirmi dört eder?",
        tesvik: "Harika gidiyorsun!",
      }),
    );

    const sonuc = await defterKontrol(
      {
        gorsel: ORNEK_GORSEL,
        mimeTipi: "image/jpeg",
        soru: COKTAN_SECMELI_SORU,
      },
      { modelCagir },
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(sonuc.tamam).toBe(false);
    if (!sonuc.tamam) {
      expect(sonuc.kod).toBe("gecersiz_cikti");
    }
  });

  it("model yanıtı yanlış şık metnini ('5') içerirse sızıntı yakalanmaz (negatif)", async () => {
    const modelCagir = vi.fn<ModelCagirici>(async () =>
      JSON.stringify({
        durum: "hata_bulundu",
        adim_aciklamasi: "Defterine 5 yazmışsın, çarpma ile kontrol edelim.",
        sokratik_soru: "Dört kere beş kaç eder?",
        tesvik: "Çok yaklaştın, tekrar dene!",
      }),
    );

    const sonuc = await defterKontrol(
      {
        gorsel: ORNEK_GORSEL,
        mimeTipi: "image/jpeg",
        soru: COKTAN_SECMELI_SORU,
      },
      { modelCagir },
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(sonuc.tamam).toBe(true);
  });
});

describe("T59-4: VeliPaneli plan bandı mevcut plana göre metin gösterir", () => {
  it("plan_sec=ucretsiz seçildiğinde 'Ücretsiz' yazar ve 'Aile planı etkin' yazmaz", async () => {
    planYaz("aile_aylik");
    window.history.replaceState({}, "", "/veli?plan_sec=ucretsiz");
    render(<VeliPaneli />);

    await waitFor(() => {
      expect(screen.getByText(/Ücretsiz plan etkin/i)).toBeTruthy();
    });
    expect(screen.queryByText(/Aile planı etkin/i)).toBeNull();
  });

  it("plan_sec=aile_yillik seçildiğinde 'Aile Yıllık planı etkin (demo)' yazar", async () => {
    window.history.replaceState({}, "", "/veli?plan_sec=aile_yillik");
    render(<VeliPaneli />);

    await waitFor(() => {
      expect(screen.getByText("Aile Yıllık planı etkin (demo)")).toBeTruthy();
    });
  });
});

describe("T59-5: Ödev hazır kartı görünürken günlük limit alert'i gösterilmez", () => {
  it("son hakla başarılı yükleme sonrası 'Ödev hazır' görünürken limit alert'i yoktur", async () => {
    planYaz("ucretsiz");
    window.localStorage.setItem(
      GUNLUK_YUKLEME_STORAGE_KEY,
      JSON.stringify({
        tarih: yerelTarihAnahtari(),
        sayi: UCRETSIZ_GUNLUK_LIMIT - 1,
      }),
    );

    const odev = ornekOdev();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ durum: "tamam", odev }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(<VeliPaneli />);

    const dosyaInput = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const dosya = new File(["test"], "odev.jpg", { type: "image/jpeg" });
    fireEvent.change(dosyaInput, { target: { files: [dosya] } });

    const hazirlaBtn = screen.getByRole("button", { name: /Ödevi hazırla/i });
    fireEvent.click(hazirlaBtn);

    await waitFor(() => {
      expect(screen.getByText(/Ödev hazır:/i)).toBeTruthy();
    });

    expect(
      screen.queryByRole("alert", { name: "Günlük ödev hakkı doldu" }),
    ).toBeNull();
  });

  it("sayfa yeni açıldığında günlük limit doluysa limit alert'i görünür (regresyon)", () => {
    planYaz("ucretsiz");
    window.localStorage.setItem(
      GUNLUK_YUKLEME_STORAGE_KEY,
      JSON.stringify({
        tarih: yerelTarihAnahtari(),
        sayi: UCRETSIZ_GUNLUK_LIMIT,
      }),
    );

    render(<VeliPaneli />);

    expect(
      screen.getByRole("alert", { name: "Günlük ödev hakkı doldu" }),
    ).toBeTruthy();
  });
});
