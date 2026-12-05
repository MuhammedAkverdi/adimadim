import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AKTIF_OTURUM_ANAHTARI,
  aktifOturum,
  olayEkle,
  oturumBaslat,
  oturumlariOku,
  oturumuBitir,
  OTURUMLAR_ANAHTARI,
} from "@/lib/session/oturum";
import { BOS_OZET, oturumSayilari, ozetCikar } from "@/lib/session/ozet";
import type { Oturum, OturumOlayi } from "@/lib/types";

const DK = 60_000;

beforeEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

const OLAYLAR: OturumOlayi[] = [
  { tip: "kart_basladi", soru_id: "a", zaman: 0 },
  { tip: "cevap_verildi", soru_id: "a", dogru: true, zaman: DK },
  { tip: "kart_basladi", soru_id: "b", zaman: DK },
  { tip: "ipucu_acildi", soru_id: "b", seviye: 1, zaman: 2 * DK },
  { tip: "ipucu_acildi", soru_id: "b", seviye: 2, zaman: 2 * DK },
  { tip: "ipucu_acildi", soru_id: "b", seviye: 3, zaman: 2 * DK },
  { tip: "cevap_verildi", soru_id: "b", dogru: true, zaman: 3 * DK },
  { tip: "mola_basladi", zaman: 3 * DK },
  { tip: "mola_bitti", zaman: 5 * DK },
  { tip: "kart_basladi", soru_id: "c", zaman: 5 * DK },
  { tip: "cevap_verildi", soru_id: "c", dogru: false, zaman: 6 * DK },
  { tip: "cevap_verildi", soru_id: "c", dogru: true, zaman: 7 * DK },
  { tip: "kart_basladi", soru_id: "d", zaman: 7 * DK },
  { tip: "cevap_verildi", soru_id: "d", dogru: false, zaman: 16 * DK },
  { tip: "oturum_bitti", zaman: 16 * DK },
];

const OTURUM: Oturum = { id: "o1", ders: "turkce", baslangic: 0, olaylar: OLAYLAR };

describe("oturum modülü", () => {
  it("başlatır, olay ekler, bitirince geçmişe taşır", () => {
    oturumBaslat("turkce", 1000);
    expect(olayEkle({ tip: "kart_basladi", soru_id: "a", zaman: 1001 })).toBe(true);
    expect(aktifOturum()?.olaylar).toHaveLength(1);
    oturumuBitir(2000);
    expect(aktifOturum()).toBeNull();
    expect(oturumlariOku()[0].olaylar.at(-1)).toEqual({ tip: "oturum_bitti", zaman: 2000 });
  });

  it("bozuk JSON ve şemaya uymayan kayıt çökertmez", () => {
    window.localStorage.setItem(AKTIF_OTURUM_ANAHTARI, "{bozuk");
    window.localStorage.setItem(OTURUMLAR_ANAHTARI, "[1, {\"id\": 5}]");
    expect(aktifOturum()).toBeNull();
    expect(oturumlariOku()).toEqual([]);
    expect(olayEkle({ tip: "mola_basladi", zaman: 1 })).toBe(false);
    expect(oturumuBitir(2)).toBeNull();
    oturumBaslat("turkce", 3);
    expect(aktifOturum()?.olaylar).toEqual([]);
  });

  it("setItem fırlatırsa bellekte devam eder", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("kota");
    });
    oturumBaslat("turkce", 1);
    expect(olayEkle({ tip: "mola_basladi", zaman: 2 })).toBe(true);
    expect(aktifOturum()?.olaylar).toHaveLength(1);
    oturumuBitir(3);
    expect(aktifOturum()).toBeNull();
    expect(oturumlariOku()).toHaveLength(1);

    // Depolama düzelince bellek yedeği bırakılır.
    vi.restoreAllMocks();
    oturumBaslat("turkce", 4);
    oturumuBitir(5);
    expect(window.localStorage.getItem(OTURUMLAR_ANAHTARI)).not.toBeNull();
  });

  it("31. oturumda liste 30'da kalır, en yeni başta", () => {
    for (let i = 1; i <= 31; i++) {
      oturumBaslat("turkce", i);
      oturumuBitir(i);
    }
    const liste = oturumlariOku();
    expect(liste).toHaveLength(30);
    expect(liste[0].baslangic).toBe(31);
    expect(liste[29].baslangic).toBe(2);
  });

  it("şemaya uymayan olay yazılmaz", () => {
    oturumBaslat("turkce", 1);
    const kotuOlaylar = [
      { tip: "ipucu_acildi", soru_id: "a", seviye: 4, zaman: 2 },
      { tip: "bilinmeyen", zaman: 2 },
      { tip: "cevap_verildi", soru_id: "", dogru: true, zaman: 2 },
    ];
    for (const olay of kotuOlaylar) {
      expect(olayEkle(olay as unknown as OturumOlayi)).toBe(false);
    }
    expect(aktifOturum()?.olaylar).toEqual([]);
  });

  it("yarım kalan çalışma yeni oturum açılınca kaybolmaz; boş olan arşivlenmez", () => {
    oturumBaslat("turkce", 1);
    olayEkle({ tip: "kart_basladi", soru_id: "a", zaman: 1 });
    oturumBaslat("turkce", 2);
    expect(oturumlariOku()).toEqual([]);
    olayEkle({ tip: "cevap_verildi", soru_id: "a", dogru: true, zaman: 3 });
    oturumBaslat("turkce", 4);
    expect(oturumlariOku().map((o) => o.baslangic)).toEqual([2]);
  });
});

describe("özet", () => {
  it("sayıları olaylardan hesaplar", () => {
    expect(oturumSayilari(OTURUM)).toEqual({
      soru: 4,
      dogru: 3,
      kendiBasina: 2,
      enCokIpucu: { soruNo: 2, adet: 3 },
      dakika: 14,
      mola: 1,
    });
    expect(ozetCikar(OTURUM)).toEqual([
      "Bugün 4 sorudan 2'sini kendi başına çözdü.",
      "En çok ipucu istediği soru: 2. soru (3 ipucu).",
      "Toplam 14 dakika çalıştı, 1 mola verdi.",
    ]);
  });

  it("başka güne ait oturumda 'Bugün' demez", () => {
    expect(ozetCikar(OTURUM, undefined, 3 * 24 * 60 * DK)[0]).toMatch(/^Bu çalışmada/);
  });

  it("boş veya yalnız bitiş olaylı oturumda tek 'Henüz' satırı", () => {
    expect(ozetCikar(null)).toEqual([BOS_OZET]);
    expect(ozetCikar({ ...OTURUM, olaylar: [] })).toEqual([BOS_OZET]);
    expect(ozetCikar({ ...OTURUM, olaylar: [{ tip: "oturum_bitti", zaman: 1 }] })).toEqual([
      BOS_OZET,
    ]);
  });

  it("hiç doğru ve ipucu yoksa da 3 satır; teşhis dili yok", () => {
    const bos = ozetCikar({ ...OTURUM, olaylar: [OLAYLAR[0]] });
    expect(bos).toHaveLength(3);
    for (const satir of [...bos, ...ozetCikar(OTURUM)]) {
      expect(satir.toLocaleLowerCase("tr-TR")).not.toMatch(/dehb|dikkat eksikliği|teşhis|tedavi/);
    }
  });
});
