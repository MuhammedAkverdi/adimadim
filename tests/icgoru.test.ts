import { describe, expect, it, vi } from "vitest";
import {
  ICGORU_SICAKLIK,
  ICGORU_ZAMAN_ASIMI_MS,
  icgoruIstekSemasi,
  icgoruUret,
  yasakliTibbiDilVarMi,
  type IcgoruModelGirdisi,
} from "@/lib/ai/icgoru";
import { icgoruGirdisiCikar, type IcgoruOturumOzeti } from "@/lib/session/ozet";
import type { Odev, Oturum } from "@/lib/types";
import matematikFixture from "../fixtures/matematik-bolme.json";

const ORNEK_OTURUM: Oturum = {
  id: "oturum-gizli-id-42",
  ders: "matematik",
  baslangic: new Date(2026, 11, 4, 15, 30, 0).getTime(),
  olaylar: [
    { tip: "kart_basladi", soru_id: "mat-bolme-1", zaman: new Date(2026, 11, 4, 15, 30, 5).getTime() },
    { tip: "cevap_verildi", soru_id: "mat-bolme-1", dogru: true, zaman: new Date(2026, 11, 4, 15, 32, 0).getTime() },
    { tip: "kart_basladi", soru_id: "mat-bolme-2", zaman: new Date(2026, 11, 4, 15, 32, 10).getTime() },
    { tip: "ipucu_acildi", soru_id: "mat-bolme-2", seviye: 1, zaman: new Date(2026, 11, 4, 15, 33, 0).getTime() },
    { tip: "ipucu_acildi", soru_id: "mat-bolme-2", seviye: 2, zaman: new Date(2026, 11, 4, 15, 34, 0).getTime() },
    { tip: "mola_basladi", zaman: new Date(2026, 11, 4, 15, 34, 30).getTime() },
    { tip: "mola_bitti", zaman: new Date(2026, 11, 4, 15, 36, 30).getTime() },
    { tip: "cevap_verildi", soru_id: "mat-bolme-2", dogru: true, zaman: new Date(2026, 11, 4, 15, 38, 0).getTime() },
    { tip: "oturum_bitti", zaman: new Date(2026, 11, 4, 15, 38, 10).getTime() },
  ],
};

const ORNEK_OZET: IcgoruOturumOzeti[] = [
  {
    ders: "matematik",
    tarih: "2026-12-04",
    soruSayisi: 6,
    kendiCozdugu: 4,
    ipucuSayisi: 2,
    enCokIpucuSorusu: "48 elmayı 4 sepete eşit paylaştırırsak her sepette kaç elma olur?",
    sureDakika: 8,
    molaSayisi: 1,
  },
];

const GECERLI_YANIT = JSON.stringify({
  guclu_yan: "Bölme sorularının çoğunu kendi başına ve sakin bir tempoyla tamamladı.",
  zorlanilan: "İki basamaklı paylaştırma sorularında ilk adımı kurarken biraz desteğe ihtiyaç duydu.",
  yarin_oneri:
    "Yarın masada beş dakika boyunca mandalina dilimlerini tabaklara eşit bölüştürme oyunu oynayabilirsiniz.",
});

describe("icgoruGirdisiCikar", () => {
  it("en fazla 10 oturumu kişisel veri ve ham olay listesi olmadan özetler", () => {
    const uzunGovde = "A".repeat(160);
    const odev: Odev = {
      ...(matematikFixture as Odev),
      sorular: (matematikFixture as Odev).sorular.map((s) =>
        s.id === "mat-bolme-2" ? { ...s, govde: uzunGovde } : s,
      ),
    };

    const oturumlar: Oturum[] = Array.from({ length: 12 }, (_, idx) => ({
      ...ORNEK_OTURUM,
      id: `oturum-${idx}`,
      baslangic: ORNEK_OTURUM.baslangic + idx * 86_400_000,
    }));

    const sonuc = icgoruGirdisiCikar(oturumlar, () => odev);
    expect(sonuc).toHaveLength(10);
    expect(icgoruIstekSemasi.safeParse({ oturumlar: sonuc }).success).toBe(true);

    const ilk = sonuc[0];
    expect(ilk.tarih).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(ilk.soruSayisi).toBe(6);
    expect(ilk.kendiCozdugu).toBe(1);
    expect(ilk.ipucuSayisi).toBe(2);
    expect(ilk.molaSayisi).toBe(1);
    expect(ilk.enCokIpucuSorusu?.length).toBeLessThanOrEqual(120);
    expect("id" in ilk).toBe(false);
    expect("olaylar" in ilk).toBe(false);
  });
});

describe("icgoruUret", () => {
  it("geçerli yanıtta tamam döner ve istemde ham olay listesi/kişisel veri bulunmaz", async () => {
    const cagirilanlar: IcgoruModelGirdisi[] = [];
    const modelCagir = vi.fn(async (girdi: IcgoruModelGirdisi) => {
      cagirilanlar.push(girdi);
      return GECERLI_YANIT;
    });

    const ozet = icgoruGirdisiCikar([ORNEK_OTURUM], () => matematikFixture as Odev);
    const sonuc = await icgoruUret(ozet, { modelCagir });

    expect(sonuc.durum).toBe("tamam");
    if (sonuc.durum === "tamam") {
      expect(sonuc.icgoru.guclu_yan).toContain("kendi başına");
      expect(sonuc.icgoru.yarin_oneri).toContain("beş dakika");
    }

    expect(modelCagir).toHaveBeenCalledTimes(1);
    const cagri = cagirilanlar[0];
    expect(cagri.sicaklik).toBe(ICGORU_SICAKLIK);
    expect(cagri.zamanAsimiMs).toBe(ICGORU_ZAMAN_ASIMI_MS);
    expect(cagri.kullaniciIstemi).not.toContain("oturum-gizli-id-42");
    expect(cagri.kullaniciIstemi).not.toContain("kart_basladi");
    expect(cagri.kullaniciIstemi).not.toContain("cevap_verildi");
    expect(cagri.kullaniciIstemi).not.toContain("olaylar");
  });

  it("yanıtta teşhis veya tedavi geçerse bir kez tekrar dener ve gecersiz_cikti döner", async () => {
    const modelCagir = vi
      .fn<Parameters<typeof icgoruUret>[1]["modelCagir"]>()
      .mockResolvedValueOnce(
        JSON.stringify({
          guclu_yan: "Soruları düzenli çözüyor.",
          zorlanilan: "Bu durum bir teşhis gerektiriyor olabilir.",
          yarin_oneri: "Yarın beş dakika birlikte kağıt üzerinde basit toplama oyunu oynayın.",
        }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          guclu_yan: "Soruları düzenli çözüyor.",
          zorlanilan: "Dikkat konusunda tedavi desteği gerekebilir.",
          yarin_oneri: "Yarın beş dakika birlikte kağıt üzerinde basit toplama oyunu oynayın.",
        }),
      );

    const sonuc = await icgoruUret(ORNEK_OZET, { modelCagir });

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(sonuc.durum).toBe("hata");
    if (sonuc.durum === "hata") {
      expect(sonuc.kod).toBe("gecersiz_cikti");
    }
  });

  it("yasaklı tıbbi kelimeleri Türkçe büyük/küçük harfle yakalar", () => {
    expect(yasakliTibbiDilVarMi("Bu bir TEŞHİS değildir")).toBe(true);
    expect(yasakliTibbiDilVarMi("tedavi planı")).toBe(true);
    expect(yasakliTibbiDilVarMi("hastalık belirtisi")).toBe(true);
    expect(yasakliTibbiDilVarMi("bozukluğu var")).toBe(true);
    expect(yasakliTibbiDilVarMi("DEHB şüphesi")).toBe(true);
    expect(yasakliTibbiDilVarMi("Sakin bir tempoda ilerliyor.")).toBe(false);
  });

  it("iki kez geçersiz JSON gelirse 2 çağrı sonunda gecersiz_cikti döner", async () => {
    const modelCagir = vi
      .fn<Parameters<typeof icgoruUret>[1]["modelCagir"]>()
      .mockResolvedValueOnce("bu json değil")
      .mockResolvedValueOnce("{eksik");

    const sonuc = await icgoruUret(ORNEK_OZET, { modelCagir });

    expect(modelCagir).toHaveBeenCalledTimes(2);
    expect(sonuc.durum).toBe("hata");
    if (sonuc.durum === "hata") {
      expect(sonuc.kod).toBe("gecersiz_cikti");
    }
  });

  it("kota hatasında (429) kota kodu döner ve tekrar çağırmaz", async () => {
    const modelCagir = vi
      .fn<Parameters<typeof icgoruUret>[1]["modelCagir"]>()
      .mockRejectedValueOnce({ status: 429, message: "RESOURCE_EXHAUSTED" });

    const sonuc = await icgoruUret(ORNEK_OZET, { modelCagir });

    expect(modelCagir).toHaveBeenCalledTimes(1);
    expect(sonuc.durum).toBe("hata");
    if (sonuc.durum === "hata") {
      expect(sonuc.kod).toBe("kota");
    }
  });
});
