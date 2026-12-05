import { describe, expect, it } from "vitest";
import { cocukRotasi, dersEtiketi } from "@/lib/ders";
import type { Ders } from "@/lib/types";

describe("ders.ts — dersEtiketi ve cocukRotasi", () => {
  it("4 ders için doğru Türkçe etiketleri döndürür", () => {
    const beklenen: Record<Ders, string> = {
      matematik: "Matematik",
      turkce: "Türkçe",
      fen: "Fen Bilimleri",
      sosyal: "Sosyal Bilgiler",
    };

    for (const [ders, etiket] of Object.entries(beklenen) as [Ders, string][]) {
      expect(dersEtiketi(ders)).toBe(etiket);
    }
  });

  it("4 ders için doğru çocuk rotalarını döndürür", () => {
    const beklenen: Record<Ders, string> = {
      matematik: "/cocuk/matematik",
      turkce: "/cocuk/turkce",
      fen: "/cocuk/fen",
      sosyal: "/cocuk/sosyal",
    };

    for (const [ders, rota] of Object.entries(beklenen) as [Ders, string][]) {
      expect(cocukRotasi(ders)).toBe(rota);
    }
  });

  it("bilinmeyen ders değeri TypeScript tip hatası verir", () => {
    // @ts-expect-error "hayat" Ders birleşiminde yer almaz
    const gecersizEtiket = dersEtiketi("hayat");
    // @ts-expect-error "hayat" Ders birleşiminde yer almaz
    const gecersizRota = cocukRotasi("hayat");

    expect(gecersizEtiket).toBeUndefined();
    expect(gecersizRota).toBeUndefined();
  });
});
