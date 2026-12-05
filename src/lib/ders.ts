import type { Ders } from "./types";

const DERS_ETIKETLERI: Record<Ders, string> = {
  matematik: "Matematik",
  turkce: "Türkçe",
  fen: "Fen Bilimleri",
  sosyal: "Sosyal Bilgiler",
};

const COCUK_ROTALARI: Record<Ders, string> = {
  matematik: "/cocuk/matematik",
  turkce: "/cocuk/turkce",
  fen: "/cocuk/fen",
  sosyal: "/cocuk/sosyal",
};

export function dersEtiketi(ders: Ders): string {
  return DERS_ETIKETLERI[ders];
}

export function cocukRotasi(ders: Ders): string {
  return COCUK_ROTALARI[ders];
}
