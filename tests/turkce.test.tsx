import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TurkceSayfasi from "@/app/cocuk/turkce/page";
import { cevapKontrol } from "@/lib/check";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula } from "@/lib/schema";
import { sesTercihiYaz } from "@/lib/ses/ayar";
import * as sesIstemci from "@/lib/ses/istemci";
import { aktifOturum, oturumlariOku } from "@/lib/session/oturum";
import fixture from "../fixtures/turkce-okuma.json";

let sorgu = "demo=1";
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(sorgu),
  useRouter: () => ({ push: pushMock }),
}));
const pushMock = vi.fn();

const dogrulama = odevDogrula(fixture);
if (!dogrulama.ok) throw new Error(dogrulama.hatalar.join("\n"));
const odev = dogrulama.odev;

beforeEach(() => {
  sorgu = "demo=1";
  window.localStorage.clear();
  sesIstemci.sesIstemcisiniSifirla();
});

afterEach(() => {
  cleanup();
  sesIstemci.sesIstemcisiniSifirla();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const tikla = (ad: string | RegExp) => fireEvent.click(screen.getByRole("button", { name: ad }));
const sorularaGec = () => tikla("Okudum, sorulara geç");
function cevapla(metin: string) {
  fireEvent.change(screen.getByRole("textbox", { name: "Cevabın" }), {
    target: { value: metin },
  });
  tikla("Kontrol et");
}

/** Soru kartı + yardım ve ipucu alanı (okuma metni hariç). */
const gorunenYardim = () =>
  [
    screen.getByTestId("soru-karti"),
    screen.queryByTestId("yardim-bolumu"),
    screen.queryByTestId("ipucu-alani"),
  ]
    .map((el) => el?.textContent ?? "")
    .join(" ");

describe("fixture", () => {
  it("düzeltilmiş dosya doğrulamadan geçer ve yeni ipucunu taşır", () => {
    const ipucu = odev.sorular[2].mikro_adimlar[0].sokratik_ipuclari[1];
    expect(ipucu).toContain("'taze' kelimesinden sonra");
    expect(ipucu).not.toContain("sepetteki");
  });
});

describe("cevap karşılaştırma", () => {
  it("kabul listesini tanır, yanlış ve boş cevabı reddeder", () => {
    expect(cevapKontrol(odev.sorular[0], "  Cumartesi GÜNÜ. ")).toBe("dogru");
    expect(cevapKontrol(odev.sorular[0], "pazar")).toBe("yanlis");
    expect(cevapKontrol(odev.sorular[0], "   ")).toBe("gecersiz");
    expect(cevapKontrol(odev.sorular[4], "kelebek")).toBe("yanlis");
    expect(cevapKontrol(odev.sorular[5], "A")).toBe("yanlis");
  });
});

describe("/cocuk/turkce", () => {
  it("okuma aşaması bütün cümleleri gösterir; ses desteği yoksa dinle düğmesi yok", () => {
    vi.stubGlobal("Audio", undefined);
    vi.stubGlobal("speechSynthesis", undefined);
    render(<TurkceSayfasi />);
    for (const cumle of odev.metin!.cumleler) {
      expect(screen.getByText(cumle.metin)).toBeTruthy();
    }
    expect(screen.queryByRole("button", { name: /dinle/ })).toBeNull();
  });

  it("ses varsa cümleyi seçili sesle sesliOku üzerinden okur ve speechSynthesis.speak doğrudan çağrılmaz", () => {
    const speak = vi.fn();
    vi.stubGlobal("speechSynthesis", { speak, cancel: vi.fn() });
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);
    const durdurSpy = vi.spyOn(sesIstemci, "durdur");

    const { unmount } = render(<TurkceSayfasi />);
    tikla("1. cümleyi dinle");
    expect(sesliOkuSpy).toHaveBeenCalledWith(odev.metin!.cumleler[0].metin, {
      ses: "Aoede",
    });
    expect(speak).not.toHaveBeenCalled();

    unmount();
    expect(durdurSpy).toHaveBeenCalled();
  });

  it("ipuçları cevabı vermez; 3. ipucunda kanıt cümlesi vurgulanır", () => {
    render(<TurkceSayfasi />);
    sorularaGec();
    const cevaplar = odev.sorular[0].kabul_edilen_cevaplar!;
    const denetle = () => {
      for (const c of cevaplar) expect(cevabiIceriyorMu(gorunenYardim(), c)).toBe(false);
    };

    denetle();
    tikla("Yardım iste");
    tikla("İpucu al");
    denetle();
    tikla("Metne bak");
    expect(screen.getByTestId("cumle-1").dataset.vurgulu).toBe("false");
    tikla("İpucu al");
    expect(screen.getByTestId("cumle-1").dataset.vurgulu).toBe("false");
    tikla("İpucu al");
    denetle();
    expect(screen.getByTestId("cumle-1").dataset.vurgulu).toBe("true");
    expect(screen.getByTestId("cumle-1").className).toContain("bg-sari-acik");
    expect(screen.getByTestId("cumle-2").dataset.vurgulu).toBe("false");
    expect(screen.getByRole("button", { name: "İpucu al" })).toHaveProperty("disabled", true);
    expect(aktifOturum()?.olaylar.filter((o) => o.tip === "ipucu_acildi")).toHaveLength(3);
  });

  it("'cumartesi günü' doğru sayılır ve olay yazılır", () => {
    render(<TurkceSayfasi />);
    sorularaGec();
    cevapla("cumartesi günü");
    expect(within(screen.getByRole("status")).getByText(/Harika/)).toBeTruthy();
    expect(aktifOturum()?.olaylar.at(-1)).toMatchObject({ tip: "cevap_verildi", dogru: true });
    tikla("Sonraki soru");
    expect(screen.getByText(odev.sorular[1].govde)).toBeTruthy();
  });

  it("3 yanlıştan sonra cevap gösterilmez, veliye yönlendirir", () => {
    render(<TurkceSayfasi />);
    sorularaGec();
    cevapla("pazar");
    expect(screen.getByRole("status").textContent).toBe("Bir daha bakalım.");
    cevapla("salı");
    expect(screen.queryByRole("button", { name: "Sonraki soru" })).toBeNull();
    cevapla("cuma");
    expect(screen.getByRole("status").textContent).toContain("velinle birlikte bakın");
    expect(cevabiIceriyorMu(document.body.textContent ?? "", "cumartesi")).toBe(false);
    expect(screen.getByRole("textbox", { name: "Cevabın" })).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: "Sonraki soru" })).toBeTruthy();
  });

  it("sonuna kadar gidince mola verir, kutlar ve oturumu bitirir", () => {
    render(<TurkceSayfasi />);
    sorularaGec();
    odev.sorular.forEach((soru, i) => {
      if (soru.cevap_turu === "secenek") {
        const dogru = soru.secenekler!.find((s) => s.harf === soru.dogru_cevap)!;
        tikla(new RegExp(dogru.metin));
      } else {
        cevapla(soru.dogru_cevap!);
      }
      tikla(i === odev.sorular.length - 1 ? "Bitir" : "Sonraki soru");
      if (i === 2) {
        expect(screen.getByRole("heading", { name: "Mola zamanı!" })).toBeTruthy();
        tikla("Hazırım, devam");
      }
    });
    expect(pushMock).toHaveBeenCalledWith("/cocuk/bitti");
    expect(aktifOturum()).toBeNull();
    const olaylar = oturumlariOku()[0].olaylar;
    expect(olaylar.some((o) => o.tip === "mola_basladi")).toBe(true);
    expect(olaylar.some((o) => o.tip === "mola_bitti")).toBe(true);
    expect(olaylar.at(-1)?.tip).toBe("oturum_bitti");
  });

  it("demo Türkçe sorusunda Yardım iste açılınca 1. adım yönergesi görünür; 2. adıma geçince 2. adımın ipuçları gelir", () => {
    render(<TurkceSayfasi />);
    sorularaGec();
    const ilkSoru = odev.sorular[0];
    expect(screen.queryByText(ilkSoru.mikro_adimlar[0].yonerge)).toBeNull();
    tikla("Yardım iste");
    expect(screen.getByText(ilkSoru.mikro_adimlar[0].yonerge)).toBeTruthy();
    expect(screen.getByText("Küçük adım 1 / 2")).toBeTruthy();

    tikla("İpucu al");
    expect(screen.getByText(ilkSoru.mikro_adimlar[0].sokratik_ipuclari[0])).toBeTruthy();

    tikla("Bu adımı yaptım, sıradaki küçük adım");
    expect(screen.getByText("Küçük adım 2 / 2")).toBeTruthy();
    expect(screen.getByText(ilkSoru.mikro_adimlar[1].yonerge)).toBeTruthy();
    expect(screen.queryByTestId("ipucu-alani")).toBeNull();

    tikla("İpucu al");
    expect(screen.getByText(ilkSoru.mikro_adimlar[1].sokratik_ipuclari[0])).toBeTruthy();
  });

  it("3 sorudan sonra mola ekranı gelir ve oturum olayları yazılır", () => {
    render(<TurkceSayfasi />);
    sorularaGec();
    for (let i = 0; i < 3; i += 1) {
      cevapla(odev.sorular[i].dogru_cevap!);
      tikla("Sonraki soru");
    }
    expect(screen.getByRole("heading", { name: "Mola zamanı!" })).toBeTruthy();
    expect(aktifOturum()?.olaylar.at(-1)?.tip).toBe("mola_basladi");

    tikla("Hazırım, devam");
    expect(screen.getByText(odev.sorular[3].govde)).toBeTruthy();
    expect(aktifOturum()?.olaylar.some((o) => o.tip === "mola_bitti")).toBe(true);
  });

  it("2 soruluk ödevde mola ekranı açılmaz (negatif)", () => {
    sorgu = "";
    const ikiSoruluk = { ...fixture, sorular: fixture.sorular.slice(0, 2) };
    window.localStorage.setItem("adimadim.odev.aktif", JSON.stringify(ikiSoruluk));
    render(<TurkceSayfasi />);
    sorularaGec();

    cevapla(odev.sorular[0].dogru_cevap!);
    tikla("Sonraki soru");
    expect(screen.queryByRole("heading", { name: "Mola zamanı!" })).toBeNull();

    cevapla(odev.sorular[1].dogru_cevap!);
    tikla("Bitir");
    expect(screen.queryByRole("heading", { name: "Mola zamanı!" })).toBeNull();
    expect(oturumlariOku()[0].olaylar.some((o) => o.tip === "mola_basladi")).toBe(false);
  });

  it("Audio ve speechSynthesis yokken Sesli Oku düğmeleri görünmez (negatif)", () => {
    vi.stubGlobal("Audio", undefined);
    vi.stubGlobal("speechSynthesis", undefined);
    render(<TurkceSayfasi />);
    sorularaGec();
    expect(screen.queryByRole("button", { name: /sesli oku/i })).toBeNull();
    tikla("Yardım iste");
    tikla("İpucu al");
    expect(screen.queryByRole("button", { name: /sesli oku/i })).toBeNull();
  });

  it("soru kökü ve ipucu seçili sesle sesliOku üzerinden okunur", () => {
    const sesliOkuSpy = vi
      .spyOn(sesIstemci, "sesliOku")
      .mockResolvedValue(undefined);
    sesTercihiYaz("erkek");
    render(<TurkceSayfasi />);
    sorularaGec();

    tikla("Sesli Oku");
    expect(sesliOkuSpy).toHaveBeenCalledWith(odev.sorular[0].govde, {
      ses: "Puck",
    });

    tikla("Yardım iste");
    tikla("İpucu al");
    tikla("İpucunu sesli oku");
    expect(sesliOkuSpy).toHaveBeenCalledWith(
      odev.sorular[0].mikro_adimlar[0].sokratik_ipuclari[0],
      { ses: "Puck" },
    );
  });

  it("doğru cevapta StarBurst <p> etiketi içinde değildir", () => {
    render(<TurkceSayfasi />);
    sorularaGec();
    cevapla("cumartesi");
    const burst = screen.getByTestId("star-burst");
    expect(burst.closest("p")).toBeNull();
  });

  it.each([
    ["bozuk JSON", "{bozuk"],
    ["geçersiz ödev", "{\"surum\":1}"],
    ["matematik ödevi", JSON.stringify({ ...fixture, ders: "matematik" })],
    ["ödev yok", null],
  ])("%s → Ödev bulunamadı", (_ad, ham) => {
    sorgu = "";
    if (ham !== null) window.localStorage.setItem("adimadim.odev.aktif", ham);
    render(<TurkceSayfasi />);
    expect(screen.getByText("Ödev bulunamadı")).toBeTruthy();
    expect(aktifOturum()).toBeNull();
  });

  it("demo olmadan kayıtlı Türkçe ödevi açar", () => {
    sorgu = "";
    window.localStorage.setItem("adimadim.odev.aktif", JSON.stringify(fixture));
    render(<TurkceSayfasi />);
    expect(screen.getByText(odev.metin!.cumleler[0].metin)).toBeTruthy();
  });
});
