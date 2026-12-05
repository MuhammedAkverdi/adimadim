import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MatematikAkisi } from "@/components/child";
import { TurkceAkisi } from "@/components/reading/TurkceAkisi";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula } from "@/lib/schema";
import type { Odev, Soru } from "@/lib/types";
import matematikFixture from "../fixtures/matematik-bolme.json";
import turkceFixture from "../fixtures/turkce-okuma.json";

function fixtureYukle(veri: unknown): Odev {
  const sonuc = odevDogrula(veri);
  if (!sonuc.ok) {
    throw new Error(`Fixture geçersiz: ${sonuc.hatalar.join(", ")}`);
  }
  return sonuc.odev;
}

function yasakliCevapDegerleri(soru: Soru): string[] {
  const degerler: string[] = [];
  if (soru.dogru_cevap) {
    degerler.push(soru.dogru_cevap);
    if (soru.cevap_turu === "secenek" && soru.secenekler) {
      const dogruSecenek = soru.secenekler.find(
        (secenek) => secenek.harf === soru.dogru_cevap,
      );
      if (dogruSecenek) {
        degerler.push(dogruSecenek.metin);
      }
    }
  }
  if (soru.kabul_edilen_cevaplar) {
    for (const kabulEdilen of soru.kabul_edilen_cevaplar) {
      degerler.push(kabulEdilen);
    }
  }
  return Array.from(new Set(degerler));
}

function metindeSizintiYok(
  metin: string,
  yasaklilar: readonly string[],
  baglam: string,
): void {
  if (!metin.trim()) return;
  for (const yasakli of yasaklilar) {
    expect(
      cevabiIceriyorMu(metin, yasakli),
      `${baglam} içinde "${yasakli}" sızıntısı bulundu -> "${metin}"`,
    ).toBe(false);
  }
}

function kartVeIpucuMetniAl(container: HTMLElement): string {
  const kok = container.querySelector("main") ?? container;
  const klon = kok.cloneNode(true) as HTMLElement;

  // Türkçe okuma metni hariç tutulur.
  klon
    .querySelectorAll('[aria-label="Okuma metni"]')
    .forEach((el) => el.remove());

  // Seçenekli sorularda seçenek butonlarının kendisi hariç tutulur.
  klon
    .querySelectorAll(
      '[role="group"][aria-label="Seçenekler"] button, [data-testid="soru-karti"] button[aria-pressed]',
    )
    .forEach((el) => el.remove());

  return klon.textContent ?? "";
}

function erisilebilirNitelikleriKontrolEt(
  container: HTMLElement,
  yasaklilar: readonly string[],
  adimEtiketi: string,
): void {
  const elemanlar = container.querySelectorAll<HTMLElement>(
    "[aria-label], [title], [alt]",
  );

  for (const el of elemanlar) {
    if (el.closest('[aria-label="Okuma metni"]')) continue;
    // İlerleme adımları (Adım 1..N) ve sayaç (02:00) ödev sayıları değildir.
    if (
      el.closest('[aria-label="İlerleme adımları"]') ||
      el.getAttribute("aria-label") === "İlerleme adımları" ||
      el.closest('[role="timer"]')
    ) {
      continue;
    }
    if (
      el.matches("button[aria-pressed]") ||
      el.closest('[role="group"][aria-label="Seçenekler"] button')
    ) {
      continue;
    }

    for (const nitelik of ["aria-label", "title", "alt"] as const) {
      const deger = el.getAttribute(nitelik);
      if (deger && deger.trim().length > 0) {
        metindeSizintiYok(
          deger,
          yasaklilar,
          `${adimEtiketi} (${nitelik}="${deger}")`,
        );
      }
    }
  }
}

function tumAdimSizintisiniDenetle(
  container: HTMLElement,
  soru: Soru,
  adimEtiketi: string,
): void {
  const yasaklilar = yasakliCevapDegerleri(soru);
  expect(yasaklilar.length).toBeGreaterThan(0);

  const kartVeIpucu = kartVeIpucuMetniAl(container);
  metindeSizintiYok(kartVeIpucu, yasaklilar, `${adimEtiketi} kart+ipucu`);

  const soruKarti = container.querySelector<HTMLElement>(
    '[data-testid="soru-karti"]',
  );
  if (soruKarti) {
    const kartKlon = soruKarti.cloneNode(true) as HTMLElement;
    kartKlon
      .querySelectorAll("button[aria-pressed]")
      .forEach((el) => el.remove());
    metindeSizintiYok(
      kartKlon.textContent ?? "",
      yasaklilar,
      `${adimEtiketi} [data-testid="soru-karti"]`,
    );
  }

  const ipucuAlani = container.querySelector<HTMLElement>(
    '[data-testid="ipucu-alani"]',
  );
  if (ipucuAlani) {
    metindeSizintiYok(
      ipucuAlani.textContent ?? "",
      yasaklilar,
      `${adimEtiketi} [data-testid="ipucu-alani"]`,
    );
  }

  erisilebilirNitelikleriKontrolEt(container, yasaklilar, adimEtiketi);
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("Çapraz akış cevap sızıntısı yasağı", () => {
  it("matematik fixture'ındaki HER soru için ipucu 1→2→3 ve 3 yanlış denemede sızıntı olmaz", () => {
    const odev = fixtureYukle(matematikFixture);
    const { container } = render(<MatematikAkisi odev={odev} />);

    for (let i = 0; i < odev.sorular.length; i++) {
      const soru = odev.sorular[i];
      expect(screen.getByText(soru.govde)).toBeTruthy();
      tumAdimSizintisiniDenetle(container, soru, `${soru.id} başlangıç`);

      // Yardım bölümünü aç ve tüm mikro adımlarda ipucu 1 -> 2 -> 3 aç ve denetle
      fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
      tumAdimSizintisiniDenetle(container, soru, `${soru.id} yardım aç`);

      for (let m = 0; m < soru.mikro_adimlar.length; m++) {
        fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
        tumAdimSizintisiniDenetle(
          container,
          soru,
          `${soru.id} adım=${m + 1} ipucu=1`,
        );

        fireEvent.click(screen.getByRole("button", { name: "Bir ipucu daha" }));
        tumAdimSizintisiniDenetle(
          container,
          soru,
          `${soru.id} adım=${m + 1} ipucu=2`,
        );

        fireEvent.click(screen.getByRole("button", { name: "Bir ipucu daha" }));
        tumAdimSizintisiniDenetle(
          container,
          soru,
          `${soru.id} adım=${m + 1} ipucu=3`,
        );

        fireEvent.click(
          screen.getByRole("button", { name: "Anladım, deniyorum" }),
        );
        tumAdimSizintisiniDenetle(
          container,
          soru,
          `${soru.id} adım=${m + 1} ipucu kapat`,
        );

        if (m < soru.mikro_adimlar.length - 1) {
          fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
          fireEvent.click(
            screen.getByRole("button", {
              name: "Bu adımı yaptım, sıradaki küçük adım",
            }),
          );
          tumAdimSizintisiniDenetle(
            container,
            soru,
            `${soru.id} adım=${m + 2}`,
          );
        }
      }

      // 3 yanlış deneme yap
      if (soru.cevap_turu === "secenek" && soru.secenekler) {
        const yanlisSecenek = soru.secenekler.find(
          (s) => s.harf !== soru.dogru_cevap,
        );
        expect(yanlisSecenek).toBeDefined();
        const grup = screen.getByRole("group", { name: "Seçenekler" });
        const buton = Array.from(grup.querySelectorAll("button")).find((b) =>
          b.textContent?.includes(yanlisSecenek!.metin),
        );
        expect(buton).toBeDefined();
        fireEvent.click(buton!);

        for (let deneme = 1; deneme <= 3; deneme++) {
          fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
          tumAdimSizintisiniDenetle(
            container,
            soru,
            `${soru.id} yanlış=${deneme}`,
          );
        }
      } else {
        const yanlisDeger = String(Number(soru.dogru_cevap) + 100);
        const kutu = screen.getByLabelText("Cevabın");
        for (let deneme = 1; deneme <= 3; deneme++) {
          fireEvent.change(kutu, { target: { value: yanlisDeger } });
          fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
          tumAdimSizintisiniDenetle(
            container,
            soru,
            `${soru.id} yanlış=${deneme}`,
          );
        }
      }

      expect(screen.getByText("Bu soruya velinle birlikte bakın.")).toBeTruthy();

      const sonSoruMu = i === odev.sorular.length - 1;
      fireEvent.click(
        screen.getByRole("button", {
          name: sonSoruMu ? "Bitir" : "Sonraki soru",
        }),
      );

      // Grup sonu (3. sorudan sonra) mola ekranı açılırsa geç
      const molaButonu = screen.queryByRole("button", {
        name: "Hazırım, devam",
      });
      if (molaButonu) {
        fireEvent.click(molaButonu);
      }
    }

    expect(screen.getByText("Harika iş çıkardın!")).toBeTruthy();
  }, 30_000);

  it("türkçe fixture'ındaki HER soru için ipucu 1→2→3 ve 3 yanlış denemede sızıntı olmaz", () => {
    const odev = fixtureYukle(turkceFixture);
    const { container } = render(<TurkceAkisi odev={odev} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Okudum, sorulara geç" }),
    );

    let molaGoruldu = false;

    for (let i = 0; i < odev.sorular.length; i++) {
      const soru = odev.sorular[i];
      expect(screen.getByText(soru.govde)).toBeTruthy();
      tumAdimSizintisiniDenetle(container, soru, `${soru.id} başlangıç`);

      // Yardım bölümünü aç ve tüm mikro adımlarda ipucu 1 -> 2 -> 3 denetle
      fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
      tumAdimSizintisiniDenetle(container, soru, `${soru.id} yardım açıldı`);

      for (let m = 0; m < soru.mikro_adimlar.length; m++) {
        for (let seviye = 1; seviye <= 3; seviye++) {
          fireEvent.click(screen.getByRole("button", { name: "İpucu al" }));
          expect(
            container.querySelector('[data-testid="ipucu-alani"]'),
          ).not.toBeNull();
          tumAdimSizintisiniDenetle(
            container,
            soru,
            `${soru.id} adım=${m + 1} ipucu=${seviye}`,
          );
        }

        if (m < soru.mikro_adimlar.length - 1) {
          fireEvent.click(
            screen.getByRole("button", {
              name: "Bu adımı yaptım, sıradaki küçük adım",
            }),
          );
          tumAdimSizintisiniDenetle(
            container,
            soru,
            `${soru.id} adım=${m + 2}`,
          );
        }
      }

      // 3 yanlış deneme yap
      if (soru.cevap_turu === "secenek" && soru.secenekler) {
        const yanlisSecenek = soru.secenekler.find(
          (s) => s.harf !== soru.dogru_cevap,
        );
        expect(yanlisSecenek).toBeDefined();
        const kart = container.querySelector('[data-testid="soru-karti"]');
        expect(kart).not.toBeNull();
        const buton = Array.from(
          kart!.querySelectorAll("button[aria-pressed]"),
        ).find((b) => b.textContent?.includes(yanlisSecenek!.metin));
        expect(buton).toBeDefined();

        for (let deneme = 1; deneme <= 3; deneme++) {
          fireEvent.click(buton!);
          tumAdimSizintisiniDenetle(
            container,
            soru,
            `${soru.id} yanlış=${deneme}`,
          );
        }
      } else {
        const kutu = screen.getByLabelText("Cevabın");
        for (let deneme = 1; deneme <= 3; deneme++) {
          fireEvent.change(kutu, { target: { value: "yanliscevap" } });
          fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
          tumAdimSizintisiniDenetle(
            container,
            soru,
            `${soru.id} yanlış=${deneme}`,
          );
        }
      }

      expect(screen.getByText("Bu soruya velinle birlikte bakın.")).toBeTruthy();

      const sonSoruMu = i === odev.sorular.length - 1;
      fireEvent.click(
        screen.getByRole("button", {
          name: sonSoruMu ? "Bitir" : "Sonraki soru",
        }),
      );

      // Grup sonu (3. sorudan sonra) mola ekranı açılırsa sızıntı denetle ve geç
      const molaButonu = screen.queryByRole("button", {
        name: "Hazırım, devam",
      });
      if (molaButonu) {
        molaGoruldu = true;
        for (const denetlenecek of odev.sorular) {
          tumAdimSizintisiniDenetle(
            container,
            denetlenecek,
            `${denetlenecek.id} mola`,
          );
        }
        fireEvent.click(molaButonu);
      }
    }

    expect(molaGoruldu).toBe(true);
    expect(screen.getByText("Çalışman bitti…")).toBeTruthy();
  });

  it("negatif: aria-label içinde cevap sızıntısı varsa denetim yakalar", () => {
    const odev = fixtureYukle(matematikFixture);
    const ilkSoru = odev.sorular[0];

    const { container } = render(
      <main>
        <div data-testid="soru-karti">
          <button type="button" aria-label={`Cevap ${ilkSoru.dogru_cevap} olabilir`}>
            Test
          </button>
        </div>
      </main>,
    );

    expect(() =>
      erisilebilirNitelikleriKontrolEt(
        container,
        yasakliCevapDegerleri(ilkSoru),
        "negatif-aria",
      ),
    ).toThrow();
  });

  it("negatif: seçenekli soruda doğru seçenek metni ipucu alanında geçerse denetim yakalar", () => {
    const odev = fixtureYukle(turkceFixture);
    const secenekliSoru = odev.sorular.find(
      (s) => s.cevap_turu === "secenek",
    )!;
    const dogruMetin = secenekliSoru.secenekler!.find(
      (s) => s.harf === secenekliSoru.dogru_cevap,
    )!.metin;

    const { container } = render(
      <main>
        <div data-testid="ipucu-alani">
          <p>{`Doğru yanıt ${dogruMetin} kelimesidir.`}</p>
        </div>
      </main>,
    );

    expect(() =>
      tumAdimSizintisiniDenetle(container, secenekliSoru, "negatif-secenek-metin"),
    ).toThrow();
  });
});
