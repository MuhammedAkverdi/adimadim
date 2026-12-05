import { describe, expect, it } from "vitest";
import {
  akisBaslat,
  akisReducer,
  cevapKontrol,
  cevapKontrolDetay,
  turkceHarfsiz,
} from "@/lib/check";
import { cevabiIceriyorMu } from "@/lib/metin";
import { odevDogrula } from "@/lib/schema";
import type { Soru } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";

const demoSonuc = odevDogrula(demoMatematikJson);
if (!demoSonuc.ok) {
  throw new Error("Demo matematik fixture geçersiz.");
}
const DEMO_ODEV = demoSonuc.odev;

const SAYI_SORUSU: Soru = DEMO_ODEV.sorular[0]; // 36 ÷ 4 = ?, dogru_cevap: "9"
const SECENEK_SORUSU: Soru = DEMO_ODEV.sorular[3]; // dogru_cevap: "B"

const METIN_SORUSU: Soru = {
  id: "metin-1",
  no: 1,
  tur: "bosluk_doldurma",
  govde: "Bahçeyi sulamak için kullandığımız aracın adı nedir?",
  kontrol: "otomatik",
  cevap_turu: "metin",
  dogru_cevap: "kova",
  kabul_edilen_cevaplar: ["sulama kabı", "su kabı"],
  mikro_adimlar: [
    {
      yonerge: "Soruyu dikkatle oku ve defterine cevabı yaz.",
      sokratik_ipuclari: [
        "Çiçeklere su vermek için eline ne alırsın?",
        "Bahçede suyu taşımaya yarayan bir eşya düşün.",
        "Suyu içine doldurup toprağa döktüğümüz araç hangisidir?",
      ],
    },
  ],
};

const KENDIN_ISARETLE_SORUSU: Soru = {
  id: "acik-1",
  no: 1,
  tur: "acik_uclu",
  govde: "Defterine 3 eşit grup çiz ve her grupta 4 yıldız olsun.",
  kontrol: "kendin_isaretle",
  cevap_turu: "metin",
  mikro_adimlar: [
    {
      yonerge: "Defterine üç yuvarlak çiz.",
      sokratik_ipuclari: [
        "Kaç tane grup çizmemiz gerekiyor?",
        "Her grubun içine eşit sayıda yıldız koymalısın.",
        "Üç yuvarlağın her birine dörder yıldız çizdin mi?",
      ],
    },
  ],
};

describe("cevapKontrol", () => {
  it("sayı sorularında boşluk kırpar, baştaki sıfırı kabul eder ve hatalı/geçersiz girdileri ayırır", () => {
    expect(cevapKontrol(SAYI_SORUSU, " 9 ")).toBe("dogru");
    expect(cevapKontrol(SAYI_SORUSU, "09")).toBe("dogru");
    expect(cevapKontrol(SAYI_SORUSU, "8")).toBe("yanlis");
    expect(cevapKontrol(SAYI_SORUSU, "dokuz")).toBe("gecersiz");
    expect(cevapKontrol(SAYI_SORUSU, "")).toBe("gecersiz");
    expect(cevapKontrol(SAYI_SORUSU, "   ")).toBe("gecersiz");
    expect(cevapKontrol(SAYI_SORUSU, "9.5")).toBe("gecersiz");
  });

  it("negatif tam sayıları destekler", () => {
    const negatifSoru: Soru = {
      ...SAYI_SORUSU,
      dogru_cevap: "-5",
    };
    expect(cevapKontrol(negatifSoru, " -5 ")).toBe("dogru");
    expect(cevapKontrol(negatifSoru, "5")).toBe("yanlis");
    expect(cevapKontrol(negatifSoru, "-")).toBe("gecersiz");
  });

  it("seçenek sorularında A-D büyük/küçük harf duyarsız çalışır, diğerlerini geçersiz sayar", () => {
    expect(cevapKontrol(SECENEK_SORUSU, "b")).toBe("dogru");
    expect(cevapKontrol(SECENEK_SORUSU, " B ")).toBe("dogru");
    expect(cevapKontrol(SECENEK_SORUSU, "a")).toBe("yanlis");
    expect(cevapKontrol(SECENEK_SORUSU, "E")).toBe("gecersiz");
    expect(cevapKontrol(SECENEK_SORUSU, "")).toBe("gecersiz");
    expect(cevapKontrol(SECENEK_SORUSU, "AB")).toBe("gecersiz");
  });

  it("metin sorularında normalizeTr ve Türkçe harf toleransı ile doğru cevap ve kabul listesini eşleştirir", () => {
    expect(cevapKontrol(METIN_SORUSU, "Sulama Kabı")).toBe("dogru");
    expect(cevapKontrol(METIN_SORUSU, "  sulama   kabi! ")).toBe("dogru");
    expect(cevapKontrol(METIN_SORUSU, "KOVA")).toBe("dogru");
    expect(cevapKontrol(METIN_SORUSU, "hortum")).toBe("yanlis");
    expect(cevapKontrol(METIN_SORUSU, "   ")).toBe("gecersiz");
  });

  it("kendin_isaretle sorusunda gecersiz döner", () => {
    expect(cevapKontrol(KENDIN_ISARETLE_SORUSU, "yaptım")).toBe("gecersiz");
  });
});

describe("turkceHarfsiz ve cevapKontrolDetay", () => {
  const SICAK_SOGUK_SORUSU: Soru = {
    ...METIN_SORUSU,
    id: "metin-sicak-soguk",
    govde: "Zıt anlamlı iki sözcük yaz.",
    dogru_cevap: "  sıcak soğuk  ",
    kabul_edilen_cevaplar: ["sıcak"],
  };

  it("turkceHarfsiz tüm Türkçe ve şapkalı harfleri ASCII karşılığına çevirir", () => {
    expect(turkceHarfsiz("Iğdır Üşür Öç Âlî Û")).toBe("igdir usur oc ali u");
    expect(turkceHarfsiz("Sıcak Soğuk!")).toBe("sicak soguk");
  });

  it("Türkçe harfsiz eşleşmede dogru ve kırpılmış orijinal dogruYazilis döner", () => {
    expect(cevapKontrolDetay(SICAK_SOGUK_SORUSU, "sicak soguk")).toEqual({
      sonuc: "dogru",
      dogruYazilis: "sıcak soğuk",
    });
    expect(cevapKontrol(SICAK_SOGUK_SORUSU, "sicak soguk")).toBe("dogru");
    expect(cevapKontrolDetay(SICAK_SOGUK_SORUSU, "SICAK")).toEqual({
      sonuc: "dogru",
    });
    expect(cevapKontrolDetay(SICAK_SOGUK_SORUSU, "SİCAK")).toEqual({
      sonuc: "dogru",
      dogruYazilis: "sıcak",
    });
    expect(cevapKontrolDetay(METIN_SORUSU, "  sulama   kabi! ")).toEqual({
      sonuc: "dogru",
      dogruYazilis: "sulama kabı",
    });
  });

  it("birebir doğru eşleşmede dogruYazilis dönmez (negatif)", () => {
    const detay = cevapKontrolDetay(SICAK_SOGUK_SORUSU, "sıcak soğuk");
    expect(detay).toEqual({ sonuc: "dogru" });
    expect(detay.dogruYazilis).toBeUndefined();
  });

  it("yazım hatası veya farklı kelime sırası kabul edilmez (negatif)", () => {
    expect(cevapKontrolDetay(SICAK_SOGUK_SORUSU, "sicek")).toEqual({
      sonuc: "yanlis",
    });
    expect(cevapKontrolDetay(SICAK_SOGUK_SORUSU, "soguk sicak")).toEqual({
      sonuc: "yanlis",
    });
  });

  it("sayı ve seçenek dalları eskisi gibi çalışır ve dogruYazilis üretmez (regresyon)", () => {
    expect(cevapKontrolDetay(SAYI_SORUSU, "9")).toEqual({ sonuc: "dogru" });
    expect(cevapKontrolDetay(SAYI_SORUSU, "8")).toEqual({ sonuc: "yanlis" });
    expect(cevapKontrolDetay(SAYI_SORUSU, "dokuz")).toEqual({
      sonuc: "gecersiz",
    });
    expect(cevapKontrolDetay(SECENEK_SORUSU, "b")).toEqual({ sonuc: "dogru" });
    expect(cevapKontrolDetay(SECENEK_SORUSU, "a")).toEqual({ sonuc: "yanlis" });
    expect(cevapKontrolDetay(SECENEK_SORUSU, "E")).toEqual({
      sonuc: "gecersiz",
    });
  });
});

describe("akisReducer", () => {
  it("3 yanlıştan sonra durum cevabı içermez, veli notu çıkar ve sonraki kart mümkün olur", () => {
    let durum = akisBaslat(DEMO_ODEV.sorular);
    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "yanlis" });
    expect(durum.yanlisSayisi).toBe(1);
    expect(durum.sonrakiMumkun).toBe(false);

    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "yanlis" });
    expect(durum.yanlisSayisi).toBe(2);
    expect(durum.sonrakiMumkun).toBe(false);

    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "yanlis" });
    expect(durum.yanlisSayisi).toBe(3);
    expect(durum.sonrakiMumkun).toBe(true);
    expect(durum.asama).toBe("kart");
    expect(durum.geriBildirimMesaji).toContain("velinle birlikte");
    expect(
      cevabiIceriyorMu(
        JSON.stringify(durum),
        SAYI_SORUSU.dogru_cevap ?? "9",
      ),
    ).toBe(false);

    durum = akisReducer(durum, { tip: "SONRAKI_KART" });
    expect(durum.soruIndeks).toBe(1);
    expect(durum.asama).toBe("kart");
    expect(durum.yanlisSayisi).toBe(0);
  });

  it("geçersiz cevap yanlış sayısını artırmaz", () => {
    let durum = akisBaslat(DEMO_ODEV.sorular);
    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "gecersiz" });
    expect(durum.yanlisSayisi).toBe(0);
    expect(durum.asama).toBe("kart");
  });

  it("ipucu 1 -> 2 -> 3 ilerler, 4. kez istenince seviye 3'te kalır", () => {
    let durum = akisBaslat(DEMO_ODEV.sorular);
    durum = akisReducer(durum, { tip: "IPUCU_ISTE" });
    expect(durum.asama).toBe("ipucu");
    expect(durum.ipucuSeviyesi).toBe(1);

    durum = akisReducer(durum, { tip: "IPUCU_ISTE" });
    expect(durum.ipucuSeviyesi).toBe(2);

    durum = akisReducer(durum, { tip: "IPUCU_ISTE" });
    expect(durum.ipucuSeviyesi).toBe(3);

    durum = akisReducer(durum, { tip: "IPUCU_ISTE" });
    expect(durum.ipucuSeviyesi).toBe(3);
    expect(durum.toplamIpucuSayisi).toBe(3);
  });

  it("mikro adımlar sırayla ilerler ve ipucu seviyesini sıfırlar", () => {
    let durum = akisBaslat(DEMO_ODEV.sorular);
    expect(durum.mikroAdimIndeks).toBe(0);
    durum = akisReducer(durum, { tip: "IPUCU_ISTE" });
    expect(durum.ipucuSeviyesi).toBe(1);

    durum = akisReducer(durum, { tip: "MIKRO_ADIM_ILERLE" });
    expect(durum.mikroAdimIndeks).toBe(1);
    expect(durum.ipucuSeviyesi).toBe(0);
    expect(durum.asama).toBe("kart");

    // Son mikro adımdan daha ileri gitmez
    durum = akisReducer(durum, { tip: "MIKRO_ADIM_ILERLE" });
    expect(durum.mikroAdimIndeks).toBe(1);
  });

  it("her 3 karttan sonra mola, son kartta bitti aşamasına geçer", () => {
    let durum = akisBaslat(DEMO_ODEV.sorular); // 6 soru -> 3 + 3

    // 1. kart
    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "dogru" });
    durum = akisReducer(durum, { tip: "SONRAKI_KART" });
    expect(durum.asama).toBe("kart");
    expect(durum.soruIndeks).toBe(1);

    // 2. kart
    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "dogru" });
    durum = akisReducer(durum, { tip: "SONRAKI_KART" });
    expect(durum.asama).toBe("kart");
    expect(durum.soruIndeks).toBe(2);

    // 3. kart -> mola
    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "dogru" });
    durum = akisReducer(durum, { tip: "SONRAKI_KART" });
    expect(durum.asama).toBe("mola");
    expect(durum.toplamMolaSayisi).toBe(1);

    // Mola bitince 4. kart (indeks 3)
    durum = akisReducer(durum, { tip: "MOLA_BITIR" });
    expect(durum.asama).toBe("kart");
    expect(durum.soruIndeks).toBe(3);

    // 4., 5., 6. kartlar -> bitti
    for (let i = 0; i < 3; i++) {
      durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "dogru" });
      durum = akisReducer(durum, { tip: "SONRAKI_KART" });
    }
    expect(durum.asama).toBe("bitti");
    expect(durum.tamamlananSoruSayisi).toBe(6);
  });

  it("KARTA_GIT ileri ve geri doğru indekse gider, grup bilgisini günceller ve mola tetiklemez", () => {
    let durum = akisBaslat(DEMO_ODEV.sorular); // 6 soru -> 3 + 3
    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "yanlis" });
    durum = akisReducer(durum, { tip: "IPUCU_ISTE" });

    // 1. karttan (indeks 0) 4. karta (indeks 3, 2. grup) atla -> mola tetiklemez, temiz başlar
    durum = akisReducer(durum, { tip: "KARTA_GIT", indeks: 3 });
    expect(durum.soruIndeks).toBe(3);
    expect(durum.grupIndeks).toBe(1);
    expect(durum.grupIciIndeks).toBe(0);
    expect(durum.asama).toBe("kart");
    expect(durum.ipucuSeviyesi).toBe(0);
    expect(durum.yanlisSayisi).toBe(0);
    expect(durum.toplamMolaSayisi).toBe(0);
    expect(durum.tamamlananSoruSayisi).toBe(0);

    // Geri dön (indeks 2, 1. grup sonu)
    durum = akisReducer(durum, { tip: "KARTA_GIT", indeks: 2 });
    expect(durum.soruIndeks).toBe(2);
    expect(durum.grupIndeks).toBe(0);
    expect(durum.grupIciIndeks).toBe(2);
    expect(durum.asama).toBe("kart");
    expect(durum.toplamMolaSayisi).toBe(0);
  });

  it("KARTA_GIT mola ve bitti aşamalarında durumu değiştirmez (negatif)", () => {
    let durum = akisBaslat(DEMO_ODEV.sorular);
    durum = akisReducer(durum, { tip: "MOLA_ISTE" });
    expect(durum.asama).toBe("mola");
    const molaSonrasi = akisReducer(durum, { tip: "KARTA_GIT", indeks: 2 });
    expect(molaSonrasi).toBe(durum);

    // Son karta atlayıp bitir
    durum = akisReducer(durum, { tip: "MOLA_BITIR" });
    durum = akisReducer(durum, { tip: "KARTA_GIT", indeks: DEMO_ODEV.sorular.length - 1 });
    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "dogru" });
    durum = akisReducer(durum, { tip: "SONRAKI_KART" });
    expect(durum.asama).toBe("bitti");
    const bittiSonrasi = akisReducer(durum, { tip: "KARTA_GIT", indeks: 0 });
    expect(bittiSonrasi).toBe(durum);
  });

  it("KARTA_GIT aralık dışı, NaN, ondalıklı veya aynı indekste durumu değiştirmez (negatif)", () => {
    const baslangic = akisBaslat(DEMO_ODEV.sorular);
    expect(akisReducer(baslangic, { tip: "KARTA_GIT", indeks: -1 })).toBe(baslangic);
    expect(akisReducer(baslangic, { tip: "KARTA_GIT", indeks: DEMO_ODEV.sorular.length })).toBe(baslangic);
    expect(akisReducer(baslangic, { tip: "KARTA_GIT", indeks: Number.NaN })).toBe(baslangic);
    expect(akisReducer(baslangic, { tip: "KARTA_GIT", indeks: 1.5 })).toBe(baslangic);
    expect(akisReducer(baslangic, { tip: "KARTA_GIT", indeks: 0 })).toBe(baslangic);
  });

  it("geri dönüp aynı kartı tekrar çözmek tamamlananSoruSayisi değerini iki kez artırmaz (negatif)", () => {
    let durum = akisBaslat(DEMO_ODEV.sorular);
    // 1. kartı çöz
    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "dogru" });
    expect(durum.tamamlananSoruSayisi).toBe(1);
    expect(durum.cozulenSoruIndeksleri).toEqual([0]);

    // 2. karta git, sonra 1. karta geri dön ve tekrar çöz
    durum = akisReducer(durum, { tip: "KARTA_GIT", indeks: 1 });
    durum = akisReducer(durum, { tip: "KARTA_GIT", indeks: 0 });
    durum = akisReducer(durum, { tip: "CEVAP_SONUCU", sonuc: "dogru" });
    expect(durum.tamamlananSoruSayisi).toBe(1);
    expect(durum.cozulenSoruIndeksleri).toEqual([0]);

    // KENDIN_ISARETLE ile aynı kart tekrar işaretlenirse yine artmaz
    durum = akisReducer(durum, { tip: "KARTA_GIT", indeks: 1 });
    durum = akisReducer(durum, { tip: "KARTA_GIT", indeks: 0 });
    durum = akisReducer(durum, { tip: "KENDIN_ISARETLE" });
    expect(durum.tamamlananSoruSayisi).toBe(1);
  });
});
