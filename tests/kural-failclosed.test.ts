import { afterEach, describe, expect, it, vi } from "vitest";
import { parseOdev } from "@/lib/ai/parse";
import { cevabiIceriyorMu } from "@/lib/metin";
import { parseYanitiSemasi } from "@/lib/schema";
import type { Odev, ParseYaniti } from "@/lib/types";
import matematikFixture from "../fixtures/matematik-bolme.json";
import turkceFixture from "../fixtures/turkce-okuma.json";

function klonla<T>(veri: T): T {
  return JSON.parse(JSON.stringify(veri)) as T;
}

function yanitGecerliVeCagriSinirli(
  yanit: ParseYaniti,
  modelCagir: ReturnType<typeof vi.fn>,
): void {
  expect(modelCagir.mock.calls.length).toBeLessThanOrEqual(2);
  const dogrulama = parseYanitiSemasi.safeParse(yanit);
  expect(dogrulama.success).toBe(true);
}

function odevdeIpucuSizintisiYok(odev: Odev): void {
  for (const soru of odev.sorular) {
    const yasaklilar: string[] = [];
    if (soru.dogru_cevap) {
      yasaklilar.push(soru.dogru_cevap);
      if (soru.secenekler) {
        const dogruSecenek = soru.secenekler.find(
          (s) => s.harf === soru.dogru_cevap,
        );
        if (dogruSecenek) {
          yasaklilar.push(dogruSecenek.metin);
        }
      }
    }
    if (soru.kabul_edilen_cevaplar) {
      yasaklilar.push(...soru.kabul_edilen_cevaplar);
    }

    for (const adim of soru.mikro_adimlar) {
      for (const yasakli of yasaklilar) {
        expect(
          cevabiIceriyorMu(adim.yonerge, yasakli),
          `${soru.id} yönerge içinde "${yasakli}" sızıntısı var`,
        ).toBe(false);
      }
      if (adim.dogru_ara_deger) {
        expect(
          cevabiIceriyorMu(adim.yonerge, adim.dogru_ara_deger),
          `${soru.id} yönerge ara değeri içeriyor`,
        ).toBe(false);
      }
      const ipucuSayisi = adim.sokratik_ipuclari.length;
      adim.sokratik_ipuclari.forEach((ipucu, idx) => {
        for (const yasakli of yasaklilar) {
          expect(
            cevabiIceriyorMu(ipucu, yasakli),
            `${soru.id} ipucu ${idx + 1} içinde "${yasakli}" sızıntısı var`,
          ).toBe(false);
        }
        const araDegerIzinli = ipucuSayisi >= 2 && idx === ipucuSayisi - 1;
        if (!araDegerIzinli && adim.dogru_ara_deger) {
          expect(
            cevabiIceriyorMu(ipucu, adim.dogru_ara_deger),
            `${soru.id} ipucu ${idx + 1} ara değeri içeriyor`,
          ).toBe(false);
        }
      });
    }
  }
}

const SAHTE_GORSEL = new Uint8Array([1, 2, 3, 4]);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("parseOdev fail-closed kuralları", () => {
  it("(a, e) 3 çağrı asla yapılmaz: bozuk JSON ve şema hatasında çağrı ≤ 2 ve şema geçerli", async () => {
    const bozukCagir = vi.fn().mockResolvedValue("{gecersiz json");
    const yanit1 = await parseOdev(
      { gorsel: SAHTE_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir: bozukCagir },
    );
    expect(bozukCagir).toHaveBeenCalledTimes(2);
    expect(yanit1.durum).toBe("hata");
    if (yanit1.durum === "hata") expect(yanit1.kod).toBe("gecersiz_cikti");
    yanitGecerliVeCagriSinirli(yanit1, bozukCagir);

    // Tüm soruları bozuk çıktı -> 2 denemede biter, 3. çağrı yapılmaz
    const tamamSoruSiz = klonla(matematikFixture) as Record<string, unknown>;
    tamamSoruSiz.baslik = "";
    const semasizCagir = vi
      .fn()
      .mockResolvedValue(JSON.stringify(tamamSoruSiz));
    const yanit2 = await parseOdev(
      { gorsel: SAHTE_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir: semasizCagir },
    );
    expect(semasizCagir).toHaveBeenCalledTimes(2);
    expect(yanit2.durum).toBe("hata");
    if (yanit2.durum === "hata") expect(yanit2.kod).toBe("gecersiz_cikti");
    yanitGecerliVeCagriSinirli(yanit2, semasizCagir);

    // İlk deneme hatalı, 2. deneme geçerli -> tam 2 çağrı
    const kurtarmaCagir = vi
      .fn()
      .mockResolvedValueOnce("gecersiz")
      .mockResolvedValueOnce(JSON.stringify(matematikFixture));
    const yanit3 = await parseOdev(
      { gorsel: SAHTE_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir: kurtarmaCagir },
    );
    expect(kurtarmaCagir).toHaveBeenCalledTimes(2);
    expect(yanit3.durum).toBe("tamam");
    yanitGecerliVeCagriSinirli(yanit3, kurtarmaCagir);

    // Ağ / kota / boş ödev senaryolarında da ≤ 2 çağrı ve geçerli yanıt
    const hataCagir = vi.fn().mockRejectedValue({ status: 429, message: "quota" });
    const yanit4 = await parseOdev(
      { gorsel: SAHTE_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir: hataCagir },
    );
    expect(hataCagir).toHaveBeenCalledTimes(1);
    expect(yanit4.durum).toBe("hata");
    if (yanit4.durum === "hata") expect(yanit4.kod).toBe("kota");
    yanitGecerliVeCagriSinirli(yanit4, hataCagir);
  });

  it("(b, e) ayıklama sonrası dönen ödevde hiçbir ipucu cevabı içermez ve soru atılmaz", async () => {
    const sizintili = klonla(matematikFixture);
    // 6 sorudan 1'inde ipucu cevabı sızdırıyor → ipucu ayıklanır, tüm sorular kalır
    sizintili.sorular[4].mikro_adimlar[0].sokratik_ipuclari[1] =
      "Burada cevap 9 çıkar mı diye düşün.";

    const modelCagir = vi.fn().mockResolvedValue(JSON.stringify(sizintili));
    const yanit = await parseOdev(
      { gorsel: SAHTE_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir },
    );

    expect(modelCagir).toHaveBeenCalledTimes(1);
    yanitGecerliVeCagriSinirli(yanit, modelCagir);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect(yanit.atlanan_soru_sayisi).toBe(0);
      expect(yanit.odev.sorular).toHaveLength(6);
      odevdeIpucuSizintisiYok(yanit.odev);
    }
  });

  it("(b, e) ikinci denemedeki kurtarmada da kalan sorularda sızıntı bulunmaz", async () => {
    const cokHatali = klonla(matematikFixture);
    // İlk denemede 3/6 soru şema hatalı -> 1. denemede kurtarma eşiği geçilmez, yeniden denenir
    cokHatali.sorular[0].govde = "";
    cokHatali.sorular[1].govde = "";
    cokHatali.sorular[2].govde = "";

    const azHatali = klonla(matematikFixture);
    // İkinci denemede 2/6 soru şema hatalı -> kalan 4 * 2 >= 6 olduğu için kurtarılır
    azHatali.sorular[0].govde = "";
    azHatali.sorular[3].govde = "";
    // Kalan sorulardan birinde de sızan ipucu olsun → ayıklanmalı
    azHatali.sorular[4].mikro_adimlar[0].sokratik_ipuclari[0] = "Cevap 9!";

    const modelCagir = vi
      .fn()
      .mockResolvedValueOnce(JSON.stringify(cokHatali))
      .mockResolvedValueOnce(JSON.stringify(azHatali));

    const yanit = await parseOdev(
      { gorsel: SAHTE_GORSEL, mimeTipi: "image/jpeg", ders: "matematik" },
      { modelCagir },
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    yanitGecerliVeCagriSinirli(yanit, modelCagir);
    expect(yanit.durum).toBe("tamam");
    if (yanit.durum === "tamam") {
      expect(yanit.atlanan_soru_sayisi).toBe(2);
      expect(yanit.odev.sorular).toHaveLength(4);
      odevdeIpucuSizintisiYok(yanit.odev);
    }
  });

  it("(c, e) negatif: metin hatası + soru hataları karışıkken kurtarma yapılmaz", async () => {
    const karisikHatali = klonla(turkceFixture);
    // Okuma metni cümle numarası bozuk (sıralı değil) + 1 soruda cevap sızıntısı var
    karisikHatali.metin.cumleler[1].no = 99;
    karisikHatali.sorular[4].mikro_adimlar[0].sokratik_ipuclari[0] =
      "Cevap ke-le-bek olacak.";

    const modelCagir = vi.fn().mockResolvedValue(JSON.stringify(karisikHatali));
    const yanit = await parseOdev(
      { gorsel: SAHTE_GORSEL, mimeTipi: "image/jpeg", ders: "turkce" },
      { modelCagir },
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    yanitGecerliVeCagriSinirli(yanit, modelCagir);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
  });

  it("(c, e) negatif: metin eksik (okuma_anlama varken) + soru hatası karışıkken kurtarma yok", async () => {
    const metinsiz = klonla(turkceFixture) as Record<string, unknown>;
    delete metinsiz.metin;
    const sorular = metinsiz.sorular as Array<Record<string, unknown>>;
    // okuma_anlama sorularının kanıtlarını çıkarıp sadece 1 tanesinde tutalım + bir soruyu bozalım
    sorular[5].dogru_cevap = "";

    const modelCagir = vi.fn().mockResolvedValue(JSON.stringify(metinsiz));
    const yanit = await parseOdev(
      { gorsel: SAHTE_GORSEL, mimeTipi: "image/jpeg", ders: "turkce" },
      { modelCagir },
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    yanitGecerliVeCagriSinirli(yanit, modelCagir);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
  });

  it.each([
    ["boş string", ""],
    ["yalnızca boşluk", "   \n\t  "],
    ["JSON null", "null"],
    ["boş JSON dizisi", "[]"],
    ["nesne içeren JSON dizisi", JSON.stringify([matematikFixture])],
  ])("(d, e) negatif: model %s döndürürse gecersiz_cikti döner", async (_ad, cikti) => {
    const modelCagir = vi.fn().mockResolvedValue(cikti);
    const yanit = await parseOdev(
      { gorsel: SAHTE_GORSEL, mimeTipi: "image/jpeg" },
      { modelCagir },
    );

    expect(modelCagir).toHaveBeenCalledTimes(2);
    yanitGecerliVeCagriSinirli(yanit, modelCagir);
    expect(yanit.durum).toBe("hata");
    if (yanit.durum === "hata") {
      expect(yanit.kod).toBe("gecersiz_cikti");
    }
  });
});
