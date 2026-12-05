import { z } from "zod";
import {
  cevapTuruSemasi,
  dersSemasi,
  ipucuSeviyesiSemasi,
  kontrolTuruSemasi,
  mikroAdimSemasi,
  odevSemasi,
  okumaCumlesiSemasi,
  okumaMetniSemasi,
  oturumOlayiSemasi,
  oturumSemasi,
  parseHataKoduSemasi,
  parseYanitiSemasi,
  secenekHarfiSemasi,
  secenekSemasi,
  sinifSemasi,
  soruSemasi,
  soruTuruSemasi,
} from "./schema";

export type Ders = z.infer<typeof dersSemasi>;
export type Sinif = z.infer<typeof sinifSemasi>;
export type OkumaCumlesi = z.infer<typeof okumaCumlesiSemasi>;
export type OkumaMetni = z.infer<typeof okumaMetniSemasi>;
export type SoruTuru = z.infer<typeof soruTuruSemasi>;
export type SecenekHarfi = z.infer<typeof secenekHarfiSemasi>;
export type Secenek = z.infer<typeof secenekSemasi>;
export type KontrolTuru = z.infer<typeof kontrolTuruSemasi>;
export type CevapTuru = z.infer<typeof cevapTuruSemasi>;
export type MikroAdim = z.infer<typeof mikroAdimSemasi>;
export type Soru = z.infer<typeof soruSemasi>;
export type Odev = z.infer<typeof odevSemasi>;
export type IpucuSeviyesi = z.infer<typeof ipucuSeviyesiSemasi>;
export type OturumOlayi = z.infer<typeof oturumOlayiSemasi>;
export type Oturum = z.infer<typeof oturumSemasi>;
export type ParseHataKodu = z.infer<typeof parseHataKoduSemasi>;
export type ParseYaniti = z.infer<typeof parseYanitiSemasi>;
