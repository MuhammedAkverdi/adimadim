import { z } from "zod";
import { cevabiIceriyorMu } from "./metin";

function bosOlmayanMetin(maksUzunluk?: number) {
  const temel = z.string().min(1, "Metin alanı boş olamaz.");
  const sinirli =
    maksUzunluk !== undefined
      ? temel.max(
          maksUzunluk,
          `Metin en fazla ${maksUzunluk} karakter olabilir.`
        )
      : temel;
  return sinirli.refine((deger) => deger.trim().length > 0, {
    message: "Metin yalnızca boşluklardan oluşamaz.",
  });
}

export const dersSemasi = z.enum(["matematik", "turkce", "fen", "sosyal"]);

export const sinifSemasi = z.literal([2, 3, 4]);

export const okumaCumlesiSemasi = z.object({
  no: z.number().int().min(1, "Cümle numarası en az 1 olmalıdır."),
  metin: bosOlmayanMetin(),
});

export const okumaMetniSemasi = z
  .object({
    baslik: bosOlmayanMetin(120).optional(),
    cumleler: z
      .array(okumaCumlesiSemasi)
      .min(1, "Okuma metninde en az 1 cümle bulunmalıdır."),
  })
  .superRefine((okumaMetni, ctx) => {
    const gorulenNolar = new Set<number>();
    okumaMetni.cumleler.forEach((cumle, idx) => {
      if (gorulenNolar.has(cumle.no)) {
        ctx.addIssue({
          code: "custom",
          path: ["cumleler", idx, "no"],
          message: `Tekrarlanan cümle numarası: ${cumle.no}.`,
        });
      }
      gorulenNolar.add(cumle.no);

      const beklenenNo = idx + 1;
      if (cumle.no !== beklenenNo) {
        ctx.addIssue({
          code: "custom",
          path: ["cumleler", idx, "no"],
          message: `Cümle numaraları 1'den başlayarak sıralı gitmelidir (beklenen: ${beklenenNo}, gelen: ${cumle.no}).`,
        });
      }
    });
  });

export const soruTuruSemasi = z.enum([
  "coktan_secmeli",
  "islem",
  "bosluk_doldurma",
  "eslestirme",
  "okuma_anlama",
  "acik_uclu",
]);

export const secenekHarfiSemasi = z.enum(["A", "B", "C", "D"]);

export const secenekSemasi = z.object({
  harf: secenekHarfiSemasi,
  metin: bosOlmayanMetin(),
});

export const tabloSemasi = z.object({
  baslik_satiri: z.boolean().optional(),
  satirlar: z
    .array(
      z
        .array(
          z.string().max(40, "Tablo hücresi en fazla 40 karakter olabilir.")
        )
        .min(1, "Her tablo satırında en az 1 sütun bulunmalıdır.")
        .max(6, "Her tablo satırında en fazla 6 sütun bulunabilir.")
    )
    .min(1, "Tabloda en az 1 satır bulunmalıdır.")
    .max(8, "Tabloda en fazla 8 satır bulunabilir."),
});

const kutuKoordinatSemasi = z
  .number()
  .int("Görsel kutu koordinatı tam sayı olmalıdır.")
  .min(0, "Görsel kutu koordinatı en az 0 olmalıdır.")
  .max(1000, "Görsel kutu koordinatı en fazla 1000 olmalıdır.");

export const gorselKutuSemasi = z
  .object({
    y0: kutuKoordinatSemasi,
    x0: kutuKoordinatSemasi,
    y1: kutuKoordinatSemasi,
    x1: kutuKoordinatSemasi,
  })
  .superRefine((kutu, ctx) => {
    if (kutu.y0 >= kutu.y1) {
      ctx.addIssue({
        code: "custom",
        path: ["y1"],
        message: "Görsel kutu için y0 < y1 olmalıdır.",
      });
    }
    if (kutu.x0 >= kutu.x1) {
      ctx.addIssue({
        code: "custom",
        path: ["x1"],
        message: "Görsel kutu için x0 < x1 olmalıdır.",
      });
    }
  });

export const kontrolTuruSemasi = z.enum(["otomatik", "kendin_isaretle"]);

export const cevapTuruSemasi = z.enum(["sayi", "secenek", "metin"]);

export const mikroAdimSemasi = z
  .object({
    yonerge: bosOlmayanMetin(120),
    sokratik_ipuclari: z
      .array(bosOlmayanMetin(140))
      .max(3, "Her mikro adımda en fazla 3 Sokratik ipucu bulunabilir."),
    dogru_ara_deger: bosOlmayanMetin().optional(),
  })
  .superRefine((adim, ctx) => {
    if (adim.dogru_ara_deger === undefined) return;

    // Yönerge bu adımın doğru ara değerini içeremez
    try {
      if (cevabiIceriyorMu(adim.yonerge, adim.dogru_ara_deger)) {
        ctx.addIssue({
          code: "custom",
          path: ["yonerge"],
          message: "Yönerge bu adımın doğru ara değerini içeremez.",
        });
      }
    } catch {
      ctx.addIssue({
        code: "custom",
        path: ["dogru_ara_deger"],
        message: "Doğru ara değer sızıntı kontrolü için geçerli değil.",
      });
      return;
    }

    // Bir ipucu doğru ara değeri yalnız adımın son ipucuysa ve adımda ≥ 2 ipucu varsa içerebilir
    const ipucuSayisi = adim.sokratik_ipuclari.length;
    for (let ipucuIdx = 0; ipucuIdx < ipucuSayisi; ipucuIdx++) {
      const araDegerIzinli = ipucuSayisi >= 2 && ipucuIdx === ipucuSayisi - 1;
      if (araDegerIzinli) continue;

      const ipucu = adim.sokratik_ipuclari[ipucuIdx];
      if (ipucu === undefined) continue;

      try {
        if (cevabiIceriyorMu(ipucu, adim.dogru_ara_deger)) {
          ctx.addIssue({
            code: "custom",
            path: ["sokratik_ipuclari", ipucuIdx],
            message: `İpucu ${ipucuIdx + 1} bu adımın doğru ara değerini içeremez.`,
          });
        }
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["dogru_ara_deger"],
          message: "Doğru ara değer sızıntı kontrolü için geçerli değil.",
        });
        break;
      }
    }
  });

export const soruSemasi = z
  .object({
    id: bosOlmayanMetin(),
    no: z.number().int().min(1, "Soru numarası en az 1 olmalıdır."),
    tur: soruTuruSemasi,
    govde: bosOlmayanMetin(200),
    orijinal: bosOlmayanMetin().optional(),
    tablo: tabloSemasi.optional(),
    gorsel_kutu: gorselKutuSemasi.optional(),
    secenekler: z.array(secenekSemasi).optional(),
    kontrol: kontrolTuruSemasi,
    cevap_turu: cevapTuruSemasi,
    dogru_cevap: bosOlmayanMetin().optional(),
    kabul_edilen_cevaplar: z.array(bosOlmayanMetin()).optional(),
    kanit_cumle_no: z
      .array(z.number().int().min(1, "Kanıt cümle numarası en az 1 olmalıdır."))
      .optional(),
    mikro_adimlar: z
      .array(mikroAdimSemasi)
      .min(1, "Her soruda en az 1 mikro adım bulunmalıdır.")
      .max(5, "Her soruda en fazla 5 mikro adım bulunabilir."),
  })
  .superRefine((soru, ctx) => {
    // 1. kontrol: "otomatik" ise dogru_cevap zorunlu; acik_uclu her zaman kendin_isaretle
    if (soru.kontrol === "otomatik" && !soru.dogru_cevap) {
      ctx.addIssue({
        code: "custom",
        path: ["dogru_cevap"],
        message: "Otomatik kontrol edilen sorularda dogru_cevap zorunludur.",
      });
    }

    if (soru.tur === "acik_uclu" && soru.kontrol !== "kendin_isaretle") {
      ctx.addIssue({
        code: "custom",
        path: ["kontrol"],
        message:
          "Açık uçlu sorular yalnızca 'kendin_isaretle' ile kontrol edilebilir.",
      });
    }

    // 2. coktan_secmeli <=> cevap_turu: "secenek"
    if (soru.tur === "coktan_secmeli" && soru.cevap_turu !== "secenek") {
      ctx.addIssue({
        code: "custom",
        path: ["cevap_turu"],
        message:
          "Çoktan seçmeli soruların cevap_turu alanı 'secenek' olmalıdır.",
      });
    }

    if (soru.cevap_turu === "secenek" && soru.tur !== "coktan_secmeli") {
      ctx.addIssue({
        code: "custom",
        path: ["tur"],
        message:
          "Cevap türü 'secenek' olan soruların türü 'coktan_secmeli' olmalıdır.",
      });
    }

    // 3. cevap_turu: "sayi" -> dogru_cevap yalnız tam sayı
    if (
      soru.cevap_turu === "sayi" &&
      soru.dogru_cevap !== undefined &&
      !/^-?\d+$/.test(soru.dogru_cevap)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["dogru_cevap"],
        message:
          "Sayı türündeki sorularda dogru_cevap yalnızca tam sayı olmalıdır.",
      });
    }

    // 4. Seçeneklerin benzersizliği ve "secenek" cevap türü kuralları
    if (soru.secenekler) {
      const harfKumesi = new Set<string>();
      soru.secenekler.forEach((secenek, idx) => {
        if (harfKumesi.has(secenek.harf)) {
          ctx.addIssue({
            code: "custom",
            path: ["secenekler", idx, "harf"],
            message: `Seçenek harfleri benzersiz olmalıdır (tekrarlanan: ${secenek.harf}).`,
          });
        }
        harfKumesi.add(secenek.harf);
      });
    }

    if (soru.cevap_turu === "secenek") {
      if (!soru.secenekler || soru.secenekler.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["secenekler"],
          message: "Seçenekli sorularda en az 2 seçenek bulunmalıdır.",
        });
      } else if (
        !soru.dogru_cevap ||
        !soru.secenekler.some((secenek) => secenek.harf === soru.dogru_cevap)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["dogru_cevap"],
          message:
            "Seçenekli sorularda dogru_cevap tanımlı seçenek harflerinden biri olmalıdır.",
        });
      }
    }

    // 5. okuma_anlama -> kanit_cumle_no en az 1 eleman
    if (
      soru.tur === "okuma_anlama" &&
      (!soru.kanit_cumle_no || soru.kanit_cumle_no.length < 1)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["kanit_cumle_no"],
        message:
          "Okuma-anlama sorularında en az 1 kanıt cümle numarası bulunmalıdır.",
      });
    }

    // 6. Sızıntı yasağı: hiçbir yönerge veya ipucu (1–3) sorunun nihai cevabını içeremez
    const yasakliDegerler: string[] = [];
    if (soru.dogru_cevap !== undefined) {
      yasakliDegerler.push(soru.dogru_cevap);
      if (soru.secenekler) {
        const dogruSecenek = soru.secenekler.find(
          (secenek) => secenek.harf === soru.dogru_cevap
        );
        if (dogruSecenek) {
          yasakliDegerler.push(dogruSecenek.metin);
        }
      }
    }
    if (soru.kabul_edilen_cevaplar) {
      for (const kabulEdilen of soru.kabul_edilen_cevaplar) {
        yasakliDegerler.push(kabulEdilen);
      }
    }

    if (yasakliDegerler.length > 0) {
      soru.mikro_adimlar.forEach((adim, adimIdx) => {
        for (const yasakliDeger of yasakliDegerler) {
          try {
            if (cevabiIceriyorMu(adim.yonerge, yasakliDeger)) {
              ctx.addIssue({
                code: "custom",
                path: ["mikro_adimlar", adimIdx, "yonerge"],
                message: "Yönerge sorunun doğru cevabını içeremez.",
              });
              break;
            }
          } catch {
            ctx.addIssue({
              code: "custom",
              path: ["dogru_cevap"],
              message: "Cevap değeri sızıntı kontrolü için geçerli değil.",
            });
            return;
          }
        }

        adim.sokratik_ipuclari.forEach((ipucu, ipucuIdx) => {
          for (const yasakliDeger of yasakliDegerler) {
            try {
              if (cevabiIceriyorMu(ipucu, yasakliDeger)) {
                ctx.addIssue({
                  code: "custom",
                  path: [
                    "mikro_adimlar",
                    adimIdx,
                    "sokratik_ipuclari",
                    ipucuIdx,
                  ],
                  message: `İpucu ${ipucuIdx + 1} sorunun doğru cevabını içeremez.`,
                });
                break;
              }
            } catch {
              ctx.addIssue({
                code: "custom",
                path: ["dogru_cevap"],
                message: "Cevap değeri sızıntı kontrolü için geçerli değil.",
              });
              return;
            }
          }
        });
      });
    }
  });

export const odevSemasi = z
  .object({
    surum: z.literal(1),
    ders: dersSemasi,
    sinif: sinifSemasi.optional(),
    baslik: bosOlmayanMetin(80),
    metin: okumaMetniSemasi.optional(),
    sorular: z
      .array(soruSemasi)
      .min(1, "Ödevde en az 1 soru bulunmalıdır.")
      .max(30, "Ödevde en fazla 30 soru bulunabilir."),
  })
  .superRefine((odev, ctx) => {
    const gorulenSoruIdleri = new Set<string>();
    const okumaAnlamaVar = odev.sorular.some((s) => s.tur === "okuma_anlama");

    if (okumaAnlamaVar && !odev.metin) {
      ctx.addIssue({
        code: "custom",
        path: ["metin"],
        message:
          "Okuma-anlama sorusu bulunan ödevlerde okuma metni zorunludur.",
      });
    }

    const mevcutCumleNolari = new Set<number>(
      odev.metin?.cumleler.map((c) => c.no) ?? []
    );

    odev.sorular.forEach((soru, idx) => {
      if (gorulenSoruIdleri.has(soru.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["sorular", idx, "id"],
          message: `Tekrarlanan soru id değeri: '${soru.id}'. Soru kimlikleri benzersiz olmalıdır.`,
        });
      }
      gorulenSoruIdleri.add(soru.id);

      if (soru.kanit_cumle_no && soru.kanit_cumle_no.length > 0) {
        if (!odev.metin) {
          ctx.addIssue({
            code: "custom",
            path: ["sorular", idx, "kanit_cumle_no"],
            message: "Okuma metni olmadan kanıt cümle numarası verilemez.",
          });
        } else {
          for (const cumleNo of soru.kanit_cumle_no) {
            if (!mevcutCumleNolari.has(cumleNo)) {
              ctx.addIssue({
                code: "custom",
                path: ["sorular", idx, "kanit_cumle_no"],
                message: `Kanıt cümle numarası (${cumleNo}) okuma metnindeki cümleler arasında bulunamadı.`,
              });
            }
          }
        }
      }
    });
  });

const zamanSemasi = z
  .number()
  .int()
  .min(0, "Zaman damgası 0 veya daha büyük bir tam sayı olmalıdır.");

export const ipucuSeviyesiSemasi = z.literal([1, 2, 3]);

export const oturumOlayiSemasi = z.discriminatedUnion("tip", [
  z.object({
    tip: z.literal("kart_basladi"),
    soru_id: bosOlmayanMetin(),
    zaman: zamanSemasi,
  }),
  z.object({
    tip: z.literal("ipucu_acildi"),
    soru_id: bosOlmayanMetin(),
    seviye: ipucuSeviyesiSemasi,
    zaman: zamanSemasi,
  }),
  z.object({
    tip: z.literal("cevap_verildi"),
    soru_id: bosOlmayanMetin(),
    dogru: z.boolean(),
    zaman: zamanSemasi,
  }),
  z.object({
    tip: z.literal("kendin_isaretledi"),
    soru_id: bosOlmayanMetin(),
    zaman: zamanSemasi,
  }),
  z.object({
    tip: z.literal("mola_basladi"),
    zaman: zamanSemasi,
  }),
  z.object({
    tip: z.literal("mola_bitti"),
    zaman: zamanSemasi,
  }),
  z.object({
    tip: z.literal("oturum_bitti"),
    zaman: zamanSemasi,
  }),
]);

export const oturumSemasi = z.object({
  id: bosOlmayanMetin(),
  ders: dersSemasi,
  baslangic: zamanSemasi,
  olaylar: z.array(oturumOlayiSemasi),
});

export const parseHataKoduSemasi = z.enum([
  "okunamadi",
  "odev_degil",
  "gecersiz_cikti",
  "kota",
  "ag",
]);

export const parseYanitiSemasi = z.discriminatedUnion("durum", [
  z.object({
    durum: z.literal("tamam"),
    odev: odevSemasi,
    atlanan_soru_sayisi: z.number().int().min(0).optional(),
  }),
  z.object({
    durum: z.literal("hata"),
    kod: parseHataKoduSemasi,
    mesaj: bosOlmayanMetin(),
  }),
]);

/**
 * Verilen ham veriyi odevSemasi ile doğrular; hiçbir koşulda hata fırlatmaz.
 */
export function odevDogrula(
  veri: unknown
):
  | { ok: true; odev: z.infer<typeof odevSemasi> }
  | { ok: false; hatalar: string[] } {
  try {
    const sonuc = odevSemasi.safeParse(veri);
    if (sonuc.success) {
      return { ok: true, odev: sonuc.data };
    }
    const hatalar = sonuc.error.issues.map((hata) =>
      hata.path.length > 0
        ? `${hata.path.join(".")}: ${hata.message}`
        : hata.message
    );
    return {
      ok: false,
      hatalar:
        hatalar.length > 0 ? hatalar : ["Ödev verisi şema doğrulamasından geçemedi."],
    };
  } catch {
    return {
      ok: false,
      hatalar: ["Ödev verisi doğrulanırken beklenmeyen bir hata oluştu."],
    };
  }
}

/**
 * Uzun alıştırma listelerini varsayılan olarak 3'erli kart gruplarına böler.
 */
export function gruplaraBol<T>(liste: readonly T[], boyut = 3): T[][] {
  if (!Array.isArray(liste)) {
    throw new Error("Liste geçerli bir dizi olmalıdır.");
  }
  if (typeof boyut !== "number" || !Number.isInteger(boyut) || boyut < 1) {
    throw new RangeError("Grup boyutu 1 veya daha büyük bir tam sayı olmalıdır.");
  }

  const gruplar: T[][] = [];
  for (let i = 0; i < liste.length; i += boyut) {
    gruplar.push(liste.slice(i, i + boyut));
  }
  return gruplar;
}

/**
 * Gemini structured output (responseJsonSchema) için Odev JSON Şemasını üretir.
 */
export function odevJsonSemasi(): Record<string, unknown> {
  return z.toJSONSchema(odevSemasi) as Record<string, unknown>;
}
