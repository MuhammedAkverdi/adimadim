export interface SoruZorlanmaSatiri {
  readonly soruNo: number;
  readonly konu: string;
  readonly kendiCozduYuzde: number;
  readonly ipucuAldiYuzde: number;
  readonly velisiyleBakacakYuzde: number;
}

export interface OrnekSinifVerisi {
  readonly sinifAdi: string;
  readonly sinifKodu: string;
  readonly ogrenciSayisi: number;
  readonly odevBasligi: string;
  readonly paylasimYolu: string;
  readonly oneriMetni: string;
  readonly sorular: readonly SoruZorlanmaSatiri[];
}

export const ORNEK_SINIF: OrnekSinifVerisi = {
  sinifAdi: "3-B (örnek)",
  sinifKodu: "3B",
  ogrenciSayisi: 28,
  odevBasligi: "Haftalık Matematik ve Türkçe Karma Çalışma (örnek veri)",
  paylasimYolu: "/veli?sinif=3B",
  oneriMetni:
    "En çok ipucu istenen soru: 4. soru — yarın tahtada birlikte çözmeyi deneyin",
  sorular: [
    {
      soruNo: 1,
      konu: "Toplama ile problem kurma",
      kendiCozduYuzde: 80,
      ipucuAldiYuzde: 15,
      velisiyleBakacakYuzde: 5,
    },
    {
      soruNo: 2,
      konu: "İki basamaklı çıkarma",
      kendiCozduYuzde: 70,
      ipucuAldiYuzde: 20,
      velisiyleBakacakYuzde: 10,
    },
    {
      soruNo: 3,
      konu: "Çarpma tablosu alıştırması",
      kendiCozduYuzde: 65,
      ipucuAldiYuzde: 25,
      velisiyleBakacakYuzde: 10,
    },
    {
      soruNo: 4,
      konu: "İki adımlı metin problemi",
      kendiCozduYuzde: 30,
      ipucuAldiYuzde: 50,
      velisiyleBakacakYuzde: 20,
    },
    {
      soruNo: 5,
      konu: "Okuduğunu anlama (ana fikir)",
      kendiCozduYuzde: 75,
      ipucuAldiYuzde: 20,
      velisiyleBakacakYuzde: 5,
    },
    {
      soruNo: 6,
      konu: "Sözcük anlamı ve cümle kurma",
      kendiCozduYuzde: 85,
      ipucuAldiYuzde: 10,
      velisiyleBakacakYuzde: 5,
    },
  ],
};
