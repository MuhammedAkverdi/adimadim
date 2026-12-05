import { describe, expect, it } from "vitest";
import matematikFixture from "../fixtures/matematik-bolme.json";
import turkceFixture from "../fixtures/turkce-okuma.json";
import {
  dersSemasi,
  gruplaraBol,
  odevDogrula,
  odevJsonSemasi,
  odevSemasi,
  oturumSemasi,
  parseYanitiSemasi,
} from "@/lib/schema";
import type { Odev, Oturum, ParseYaniti, Soru } from "@/lib/types";

function klonla<T>(veri: T): T {
  return JSON.parse(JSON.stringify(veri)) as T;
}

describe("Demo fixture doğrulamaları", () => {
  it("matematik-bolme.json şemadan hatasız geçer ve işlem cevapları bölme sonucuna eşittir", () => {
    const sonuc = odevDogrula(matematikFixture);
    expect(sonuc.ok).toBe(true);
    if (!sonuc.ok) return;

    const odev: Odev = sonuc.odev;
    expect(odev.ders).toBe("matematik");
    expect(odev.sorular).toHaveLength(6);

    const islemSorulari = odev.sorular.filter((s) => s.tur === "islem");
    expect(islemSorulari).toHaveLength(3);

    for (const soru of islemSorulari) {
      const sayilar = soru.govde.match(/-?\d+/g)?.map(Number) ?? [];
      expect(sayilar).toHaveLength(2);
      const [bolunen, bolen] = sayilar;
      expect(bolunen % bolen).toBe(0);
      expect(bolunen / bolen).toBe(Number(soru.dogru_cevap));
    }
  });

  it("turkce-okuma.json şemadan hatasız geçer ve beklenen soru dağılımını sağlar", () => {
    const sonuc = odevDogrula(turkceFixture);
    expect(sonuc.ok).toBe(true);
    if (!sonuc.ok) return;

    const odev: Odev = sonuc.odev;
    expect(odev.ders).toBe("turkce");
    expect(odev.metin?.cumleler.length).toBeGreaterThanOrEqual(8);
    expect(odev.metin?.cumleler.length).toBeLessThanOrEqual(10);
    expect(
      odev.sorular.filter((s) => s.tur === "okuma_anlama")
    ).toHaveLength(4);
    expect(
      odev.sorular.filter((s) => s.tur === "bosluk_doldurma")
    ).toHaveLength(1);
    expect(
      odev.sorular.filter((s) => s.tur === "coktan_secmeli")
    ).toHaveLength(1);
  });
});

describe("Zorunlu negatif şema ve sızıntı testleri", () => {
  it("ipucu 1 doğru cevabı rakamla içerdiğinde reddeder", () => {
    const bozuk = klonla(matematikFixture);
    bozuk.sorular[0].mikro_adimlar[0].sokratik_ipuclari[0] =
      "Bölme işleminin sonucu 9 olur mu?";
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("ipucu 2 doğru cevabı yazıyla içerdiğinde reddeder", () => {
    const bozuk = klonla(matematikFixture);
    bozuk.sorular[0].mikro_adimlar[0].sokratik_ipuclari[1] =
      "Dörder saydığında dokuz adım çıkıyor.";
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("ipucu 3 nihai doğru cevabı içerdiğinde de reddeder", () => {
    const bozuk = klonla(matematikFixture);
    bozuk.sorular[1].mikro_adimlar[1].sokratik_ipuclari[2] =
      "Sonuç sekiz çıktığına göre defterine yazabilirsin.";
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("ipucu 1 veya 2 o adımın dogru_ara_deger bilgisini içerdiğinde reddeder", () => {
    const bozuk = klonla(matematikFixture);
    // 1. soru 1. adım dogru_ara_deger = "20"
    bozuk.sorular[0].mikro_adimlar[0].sokratik_ipuclari[1] =
      "Beş kere dört yirmi eder, değil mi?";
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("seçenekli soruda ipucu doğru seçeneğin metnini içerdiğinde reddeder", () => {
    const bozuk = klonla(turkceFixture);
    // 6. soru: B -> "bahçe"
    bozuk.sorular[5].mikro_adimlar[0].sokratik_ipuclari[0] =
      "Sözlükte bahçe kelimesi en başta yer alır.";
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("dogru_cevap seçeneklerde olmayan bir harf olduğunda reddeder", () => {
    const bozuk = klonla(matematikFixture);
    const secenekliSoru = bozuk.sorular[3];
    secenekliSoru.secenekler = [
      { harf: "A", metin: "5" },
      { harf: "B", metin: "6" },
    ];
    secenekliSoru.dogru_cevap = "D";
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("kanit_cumle_no metinde var olmayan bir cümle numarası içerdiğinde reddeder", () => {
    const bozuk = klonla(turkceFixture);
    bozuk.sorular[0].kanit_cumle_no = [99];
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("okuma_anlama sorusu varken metin alanı yoksa reddeder", () => {
    const bozuk = klonla(turkceFixture) as Record<string, unknown>;
    delete bozuk.metin;
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("sokratik_ipuclari 0, 1 ve 2 elemanlı olduğunda kabul eder; 4 elemanlı olduğunda reddeder", () => {
    for (const ipuclari of [
      [],
      ["Tek yönlendirici soru?"],
      ["İlk ipucu sorusu?", "İkinci ipucu sorusu?"],
    ]) {
      const gecerli = klonla(matematikFixture);
      gecerli.sorular[0].mikro_adimlar[0].sokratik_ipuclari = ipuclari;
      expect(odevDogrula(gecerli).ok).toBe(true);
    }

    const dortIpuclu = klonla(matematikFixture);
    dortIpuclu.sorular[0].mikro_adimlar[0].sokratik_ipuclari = [
      "İlk ipucu sorusu?",
      "İkinci ipucu sorusu?",
      "Üçüncü ipucu sorusu?",
      "Dördüncü ipucu sorusu?",
    ];
    expect(odevDogrula(dortIpuclu).ok).toBe(false);
  });

  it("dogru_ara_deger yalnız ≥ 2 ipuçlu adımın son ipucunda geçebilir; 1. ipucunda veya tek ipuçlu adımda reddeder", () => {
    // 1. soru 1. adım dogru_ara_deger = "20"
    const ucIpucluSon = klonla(matematikFixture);
    ucIpucluSon.sorular[0].mikro_adimlar[0].sokratik_ipuclari = [
      "Önce kaçar kaçar sayacağımızı düşünelim mi?",
      "Beş adım saydığında nereye ulaşırsın?",
      "Beş kere dört 20 eder; 36'ya varmak için devam et.",
    ];
    expect(odevDogrula(ucIpucluSon).ok).toBe(true);

    const ikiIpucluSon = klonla(matematikFixture);
    ikiIpucluSon.sorular[0].mikro_adimlar[0].sokratik_ipuclari = [
      "Önce beş adım saymayı dener misin?",
      "Beş kere dört 20 eder; kalanını sen tamamla.",
    ];
    expect(odevDogrula(ikiIpucluSon).ok).toBe(true);

    const ilkIpucta = klonla(matematikFixture);
    ilkIpucta.sorular[0].mikro_adimlar[0].sokratik_ipuclari = [
      "Beş kere dört 20 eder.",
      "Şimdi kalanını dörder sayar mısın?",
      "Toplam kaç adım saydığını kontrol et.",
    ];
    expect(odevDogrula(ilkIpucta).ok).toBe(false);

    const tekIpuclu = klonla(matematikFixture);
    tekIpuclu.sorular[0].mikro_adimlar[0].sokratik_ipuclari = [
      "Beş kere dört 20 eder.",
    ];
    expect(odevDogrula(tekIpuclu).ok).toBe(false);
  });

  it("tekrarlanan soru id değerlerini reddeder", () => {
    const bozuk = klonla(matematikFixture);
    bozuk.sorular[1].id = bozuk.sorular[0].id;
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("cevap_turu 'sayi' iken dogru_cevap 'dokuz' olduğunda reddeder", () => {
    const bozuk = klonla(matematikFixture);
    bozuk.sorular[0].dogru_cevap = "dokuz";
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("kontrol 'otomatik' iken dogru_cevap verilmediğinde reddeder", () => {
    const bozuk = klonla(matematikFixture);
    delete (bozuk.sorular[0] as Partial<Soru>).dogru_cevap;
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("surum: 2 verildiğinde reddeder", () => {
    const bozuk = { ...klonla(matematikFixture), surum: 2 };
    const sonuc = odevDogrula(bozuk);
    expect(sonuc.ok).toBe(false);
  });

  it("acik_uclu soru otomatik kontrol olarak işaretlenirse reddeder", () => {
    const bozuk = klonla(turkceFixture);
    bozuk.sorular[0] = {
      id: "acik-1",
      no: 1,
      tur: "acik_uclu",
      govde: "Hikâyenin sonunu kendi cümlelerinle defterine yazar mısın?",
      kontrol: "otomatik",
      cevap_turu: "metin",
      dogru_cevap: "mutlu son",
      mikro_adimlar: [
        {
          yonerge: "Kendi cümleni defterine yaz.",
          sokratik_ipuclari: [
            "Tospik eve döndüğünde neler hissetmiş olabilir?",
            "Ertesi gün arkadaşıyla ne planlamış olabilir?",
            "Cümlenin sonuna nokta koymayı hatırladın mı?",
          ],
        },
      ],
    } as never;
    expect(odevSemasi.safeParse(bozuk).success).toBe(false);
  });

  it("coktan_secmeli ile cevap_turu: 'secenek' eşleşmediğinde reddeder", () => {
    const bozuk = klonla(matematikFixture);
    bozuk.sorular[0].cevap_turu = "secenek";
    expect(odevDogrula(bozuk).ok).toBe(false);
  });

  it("okuma metnindeki cümle numaraları 1'den başlamazsa veya sıralı değilse reddeder", () => {
    const bozuk = klonla(turkceFixture);
    bozuk.metin.cumleler[0].no = 2;
    expect(odevDogrula(bozuk).ok).toBe(false);
  });

  it("dersSemasi matematik, turkce, fen ve sosyal değerlerini kabul eder; 'hayat' ve bilinmeyen dersleri reddeder", () => {
    for (const ders of ["matematik", "turkce", "fen", "sosyal"]) {
      expect(dersSemasi.safeParse(ders).success).toBe(true);
    }
    for (const gecersiz of ["hayat", "hayat_bilgisi", "ingilizce", ""]) {
      expect(dersSemasi.safeParse(gecersiz).success).toBe(false);
    }

    const hayatOdevi = { ...klonla(matematikFixture), ders: "hayat" };
    expect(odevDogrula(hayatOdevi).ok).toBe(false);
  });
});

describe("Yardımcı işlevler, oturum ve API şemaları", () => {
  it("odevDogrula(null) ve odevDogrula('metin') fırlatmadan { ok: false } döndürür", () => {
    const nullSonuc = odevDogrula(null);
    expect(nullSonuc.ok).toBe(false);

    const metinSonuc = odevDogrula("metin");
    expect(metinSonuc.ok).toBe(false);
  });

  it("gruplaraBol 7 elemanı [3, 3, 1] olarak böler, boş listede [] döner, boyut 0'da hata fırlatır", () => {
    const yediEleman = [1, 2, 3, 4, 5, 6, 7];
    const gruplar = gruplaraBol(yediEleman);
    expect(gruplar.map((g) => g.length)).toEqual([3, 3, 1]);
    expect(gruplar).toEqual([[1, 2, 3], [4, 5, 6], [7]]);

    expect(gruplaraBol([])).toEqual([]);
    expect(() => gruplaraBol([1, 2], 0)).toThrow();
    expect(() => gruplaraBol([1, 2], -2)).toThrow();
    expect(() => gruplaraBol([1, 2], 1.5)).toThrow();
  });

  it("odevJsonSemasi geçerli bir JSON Schema nesnesi döndürür", () => {
    const jsonSema = odevJsonSemasi();
    expect(jsonSema.type).toBe("object");
    expect(jsonSema.properties).toBeDefined();
  });

  it("oturumSemasi geçerli olayları kabul eder, geçersiz ipucu seviyesini reddeder", () => {
    const gecerliOturum: Oturum = {
      id: "oturum-1",
      ders: "matematik",
      baslangic: 1733360000000,
      olaylar: [
        { tip: "kart_basladi", soru_id: "mat-bolme-1", zaman: 1733360001000 },
        {
          tip: "ipucu_acildi",
          soru_id: "mat-bolme-1",
          seviye: 2,
          zaman: 1733360005000,
        },
        {
          tip: "cevap_verildi",
          soru_id: "mat-bolme-1",
          dogru: true,
          zaman: 1733360015000,
        },
        { tip: "mola_basladi", zaman: 1733360020000 },
        { tip: "mola_bitti", zaman: 1733360080000 },
        { tip: "oturum_bitti", zaman: 1733360100000 },
      ],
    };
    expect(oturumSemasi.safeParse(gecerliOturum).success).toBe(true);

    const bozukOturum = {
      ...gecerliOturum,
      olaylar: [
        {
          tip: "ipucu_acildi",
          soru_id: "mat-bolme-1",
          seviye: 4,
          zaman: 1733360005000,
        },
      ],
    };
    expect(oturumSemasi.safeParse(bozukOturum).success).toBe(false);
  });

  it("parseYanitiSemasi tamam ve hata durumlarını doğrular, bilinmeyen hata kodunu reddeder", () => {
    const tamamYaniti: ParseYaniti = {
      durum: "tamam",
      odev: odevSemasi.parse(matematikFixture),
    };
    expect(parseYanitiSemasi.safeParse(tamamYaniti).success).toBe(true);

    const hataYaniti: ParseYaniti = {
      durum: "hata",
      kod: "okunamadi",
      mesaj: "Fotoğraf biraz bulanık çıkmış, sayfayı aydınlık bir yerde tekrar çekelim mi?",
    };
    expect(parseYanitiSemasi.safeParse(hataYaniti).success).toBe(true);

    const gecersizHata = {
      durum: "hata",
      kod: "sunucu_coktu",
      mesaj: "Bir sorun oluştu.",
    };
    expect(parseYanitiSemasi.safeParse(gecersizHata).success).toBe(false);
  });

  it("parseYanitiSemasi atlanan_soru_sayisi olmadan ve >= 0 iken kabul eder, -1 iken reddeder", () => {
    const gecerliOdev = odevSemasi.parse(matematikFixture);

    expect(
      parseYanitiSemasi.safeParse({
        durum: "tamam",
        odev: gecerliOdev,
      }).success
    ).toBe(true);

    expect(
      parseYanitiSemasi.safeParse({
        durum: "tamam",
        odev: gecerliOdev,
        atlanan_soru_sayisi: 2,
      }).success
    ).toBe(true);

    expect(
      parseYanitiSemasi.safeParse({
        durum: "tamam",
        odev: gecerliOdev,
        atlanan_soru_sayisi: -1,
      }).success
    ).toBe(false);
  });
});
