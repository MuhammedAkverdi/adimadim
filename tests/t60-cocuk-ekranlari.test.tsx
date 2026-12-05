import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADIMA_ANLAT_HATA_MESAJI } from "@/components/child/AdimaAnlat";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import { veliYonlendirmeTemizle } from "@/components/child/canliAi";
import { SoruKarti } from "@/components/reading/SoruKarti";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { odakAyarla } from "@/components/ui/useOdak";
import type { Odev } from "@/lib/types";

const MAT_ODEV: Odev = {
  surum: 1,
  ders: "matematik",
  baslik: "Bölme Alıştırması",
  sorular: [
    {
      id: "m1",
      no: 1,
      tur: "islem",
      govde: "24 elmayı 4 sepete eşit paylaştırırsak her sepette kaç elma olur?",
      cevap_turu: "sayi",
      kontrol: "otomatik",
      dogru_cevap: "6",
      mikro_adimlar: [
        {
          yonerge: "24 sayısını 4 eşit gruba ayır.",
          sokratik_ipuclari: [
            "4 ile hangi sayıyı çarparsan 24 olur?",
            "Dörder dörder 24'e kadar saymayı dene.",
          ],
        },
      ],
    },
    {
      id: "m2",
      no: 2,
      tur: "islem",
      govde: "15 kalemi 3 kutuya eşit paylaştırırsak her kutuda kaç kalem olur?",
      cevap_turu: "sayi",
      kontrol: "otomatik",
      dogru_cevap: "5",
      mikro_adimlar: [
        {
          yonerge: "15'i 3'e böl.",
          sokratik_ipuclari: ["3 ile hangi sayıyı çarparsan 15 eder?"],
        },
      ],
    },
  ],
};

const TURKCE_ODEV: Odev = {
  surum: 1,
  ders: "turkce",
  baslik: "Okuma Soruları",
  sorular: [
    {
      id: "t1",
      no: 1,
      tur: "coktan_secmeli",
      govde: "Hikâyedeki kahraman nereye gitti?",
      cevap_turu: "secenek",
      kontrol: "otomatik",
      dogru_cevap: "B",
      secenekler: [
        { harf: "A", metin: "Okula" },
        { harf: "B", metin: "Ormana" },
        { harf: "C", metin: "Denize" },
      ],
      mikro_adimlar: [
        {
          yonerge: "Metindeki yer adını bul.",
          sokratik_ipuclari: ["İlk cümleye tekrar bak."],
        },
      ],
    },
    {
      id: "t2",
      no: 2,
      tur: "coktan_secmeli",
      govde: "Kahramanın yanında kim vardı?",
      cevap_turu: "secenek",
      kontrol: "otomatik",
      dogru_cevap: "A",
      secenekler: [
        { harf: "A", metin: "Kardeşi" },
        { harf: "B", metin: "Komşusu" },
      ],
      mikro_adimlar: [
        {
          yonerge: "İkinci cümleyi oku.",
          sokratik_ipuclari: ["Kiminle yürüdüğüne bak."],
        },
      ],
    },
  ],
};

describe("T60 çocuk ekranları bulguları", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    odakAyarla(false);
    veliYonlendirmeTemizle();
  });

  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
    odakAyarla(false);
    veliYonlendirmeTemizle();
    vi.restoreAllMocks();
  });

  it("yanlış cevap sonrası yardım dialogu açılmaz, canlı ipucu kart içinde görünür ve Yardım iste paneli açar", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        tamam: true,
        yanit: "Çok yaklaştın! Dörder sayıp bir kez daha kontrol et.",
      }),
    }) as unknown as typeof fetch;

    render(<MatematikAkisi odev={MAT_ODEV} demoModu />);

    const kutu = screen.getByLabelText("Cevabın");
    fireEvent.change(kutu, { target: { value: "7" } });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    const kart = screen.getByTestId("soru-karti");
    await waitFor(() => {
      expect(
        within(kart).getByText(
          "Çok yaklaştın! Dörder sayıp bir kez daha kontrol et.",
        ),
      ).toBeTruthy();
    });

    // Negatif: yanlış cevap sonrası yardım paneli (dialog) açılmamalı
    expect(screen.queryByRole("dialog")).toBeNull();

    // Yardım iste hâlâ paneli açar
    fireEvent.click(screen.getByRole("button", { name: /Yardım iste/i }));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("İpucu ekranından 'Anladım, deniyorum' ile dönünce dialog kapalı ve cevap kutusu odakta olur", () => {
    render(<MatematikAkisi odev={MAT_ODEV} demoModu />);

    fireEvent.click(screen.getByRole("button", { name: /Yardım iste/i }));
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    expect(screen.getByText("Anladım, deniyorum")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Anladım, deniyorum" }),
    );

    // Negatif: karta dönünce dialog kapalı olmalı
    expect(screen.queryByRole("dialog")).toBeNull();
    const kutu = screen.getByLabelText("Cevabın");
    expect(document.activeElement).toBe(kutu);
  });

  it("Türkçe: 3 yanlıştan sonra geçilen soru 'atlandi' (?) kalır, doğru çözülen 'bitti' olur", () => {
    render(<TurkceAkisi odev={TURKCE_ODEV} />);

    // 1. soruda 3 kez yanlış şık
    const yanlisBtn = screen.getByRole("button", { name: /A\s*Okula/i });
    fireEvent.click(yanlisBtn);
    fireEvent.click(yanlisBtn);
    fireEvent.click(yanlisBtn);

    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));

    // 1. taş atlandi olmalı, bitti olmamalı (negatif)
    expect(
      screen.getByLabelText("Adım 1: atlandı, sonra dönebilirsin"),
    ).toBeTruthy();
    expect(screen.queryByLabelText("Adım 1, bitti")).toBeNull();

    // 2. soruyu doğru çöz, sonra geri dönüp 1. soruyu doğru çöz
    fireEvent.click(screen.getByRole("button", { name: /A\s*Kardeşi/i }));
    // 1. soruya dön
    fireEvent.click(screen.getByRole("button", { name: "1. soruya dön" }));
    fireEvent.click(screen.getByRole("button", { name: /B\s*Ormana/i }));
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));

    expect(screen.getByLabelText("Adım 1, bitti")).toBeTruthy();
  });

  it("AdimaAnlat: /api/ipucu 500 hatasında metin silinmez ve sakin hata satırı görünür; başarıda metin temizlenir", async () => {
    let ipucuCagri = 0;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/ipucu")) {
        ipucuCagri += 1;
        if (ipucuCagri === 1) {
          return Promise.resolve({
            ok: false,
            status: 500,
            json: async () => ({ tamam: false }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            tamam: true,
            yanit: "Güzel düşünmüşsün, 4'er sayarak devam et.",
          }),
        });
      }
      return Promise.resolve({ ok: false, status: 404, json: async () => ({}) });
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    render(<MatematikAkisi odev={MAT_ODEV} demoModu />);

    fireEvent.click(screen.getByRole("button", { name: /Yardım iste/i }));
    fireEvent.click(screen.getByRole("button", { name: "Adım'a anlat" }));

    const alan = screen.getByLabelText("Nasıl düşündüğünü yaz") as HTMLTextAreaElement;
    fireEvent.change(alan, { target: { value: "24'ü ikiye böldüm" } });
    fireEvent.click(screen.getByRole("button", { name: "Gönder" }));

    // Hata durumunda sakin mesaj görünür ve metin korunur
    await waitFor(() => {
      expect(screen.getByText(ADIMA_ANLAT_HATA_MESAJI)).toBeTruthy();
    });
    expect(alan.value).toBe("24'ü ikiye böldüm");

    // Tekrar gönder → başarılı yanıtta metin temizlenir
    fireEvent.click(screen.getByRole("button", { name: "Gönder" }));
    await waitFor(() => {
      expect(
        screen.getByText("Güzel düşünmüşsün, 4'er sayarak devam et."),
      ).toBeTruthy();
    });
    expect(alan.value).toBe("");
  });

  it("güvenlik yanıtı (yonlendirme: 'veli') sonraki /api/ipucu isteğindeki oncekiIpuclari listesine eklenmez", async () => {
    const guvenlikCumlesi =
      "Bunu annenle, babanla ya da güvendiğin bir yetişkinle konuşman en iyisi.";
    const ipucuGovdeleri: Array<{ oncekiIpuclari?: string[] }> = [];
    const fetchMock = vi
      .fn()
      .mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/api/ipucu")) {
          ipucuGovdeleri.push(
            JSON.parse(String(init?.body ?? "{}")) as {
              oncekiIpuclari?: string[];
            },
          );
          if (ipucuGovdeleri.length === 1) {
            return Promise.resolve({
              ok: true,
              json: async () => ({
                tamam: true,
                yanit: guvenlikCumlesi,
                yonlendirme: "veli",
              }),
            });
          }
          return Promise.resolve({
            ok: true,
            json: async () => ({
              tamam: true,
              yanit: "Harika, şimdi 24'ü 4'e bölmeyi dene.",
            }),
          });
        }
        return Promise.resolve({ ok: false, status: 404, json: async () => ({}) });
      });
    global.fetch = fetchMock as unknown as typeof fetch;

    render(<MatematikAkisi odev={MAT_ODEV} demoModu />);

    fireEvent.click(screen.getByRole("button", { name: /Yardım iste/i }));
    fireEvent.click(screen.getByRole("button", { name: "Adım'a anlat" }));

    const alan = screen.getByLabelText("Nasıl düşündüğünü yaz");
    fireEvent.change(alan, { target: { value: "kendimi kötü hissediyorum" } });
    fireEvent.click(screen.getByRole("button", { name: "Gönder" }));

    await waitFor(() => {
      expect(screen.getByText(guvenlikCumlesi)).toBeTruthy();
    });

    // Sonraki normal mesaj
    fireEvent.change(alan, { target: { value: "4'er sayıyorum" } });
    fireEvent.click(screen.getByRole("button", { name: "Gönder" }));

    await waitFor(() => {
      expect(ipucuGovdeleri).toHaveLength(2);
    });

    // Negatif: sabit güvenlik cümlesi oncekiIpuclari içinde olmamalı
    expect(ipucuGovdeleri[1]?.oncekiIpuclari ?? []).not.toContain(
      guvenlikCumlesi,
    );
  });

  it("Odak modunda alt eylem satırı MatematikAkisi ve SoruKarti içinde flex-wrap kullanır", () => {
    odakAyarla(true);

    const { unmount } = render(<MatematikAkisi odev={MAT_ODEV} demoModu />);
    const matYardim = screen.getByRole("button", { name: "Yardım iste" });
    expect(matYardim.parentElement?.className).toContain("flex-wrap");
    expect(matYardim.parentElement?.className).not.toContain("flex-nowrap");
    unmount();

    render(
      <SoruKarti
        soru={TURKCE_ODEV.sorular[0]}
        sonSoruMu={false}
        onSonraki={vi.fn()}
      />,
    );
    const turkceYardim = screen.getByRole("button", { name: "Yardım iste" });
    expect(turkceYardim.parentElement?.className).toContain("flex-wrap");
    expect(turkceYardim.parentElement?.className).not.toContain("flex-nowrap");
  });
});
