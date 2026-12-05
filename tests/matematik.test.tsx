import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child";
import {
  MatematikIstemci,
  ODEV_STORAGE_KEY,
  OTURUM_STORAGE_KEY,
} from "@/app/cocuk/matematik/MatematikIstemci";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula, oturumSemasi } from "@/lib/schema";
import { sesTercihiYaz } from "@/lib/ses/ayar";
import * as sesIstemci from "@/lib/ses/istemci";
import type { Odev, OturumOlayi } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";
import demoTurkceJson from "../fixtures/turkce-okuma.json";

const demoSonuc = odevDogrula(demoMatematikJson);
if (!demoSonuc.ok) {
  throw new Error("Demo matematik fixture geçersiz.");
}
const DEMO_ODEV: Odev = demoSonuc.odev;

const searchParamsGetMock = vi.fn<(key: string) => string | null>(() => null);
const routerPushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (key: string) => searchParamsGetMock(key),
  }),
  useRouter: () => ({
    push: routerPushMock,
  }),
}));

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => false,
  };
});

beforeEach(() => {
  window.localStorage.clear();
  sesIstemci.sesIstemcisiniSifirla();
  delete document.documentElement.dataset.mod;
  searchParamsGetMock.mockReset();
  searchParamsGetMock.mockReturnValue(null);
  routerPushMock.mockReset();
});

afterEach(() => {
  cleanup();
  sesIstemci.sesIstemcisiniSifirla();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("MatematikAkisi bileşeni", () => {
  it("ilk kartı render eder, ipucu 1→2→3 sırayla gösterir ve doğru cevap verilmeden önce cevabı asla sızdırmaz", () => {
    const olaylar: OturumOlayi[] = [];
    const ilkSoru = DEMO_ODEV.sorular[0];
    const dogruCevap = ilkSoru.dogru_cevap ?? "9";

    render(<MatematikAkisi odev={DEMO_ODEV} onOlay={(o) => olaylar.push(o)} />);

    expect(screen.getByText(ilkSoru.govde)).toBeTruthy();
    expect(screen.queryByText(ilkSoru.mikro_adimlar[0].yonerge)).toBeNull();
    expect(
      cevabiIceriyorMu(document.body.textContent ?? "", dogruCevap),
    ).toBe(false);

    // Yardım bölümünü aç -> yönerge görünür, sonra İpucu 1
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    expect(
      screen.getByText(ilkSoru.mikro_adimlar[0].yonerge),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    expect(screen.getByText("İpucu 1 / 3")).toBeTruthy();
    expect(
      screen.getByText(ilkSoru.mikro_adimlar[0].sokratik_ipuclari[0]),
    ).toBeTruthy();
    expect(
      cevabiIceriyorMu(document.body.textContent ?? "", dogruCevap),
    ).toBe(false);

    // İpucu 2
    fireEvent.click(screen.getByRole("button", { name: "Bir ipucu daha" }));
    expect(screen.getByText("İpucu 2 / 3")).toBeTruthy();
    expect(
      screen.getByText(ilkSoru.mikro_adimlar[0].sokratik_ipuclari[1]),
    ).toBeTruthy();
    expect(
      cevabiIceriyorMu(document.body.textContent ?? "", dogruCevap),
    ).toBe(false);

    // İpucu 3
    fireEvent.click(screen.getByRole("button", { name: "Bir ipucu daha" }));
    expect(screen.getByText("İpucu 3 / 3")).toBeTruthy();
    expect(
      screen.getByText(ilkSoru.mikro_adimlar[0].sokratik_ipuclari[2]),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Bir ipucu daha" })).toBeNull();
    expect(
      cevabiIceriyorMu(document.body.textContent ?? "", dogruCevap),
    ).toBe(false);

    // İpucudan karta dön ve 3 kez yanlış gir
    fireEvent.click(screen.getByRole("button", { name: "Anladım, deniyorum" }));
    const kutu = screen.getByLabelText("Cevabın");
    const kontrolBtn = screen.getByRole("button", { name: "Kontrol et" });

    for (const yanlis of ["5", "6", "7"]) {
      fireEvent.change(kutu, { target: { value: yanlis } });
      fireEvent.click(kontrolBtn);
      expect(screen.queryByTestId("star-burst")).toBeNull();
      expect(
        cevabiIceriyorMu(document.body.textContent ?? "", dogruCevap),
      ).toBe(false);
    }

    expect(
      screen.getByText("Bu soruya velinle birlikte bakın."),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Sonraki soru" }),
    ).toBeTruthy();

    // Olay akışı doğrulaması
    expect(olaylar.some((o) => o.tip === "kart_basladi")).toBe(true);
    expect(
      olaylar.filter((o) => o.tip === "ipucu_acildi").map((o) => o.seviye),
    ).toEqual([1, 2, 3]);
    expect(
      olaylar.filter((o) => o.tip === "cevap_verildi").length,
    ).toBe(3);
  });

  it("yanlış girişte StarBurst yoktur; doğru girişte StarBurst ve Harika! görünür", () => {
    render(<MatematikAkisi odev={DEMO_ODEV} />);

    const kutu = screen.getByLabelText("Cevabın");
    const kontrolBtn = screen.getByRole("button", { name: "Kontrol et" });

    fireEvent.change(kutu, { target: { value: "8" } });
    fireEvent.click(kontrolBtn);
    expect(screen.getByText("Bir daha bakalım.")).toBeTruthy();
    expect(screen.queryByTestId("star-burst")).toBeNull();

    fireEvent.change(kutu, { target: { value: "9" } });
    fireEvent.click(kontrolBtn);
    expect(screen.getByText("Harika!")).toBeTruthy();
    expect(screen.getByTestId("star-burst")).toBeTruthy();
  });

  it("ses desteği yokken (Audio ve speechSynthesis yok) sayfa çökmez ve Sesli Oku gizlenir", () => {
    vi.stubGlobal("Audio", undefined);
    vi.stubGlobal("speechSynthesis", undefined);

    render(<MatematikAkisi odev={DEMO_ODEV} />);
    expect(screen.getByText(DEMO_ODEV.sorular[0].govde)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sesli Oku" })).toBeNull();
  });

  it("Sesli Oku seçili sesle sesliOku'yu çağırır, speechSynthesis.speak doğrudan çağrılmaz ve unmount'ta durdur çağrılır", () => {
    const speakMock = vi.fn();
    vi.stubGlobal("speechSynthesis", { speak: speakMock, cancel: vi.fn() });
    const onYukleSpy = vi
      .spyOn(sesIstemci, "onYukle")
      .mockResolvedValue(undefined);
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);
    const durdurSpy = vi.spyOn(sesIstemci, "durdur");

    sesTercihiYaz("erkek");
    const { unmount } = render(<MatematikAkisi odev={DEMO_ODEV} />);

    expect(onYukleSpy).toHaveBeenCalledWith(DEMO_ODEV.sorular[0].govde, {
      ses: "Puck",
    });

    fireEvent.click(screen.getByRole("button", { name: "Sesli Oku" }));

    expect(sesliOkuSpy).toHaveBeenCalledWith(DEMO_ODEV.sorular[0].govde, {
      ses: "Puck",
    });
    expect(speakMock).not.toHaveBeenCalled();

    unmount();
    expect(durdurSpy).toHaveBeenCalled();
  });

  it("kendin_isaretle sorusunda Yaptım yerine Defterimi kontrol et butonunu gösterir ve tamam yanıtında olayı bildirir", async () => {
    const olaylar: OturumOlayi[] = [];
    const kendinOdev: Odev = {
      surum: 1,
      ders: "matematik",
      baslik: "Çizim Alıştırması",
      sorular: [
        {
          id: "mat-cizim-1",
          no: 1,
          tur: "acik_uclu",
          govde: "Defterine iki eşit grup çiz.",
          kontrol: "kendin_isaretle",
          cevap_turu: "metin",
          mikro_adimlar: [
            {
              yonerge: "Defterine iki çember çiz.",
              sokratik_ipuclari: [
                "Kaç tane çember çizmelisin?",
                "İki çemberi yan yana çizebilir misin?",
                "Her ikisini de tamamladığında defterini kontrol et.",
              ],
            },
          ],
        },
      ],
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: true,
          yanit: {
            durum: "tamam",
            adim_aciklamasi: "",
            sokratik_soru: "",
            tesvik: "Çemberleri çok güzel çizmişsin!",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(
      <MatematikAkisi odev={kendinOdev} onOlay={(o) => olaylar.push(o)} />,
    );

    expect(screen.queryByRole("button", { name: "Yaptım" })).toBeNull();
    expect(
      screen.getByText("Cevabını defterine yaz, sonra buraya da yaz."),
    ).toBeTruthy();
    expect(screen.getByLabelText("Cevabın")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Kontrol et" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Defterimi kontrol et" }),
    ).toBeTruthy();

    const dosyaGirdisi = screen.getByTestId("defter-dosya-girdisi");
    const dosya = new File([new Uint8Array([1, 2, 3])], "defter.jpg", {
      type: "image/jpeg",
    });
    fireEvent.change(dosyaGirdisi, { target: { files: [dosya] } });

    expect(await screen.findByText("Harika!")).toBeTruthy();
    expect(olaylar.some((o) => o.tip === "kendin_isaretledi")).toBe(true);
    expect(
      olaylar.some((o) => o.tip === "cevap_verildi" && o.dogru === true),
    ).toBe(true);
  });
});

describe("/cocuk/matematik sayfası (MatematikIstemci)", () => {
  it("bozuk localStorage JSON durumunda çökmeden 'Ödev bulunamadı' ekranını gösterir", () => {
    window.localStorage.setItem(ODEV_STORAGE_KEY, "{bozuk-json");

    render(<MatematikIstemci />);

    expect(screen.getByText("Ödev bulunamadı")).toBeTruthy();
  });

  it("localStorage'da Türkçe ödevi varsa 'Ödev bulunamadı' gösterir", () => {
    window.localStorage.setItem(
      ODEV_STORAGE_KEY,
      JSON.stringify(demoTurkceJson),
    );

    render(<MatematikIstemci />);

    expect(screen.getByText("Ödev bulunamadı")).toBeTruthy();
  });

  it("?demo=1 ile fixture ödevini yükler ve bozuk oturum verisinde çökmeden yeni oturum kaydeder", () => {
    searchParamsGetMock.mockImplementation((key) =>
      key === "demo" ? "1" : null,
    );
    window.localStorage.setItem(OTURUM_STORAGE_KEY, "{bozuk-oturum");

    render(<MatematikIstemci />);

    expect(screen.getByText(DEMO_ODEV.sorular[0].govde)).toBeTruthy();

    const hamOturum = window.localStorage.getItem(OTURUM_STORAGE_KEY);
    expect(hamOturum).toBeTruthy();
    const dogrulama = oturumSemasi.safeParse(JSON.parse(hamOturum ?? "{}"));
    expect(dogrulama.success).toBe(true);
    if (dogrulama.success) {
      expect(dogrulama.data.ders).toBe("matematik");
      expect(
        dogrulama.data.olaylar.some((o) => o.tip === "kart_basladi"),
      ).toBe(true);
    }
  });
});
