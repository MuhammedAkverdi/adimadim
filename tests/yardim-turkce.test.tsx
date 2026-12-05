import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula } from "@/lib/schema";
import { aktifOturum } from "@/lib/session/oturum";
import fixture from "../fixtures/turkce-okuma.json";

const dogrulama = odevDogrula(fixture);
if (!dogrulama.ok) throw new Error(dogrulama.hatalar.join("\n"));
const odev = dogrulama.odev;

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

function sorularaGec() {
  fireEvent.click(screen.getByRole("button", { name: "Okudum, sorulara geç" }));
}

function cevapla(metin: string) {
  fireEvent.change(screen.getByRole("textbox", { name: "Cevabın" }), {
    target: { value: metin },
  });
  fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
}

describe("T22: Türkçe sade soru kartı ve açılır yardım bölümü", () => {
  it("ilk görünümde yönerge ve 'Bu adımı yaptım' görünmez; 'Yardım iste' ile açılır, 'Kapat' ile kapanır", () => {
    render(<TurkceAkisi odev={odev} />);
    sorularaGec();

    const ilkSoru = odev.sorular[0];
    const yardimBtn = screen.getByRole("button", { name: "Yardım iste" });

    // Negatif: ilk görünümde yardım bölümü, yönerge, mikro adım ve ipucu düğmesi yok
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("false");
    const panelId = yardimBtn.getAttribute("aria-controls");
    expect(panelId).toBeTruthy();
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(screen.queryByText(ilkSoru.mikro_adimlar[0].yonerge)).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: "Bu adımı yaptım, sıradaki küçük adım",
      }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "İpucu al" })).toBeNull();

    // Pozitif: Yardım iste tıklanınca bölüm, yönerge, mikro adım ve İpucu al görünür
    fireEvent.click(yardimBtn);
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("true");
    const panel = screen.getByTestId("yardim-bolumu");
    expect(panel.id).toBe(panelId);
    expect(screen.getByText(ilkSoru.mikro_adimlar[0].yonerge)).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Bu adımı yaptım, sıradaki küçük adım",
      }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "İpucu al" })).toBeTruthy();

    // Kapat tıklanınca bölüm kapanır
    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));
    expect(yardimBtn.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(screen.queryByText(ilkSoru.mikro_adimlar[0].yonerge)).toBeNull();
  });

  it("negatif: yardım bölümünü açıp kapatmak ipucu olayı yazmaz; 'İpucu al' yazar", () => {
    render(<TurkceAkisi odev={odev} />);
    sorularaGec();

    const yardimBtn = screen.getByRole("button", { name: "Yardım iste" });
    fireEvent.click(yardimBtn);
    fireEvent.click(screen.getByRole("button", { name: "Kapat" }));
    fireEvent.click(yardimBtn);

    const ipucuOlaylariOnce =
      aktifOturum()?.olaylar.filter((o) => o.tip === "ipucu_acildi") ?? [];
    expect(ipucuOlaylariOnce).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    const ipucuOlaylariSonra =
      aktifOturum()?.olaylar.filter((o) => o.tip === "ipucu_acildi") ?? [];
    expect(ipucuOlaylariSonra).toHaveLength(1);
    expect(ipucuOlaylariSonra[0]).toMatchObject({
      tip: "ipucu_acildi",
      soru_id: odev.sorular[0].id,
      seviye: 1,
    });
  });

  it("3. ipucunda kanıt cümlesi vurgulanır; 3 yanlıştan sonra cevap görünmez (negatif)", () => {
    render(<TurkceAkisi odev={odev} />);
    sorularaGec();

    const ilkSoru = odev.sorular[0];
    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));

    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
    fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));

    expect(screen.getByTestId("cumle-1").dataset.vurgulu).toBe("true");
    expect(screen.getByTestId("cumle-1").className).toContain("bg-sari-acik");
    expect(screen.getByTestId("cumle-2").dataset.vurgulu).toBe("false");

    cevapla("pazar");
    cevapla("salı");
    cevapla("cuma");

    expect(screen.getByRole("status").textContent).toContain(
      "velinle birlikte bakın",
    );
    expect(
      (screen.getByRole("button", { name: "İpucu al" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);

    // Okuma metni dışındaki kart + yardım + ipucu alanlarında cevap sızmaz
    const gorunen = [
      screen.getByTestId("soru-karti"),
      screen.queryByTestId("yardim-bolumu"),
    ]
      .map((el) => el?.textContent ?? "")
      .join(" ");
    for (const kabul of ilkSoru.kabul_edilen_cevaplar ?? []) {
      expect(cevabiIceriyorMu(gorunen, kabul)).toBe(false);
    }
  });

  it("yeni soruda yardım bölümü kapalı başlar ve düğmelerin dokunma/dar ekran sınıfları vardır", () => {
    render(<TurkceAkisi odev={odev} />);
    sorularaGec();

    const yardimBtn = screen.getByRole("button", { name: "Yardım iste" });
    const metinBtn = screen.getByRole("button", { name: "Metne bak" });
    expect(yardimBtn.className).toContain("min-h-[48px]");
    expect(yardimBtn.className).toContain("max-w-full");
    expect(metinBtn.className).toContain("min-h-[44px]");
    expect(metinBtn.className).toContain("max-w-full");

    // 1. soruda yardım bölümünü aç, soruyu doğru bil ve 2. soruya geç
    fireEvent.click(yardimBtn);
    expect(screen.getByTestId("yardim-bolumu")).toBeTruthy();

    cevapla(odev.sorular[0].dogru_cevap!);
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));

    // 2. soruda yardım bölümü kapalı başlamalı
    expect(screen.getByText(odev.sorular[1].govde)).toBeTruthy();
    expect(screen.queryByTestId("yardim-bolumu")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Yardım iste" }).getAttribute("aria-expanded"),
    ).toBe("false");
  });
});
