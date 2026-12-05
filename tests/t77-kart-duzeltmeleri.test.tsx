// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { TasmaSolmasi } from "@/components/child/TasmaSolmasi";
import { SoruKarti } from "@/components/reading/SoruKarti";
import { devamDurumuOku, odevImzasiOlustur, oturumMetaYaz } from "@/lib/session/devam";
import { aktifOturum, olayEkle, oturumBaslat } from "@/lib/session/oturum";
import { oturumSayilari, ozetCikar } from "@/lib/session/ozet";
import type { Odev, OturumOlayi, Soru } from "@/lib/types";

function kendinSoruOlustur(id = "q-kendin-1", no = 1): Soru {
  return {
    id,
    no,
    tur: "acik_uclu",
    govde: "Defterine kısa bir açıklama yaz.",
    cevap_turu: "metin",
    kontrol: "kendin_isaretle",
    mikro_adimlar: [
      {
        yonerge: "Önce soruyu dikkatlice oku.",
        sokratik_ipuclari: ["İlk ipucu metni.", "İkinci ipucu metni."],
      },
    ],
  };
}

function otomatikSoruOlustur(id = "q-mat-1", no = 1): Soru {
  return {
    id,
    no,
    tur: "islem",
    govde: "12 elmayı 3 çocuğa eşit paylaştırırsak her çocuğa kaç elma düşer?",
    cevap_turu: "sayi",
    kontrol: "otomatik",
    dogru_cevap: "4",
    mikro_adimlar: [
      {
        yonerge: "Toplam elma sayısını bul.",
        sokratik_ipuclari: [
          "12 elmayı 3 gruba ayırmayı dene.",
          "3 ile hangi sayıyı çarparsan 12 olur?",
        ],
      },
    ],
  };
}

function odevOlustur(sorular: Soru[], ders: Odev["ders"] = "matematik"): Odev {
  return {
    surum: 1,
    ders,
    baslik: "T77 Test Ödevi",
    sorular,
  };
}

function boyutlariAyarla(
  el: HTMLElement,
  {
    clientHeight,
    scrollHeight,
    scrollTop = 0,
  }: { clientHeight: number; scrollHeight: number; scrollTop?: number },
) {
  Object.defineProperty(el, "clientHeight", {
    configurable: true,
    value: clientHeight,
  });
  Object.defineProperty(el, "scrollHeight", {
    configurable: true,
    value: scrollHeight,
  });
  Object.defineProperty(el, "scrollTop", {
    configurable: true,
    writable: true,
    value: scrollTop,
  });
}

describe("T77 kart düzeltmeleri", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe("0. TasmaSolmasi eşiği ve alt dolgu", () => {
    it("5 px taşmada solma göstermez (negatif) ve kutuda pb-2 taşır", async () => {
      const rafSpy = vi
        .spyOn(window, "requestAnimationFrame")
        .mockImplementation((cb) => {
          cb(0);
          return 1;
        });

      render(
        <TasmaSolmasi uzunSoru={false} sifirlamaAnahtari="s1">
          <p>Kısa soru metni</p>
        </TasmaSolmasi>,
      );

      const kutu = screen.getByTestId("soru-metni-alani");
      expect(kutu.className).toContain("pb-2");

      boyutlariAyarla(kutu, { clientHeight: 100, scrollHeight: 105 });
      await act(async () => {
        fireEvent.scroll(kutu);
      });

      expect(screen.queryByTestId("soru-tasma-solmasi")).toBeNull();
      rafSpy.mockRestore();
    });

    it("40 px taşmada alt solma gösterir", async () => {
      const rafSpy = vi
        .spyOn(window, "requestAnimationFrame")
        .mockImplementation((cb) => {
          cb(0);
          return 1;
        });

      render(
        <TasmaSolmasi uzunSoru={true} sifirlamaAnahtari="s2">
          <p>Uzun soru metni</p>
        </TasmaSolmasi>,
      );

      const kutu = screen.getByTestId("soru-metni-alani");
      boyutlariAyarla(kutu, { clientHeight: 100, scrollHeight: 140 });
      await act(async () => {
        fireEvent.scroll(kutu);
      });

      expect(screen.getByTestId("soru-tasma-solmasi")).toBeTruthy();
      rafSpy.mockRestore();
    });
  });

  describe("1. soru-karti overflow-y-auto ve düğme boyutları", () => {
    it("MatematikAkisi soru-karti overflow-y-auto taşır, overflow-hidden taşımaz ve düğme boyut sınıfları korunur", () => {
      const odev = odevOlustur([otomatikSoruOlustur()]);
      render(<MatematikAkisi odev={odev} demoModu={true} />);

      const kart = screen.getByTestId("soru-karti");
      const siniflar = kart.className.split(/\s+/);
      expect(siniflar).toContain("overflow-y-auto");
      expect(siniflar).not.toContain("overflow-hidden");

      const yardimBtn = screen.getByRole("button", { name: /Yardım iste/i });
      expect(yardimBtn.className).toContain("min-h-[46px]");
      expect(yardimBtn.className).toContain("sm:min-h-[54px]");
    });

    it("SoruKarti soru-karti overflow-y-auto taşır, overflow-hidden taşımaz ve düğme boyut sınıfları korunur", () => {
      const soru = otomatikSoruOlustur("tr-1", 1);
      render(
        <SoruKarti
          soru={soru}
          ders="turkce"
          demoModu={true}
          sonSoruMu={true}
          onSonraki={() => {}}
        />,
      );

      const kart = screen.getByTestId("soru-karti");
      const siniflar = kart.className.split(/\s+/);
      expect(siniflar).toContain("overflow-y-auto");
      expect(siniflar).not.toContain("overflow-hidden");

      const yardimBtn = screen.getByRole("button", { name: /Yardım iste/i });
      expect(yardimBtn.className).toContain("min-h-[48px]");
    });
  });

  describe("2. Güvenli dikey ortalama (justify-center-safe)", () => {
    it("/cocuk sayfasında main justify-center-safe taşır, çıplak justify-center taşımaz", () => {
      render(<CocukKarsilamaSayfasi />);
      const main = screen.getByRole("main");
      const siniflar = main.className.split(/\s+/);
      expect(siniflar).toContain("justify-center-safe");
      expect(siniflar).not.toContain("justify-center");
    });

    it("MatematikAkisi bitiş ekranında main justify-center-safe taşır, çıplak justify-center taşımaz", () => {
      const odev = odevOlustur([otomatikSoruOlustur()]);
      render(<MatematikAkisi odev={odev} demoModu={true} />);

      fireEvent.change(screen.getByLabelText("Cevabın"), {
        target: { value: "4" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
      fireEvent.click(screen.getByRole("button", { name: "Bitir" }));

      expect(screen.getByText("Harika iş çıkardın!")).toBeTruthy();
      const main = screen.getByRole("main");
      const siniflar = main.className.split(/\s+/);
      expect(siniflar).toContain("justify-center-safe");
      expect(siniflar).not.toContain("justify-center");
    });
  });

  describe("3. Kilitli kart çözülmüş sayılmaz", () => {
    it("MatematikAkisi: kilitli kartta 'Velimle kontrol ettik' kendin_isaretledi yazmaz; devam ve özet çözülmemiş sayar (negatif)", async () => {
      vi.spyOn(globalThis, "fetch").mockImplementation(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              tamam: true,
              yanit: {
                durum: "hata_bulundu",
                adim_aciklamasi: "Bir daha kontrol et.",
                sokratik_soru: "Adımı tekrar inceleyelim mi?",
                tesvik: "Denemeye devam.",
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        ),
      );

      const odev = odevOlustur([
        kendinSoruOlustur("q-kilit-1", 1),
        otomatikSoruOlustur("q-sonraki-2", 2),
      ]);
      oturumBaslat("matematik", 1_700_000_000_000);
      oturumMetaYaz(odevImzasiOlustur(odev, false), 0);

      const olaylar: OturumOlayi[] = [];
      render(
        <MatematikAkisi
          odev={odev}
          demoModu={false}
          onOlay={(olay) => {
            olaylar.push(olay);
            olayEkle(olay);
          }}
        />,
      );

      for (let i = 0; i < 3; i += 1) {
        fireEvent.change(screen.getByLabelText("Cevabın"), {
          target: { value: `yanlis-${i}` },
        });
        fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
        await waitFor(() => {
          expect(
            olaylar.filter((o) => o.tip === "cevap_verildi" && !o.dogru).length,
          ).toBe(i + 1);
        });
      }

      const veliBtn = await screen.findByRole("button", {
        name: "Velimle kontrol ettik",
      });
      fireEvent.click(veliBtn);

      expect(olaylar.some((o) => o.tip === "kendin_isaretledi")).toBe(false);

      const devam = devamDurumuOku(odev, false);
      expect(devam.cozulenler).not.toContain(0);

      const oturum = aktifOturum();
      expect(oturum).not.toBeNull();
      const sayilar = oturumSayilari(oturum!, odev);
      expect(sayilar.dogru).toBe(0);
      expect(sayilar.kendiBasina).toBe(0);
      expect(ozetCikar(oturum!, odev)[0]).not.toContain("kendi başına çözdü");
    });

    it("SoruKarti: kilitli kartta 'Velimle kontrol ettik' kendin_isaretledi yazmaz; kilitsiz hata yedek düğmesinde yazar (regresyon)", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              tamam: true,
              yanit: {
                durum: "hata_bulundu",
                adim_aciklamasi: "Bir daha bak.",
                sokratik_soru: "Tekrar dener misin?",
                tesvik: "Devam.",
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        ),
      );

      const soru = kendinSoruOlustur("tr-kilit-1", 1);
      const odev = odevOlustur([soru, otomatikSoruOlustur("tr-2", 2)], "turkce");
      oturumBaslat("turkce", 1_700_000_000_000);
      oturumMetaYaz(odevImzasiOlustur(odev, false), 0);

      const onSonrakiKilitli = vi.fn();
      const { unmount } = render(
        <SoruKarti
          soru={soru}
          ders="turkce"
          demoModu={false}
          sonSoruMu={false}
          onSonraki={onSonrakiKilitli}
        />,
      );

      for (let i = 0; i < 3; i += 1) {
        fireEvent.change(screen.getByLabelText("Cevabın"), {
          target: { value: `deneme-${i}` },
        });
        fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
        await waitFor(() => {
          const aktif = aktifOturum();
          expect(
            aktif?.olaylar.filter((o) => o.tip === "cevap_verildi" && !o.dogru)
              .length,
          ).toBe(i + 1);
        });
      }

      const veliBtn = await screen.findByRole("button", {
        name: "Velimle kontrol ettik",
      });
      fireEvent.click(veliBtn);

      expect(onSonrakiKilitli).toHaveBeenCalledWith({ cozuldu: false });
      const kilitliOturum = aktifOturum();
      expect(
        kilitliOturum?.olaylar.some((o) => o.tip === "kendin_isaretledi"),
      ).toBe(false);
      expect(devamDurumuOku(odev, false).cozulenler).not.toContain(0);
      expect(oturumSayilari(kilitliOturum!, odev).dogru).toBe(0);

      unmount();

      // Regresyon: kilitsiz durumda (defter kontrol servisi hata verdiğinde) kendin_isaretledi yazılır.
      fetchSpy.mockImplementation((input) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url.includes("/api/defter")) {
          return Promise.resolve(
            new Response(JSON.stringify({ hata: "Sunucu hatası" }), {
              status: 500,
              headers: { "Content-Type": "application/json" },
            }),
          );
        }
        return Promise.resolve(new Response(null, { status: 404 }));
      });

      oturumBaslat("turkce", 1_700_000_010_000);
      oturumMetaYaz(odevImzasiOlustur(odev, false), 0);

      const onSonrakiKilitsiz = vi.fn();
      render(
        <SoruKarti
          soru={soru}
          ders="turkce"
          demoModu={false}
          sonSoruMu={false}
          onSonraki={onSonrakiKilitsiz}
        />,
      );

      fireEvent.change(screen.getByLabelText("Cevabın"), {
        target: { value: "cevabım" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

      const yedekVeliBtn = await screen.findByRole("button", {
        name: "Velimle kontrol ettik",
      });
      fireEvent.click(yedekVeliBtn);

      expect(onSonrakiKilitsiz).toHaveBeenCalledWith({ cozuldu: true });
      const kilitsizOturum = aktifOturum();
      expect(
        kilitsizOturum?.olaylar.some((o) => o.tip === "kendin_isaretledi"),
      ).toBe(true);
      expect(devamDurumuOku(odev, false).cozulenler).toContain(0);
    });
  });

  describe("4. İpuçlarına tekrar erişim", () => {
    it("ipucu hiç açılmamışsa Yardım panelinde açılmış ipucu bölümü görünmez (negatif)", () => {
      const odev = odevOlustur([otomatikSoruOlustur()]);
      render(<MatematikAkisi odev={odev} demoModu={true} />);

      fireEvent.click(screen.getByRole("button", { name: /Yardım iste/i }));
      const panel = screen.getByRole("dialog");
      expect(within(panel).getByRole("button", { name: "İpucu al" })).toBeTruthy();
      expect(within(panel).queryByTestId("acilan-ipucu-alani")).toBeNull();
    });

    it("tüm ipuçları açılıp karta dönülünce Yardım panelinde son ipucu görünür ve 'İpucu al' gizlenir", () => {
      const soru = otomatikSoruOlustur();
      const odev = odevOlustur([soru]);
      render(<MatematikAkisi odev={odev} demoModu={true} />);

      // 1. ipucunu aç
      fireEvent.click(screen.getByRole("button", { name: /Yardım iste/i }));
      fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
      expect(
        screen.getByText("12 elmayı 3 gruba ayırmayı dene."),
      ).toBeTruthy();

      // 2. (son) ipucunu aç
      fireEvent.click(screen.getByRole("button", { name: "Bir ipucu daha" }));
      expect(
        screen.getByText("3 ile hangi sayıyı çarparsan 12 olur?"),
      ).toBeTruthy();

      // Karta dön
      fireEvent.click(
        screen.getByRole("button", { name: "Anladım, deniyorum" }),
      );

      // Yardım panelini tekrar aç
      fireEvent.click(screen.getByRole("button", { name: /Yardım iste/i }));
      const panel = screen.getByRole("dialog");

      expect(within(panel).queryByRole("button", { name: "İpucu al" })).toBeNull();
      const acilanAlan = within(panel).getByTestId("acilan-ipucu-alani");
      expect(
        within(acilanAlan).getByText("3 ile hangi sayıyı çarparsan 12 olur?"),
      ).toBeTruthy();
      expect(within(acilanAlan).getByText("İpucu 2 / 2")).toBeTruthy();
    });
  });
});
