import { describe, expect, it } from "vitest";
import fenFixture from "../fixtures/fen-canlilar.json";
import sosyalFixture from "../fixtures/sosyal-trafik.json";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula, odevSemasi } from "@/lib/schema";
import type { Odev } from "@/lib/types";

function klonla<T>(veri: T): T {
  return JSON.parse(JSON.stringify(veri)) as T;
}

function sizintiYokDogrula(odev: Odev) {
  for (const soru of odev.sorular) {
    const yasakli: string[] = [];
    if (soru.dogru_cevap) {
      yasakli.push(soru.dogru_cevap);
      const dogruSecenek = soru.secenekler?.find(
        (s) => s.harf === soru.dogru_cevap
      );
      if (dogruSecenek) {
        yasakli.push(dogruSecenek.metin);
      }
    }
    if (soru.kabul_edilen_cevaplar) {
      yasakli.push(...soru.kabul_edilen_cevaplar);
    }

    for (const adim of soru.mikro_adimlar) {
      for (const deger of yasakli) {
        expect(cevabiIceriyorMu(adim.yonerge, deger)).toBe(false);
        for (const ipucu of adim.sokratik_ipuclari) {
          expect(cevabiIceriyorMu(ipucu, deger)).toBe(false);
        }
      }
    }
  }
}

describe("Fen ve Sosyal demo fixture doğrulamaları", () => {
  it("fen-canlilar.json odevSemasi'ndan geçer, beklenen 5 soru yapısını taşır ve cevap sızdırmaz", () => {
    const sonuc = odevSemasi.safeParse(fenFixture);
    expect(sonuc.success).toBe(true);
    if (!sonuc.success) return;

    const odev = sonuc.data;
    expect(odev.ders).toBe("fen");
    expect(odev.sorular).toHaveLength(5);

    const coktanSecmeli = odev.sorular.filter((s) => s.tur === "coktan_secmeli");
    expect(coktanSecmeli).toHaveLength(3);
    const dogruYanlis = coktanSecmeli.filter(
      (s) =>
        s.secenekler?.length === 2 &&
        s.secenekler[0]?.metin === "Doğru" &&
        s.secenekler[1]?.metin === "Yanlış"
    );
    expect(dogruYanlis).toHaveLength(1);
    expect(odev.sorular.filter((s) => s.tur === "bosluk_doldurma")).toHaveLength(1);
    const acikUclu = odev.sorular.filter((s) => s.tur === "acik_uclu");
    expect(acikUclu).toHaveLength(1);
    expect(acikUclu[0]?.kontrol).toBe("kendin_isaretle");

    sizintiYokDogrula(odev);
  });

  it("sosyal-trafik.json odevSemasi'ndan geçer, beklenen 5 soru yapısını taşır ve cevap sızdırmaz", () => {
    const sonuc = odevSemasi.safeParse(sosyalFixture);
    expect(sonuc.success).toBe(true);
    if (!sonuc.success) return;

    const odev = sonuc.data;
    expect(odev.ders).toBe("sosyal");
    expect(odev.sorular).toHaveLength(5);

    const coktanSecmeli = odev.sorular.filter((s) => s.tur === "coktan_secmeli");
    expect(coktanSecmeli).toHaveLength(3);
    const dogruYanlis = coktanSecmeli.filter(
      (s) =>
        s.secenekler?.length === 2 &&
        s.secenekler[0]?.metin === "Doğru" &&
        s.secenekler[1]?.metin === "Yanlış"
    );
    expect(dogruYanlis).toHaveLength(1);
    expect(odev.sorular.filter((s) => s.tur === "bosluk_doldurma")).toHaveLength(1);
    const acikUclu = odev.sorular.filter((s) => s.tur === "acik_uclu");
    expect(acikUclu).toHaveLength(1);
    expect(acikUclu[0]?.kontrol).toBe("kendin_isaretle");

    sizintiYokDogrula(odev);
  });

  it("negatif: doğru-yanlış sorusunun ipucu doğru seçeneğin metnini içerirse reddedilir", () => {
    const bozukFen = klonla(fenFixture);
    bozukFen.sorular[2].mikro_adimlar[0].sokratik_ipuclari[0] =
      "Bu bilgi kesinlikle doğru görünüyor, değil mi?";
    expect(odevDogrula(bozukFen).ok).toBe(false);

    const bozukSosyal = klonla(sosyalFixture);
    bozukSosyal.sorular[2].mikro_adimlar[0].sokratik_ipuclari[0] =
      "Koridorda koşmak yanlış bir davranıştır.";
    expect(odevDogrula(bozukSosyal).ok).toBe(false);
  });
});
