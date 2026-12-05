import { describe, expect, it, vi } from "vitest";
import {
  ICGORU_SICAKLIK,
  ICGORU_SISTEM_TALIMATI,
  ICGORU_ZAMAN_ASIMI_MS,
  icgoruIstekSemasi,
  icgoruUret,
  icgoruYanitiSemasi,
  yasakliTibbiDilVarMi,
  type IcgoruModelGirdisi,
} from "@/lib/ai/icgoru";
import {
  icgoruGirdisiCikar,
  icgoruOturumOzetiCikar,
  type IcgoruOturumOzeti,
} from "@/lib/session/ozet";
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
    expect(ilk.odevBasligi).toBe((matematikFixture as Odev).baslik);
    expect(ilk.zorSorular).toHaveLength(1);
    expect(ilk.zorSorular?.[0].length).toBeLessThanOrEqual(120);
    expect("id" in ilk).toBe(false);
    expect("olaylar" in ilk).toBe(false);
  });

  it("başlık ve en çok zorlanılan en fazla 2 soru gövdesini ekler; 3. soruyu eklemez", () => {
    const uzunBaslik = "Bölme İşlemi " + "X".repeat(90);
    const odev: Odev = {
      ...(matematikFixture as Odev),
      baslik: uzunBaslik,
    };
    const baz = new Date(2026, 11, 5, 10, 0, 0).getTime();
    const oturum: Oturum = {
      id: "oturum-3-zor",
      ders: "matematik",
      baslangic: baz,
      olaylar: [
        { tip: "kart_basladi", soru_id: "mat-bolme-1", zaman: baz + 1_000 },
        { tip: "ipucu_acildi", soru_id: "mat-bolme-1", seviye: 1, zaman: baz + 2_000 },
        { tip: "cevap_verildi", soru_id: "mat-bolme-1", dogru: true, zaman: baz + 3_000 },
        { tip: "kart_basladi", soru_id: "mat-bolme-2", zaman: baz + 4_000 },
        { tip: "ipucu_acildi", soru_id: "mat-bolme-2", seviye: 1, zaman: baz + 5_000 },
        { tip: "ipucu_acildi", soru_id: "mat-bolme-2", seviye: 2, zaman: baz + 6_000 },
        { tip: "cevap_verildi", soru_id: "mat-bolme-2", dogru: false, zaman: baz + 7_000 },
        { tip: "kart_basladi", soru_id: "mat-bolme-3", zaman: baz + 8_000 },
        { tip: "ipucu_acildi", soru_id: "mat-bolme-3", seviye: 1, zaman: baz + 9_000 },
        { tip: "ipucu_acildi", soru_id: "mat-bolme-3", seviye: 2, zaman: baz + 10_000 },
        { tip: "oturum_bitti", zaman: baz + 11_000 },
      ],
    };

    const ozet = icgoruOturumOzetiCikar(oturum, odev);
    expect(ozet.odevBasligi).toBeDefined();
    expect(ozet.odevBasligi!.length).toBeLessThanOrEqual(80);
    expect(ozet.zorSorular).toEqual([
      (matematikFixture as Odev).sorular[1].govde,
      (matematikFixture as Odev).sorular[2].govde,
    ]);
    expect(ozet.zorSorular).toHaveLength(2);
    expect(ozet.zorSorular).not.toContain((matematikFixture as Odev).sorular[0].govde);
    expect(icgoruIstekSemasi.safeParse({ oturumlar: [ozet] }).success).toBe(true);
  });

  it("ödev bulunamazsa odevBasligi ve zorSorular alanları eklenmez", () => {
    const ozet = icgoruOturumOzetiCikar(ORNEK_OTURUM);
    expect(ozet.odevBasligi).toBeUndefined();
    expect(ozet.zorSorular).toBeUndefined();
    expect("odevBasligi" in ozet).toBe(false);
    expect("zorSorular" in ozet).toBe(false);
    expect(icgoruIstekSemasi.safeParse({ oturumlar: [ozet] }).success).toBe(true);
  });

  it("istek şeması 3 zor soruyu reddeder", () => {
    const gecersiz = {
      oturumlar: [
        {
          ...ORNEK_OZET[0],
          zorSorular: ["Soru 1", "Soru 2", "Soru 3"],
        },
      ],
    };
    expect(icgoruIstekSemasi.safeParse(gecersiz).success).toBe(false);
  });
});

describe("icgoru istem ve kelime sınırı", () => {
  it("sistem talimatı konu, iki adım, malzeme, ekransız, övgü ve teşhis yasağı kurallarını içerir", () => {
    expect(ICGORU_SISTEM_TALIMATI).toContain("odevBasligi");
    expect(ICGORU_SISTEM_TALIMATI).toContain("zorSorular");
    expect(ICGORU_SISTEM_TALIMATI).toContain("2 kısa adımda");
    expect(ICGORU_SISTEM_TALIMATI).toContain("malzeme");
    expect(ICGORU_SISTEM_TALIMATI).toContain("ekransız");
    expect(ICGORU_SISTEM_TALIMATI).toContain("övgü");
    expect(ICGORU_SISTEM_TALIMATI).toContain("teşhis");
    expect(ICGORU_SISTEM_TALIMATI).toContain("40 kelime");
  });

  it("40 kelimelik öneriyi kabul eder, 41 kelimelik öneriyi reddeder", () => {
    const kirkKelime = Array.from({ length: 40 }, (_, i) => `kelime${i + 1}`).join(" ");
    const kirkBirKelime = Array.from({ length: 41 }, (_, i) => `kelime${i + 1}`).join(" ");

    expect(
      icgoruYanitiSemasi.safeParse({
        guclu_yan: "Soruları düzenli çözdü.",
        zorlanilan: "Bölme adımlarında biraz destek aldı.",
        yarin_oneri: kirkKelime,
      }).success,
    ).toBe(true);

    expect(
      icgoruYanitiSemasi.safeParse({
        guclu_yan: "Soruları düzenli çözdü.",
        zorlanilan: "Bölme adımlarında biraz destek aldı.",
        yarin_oneri: kirkBirKelime,
      }).success,
    ).toBe(false);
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
