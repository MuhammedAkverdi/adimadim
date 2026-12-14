import { geminiIstemciOlustur } from "@/lib/ai/gemini";
import {
  DESTEKLENEN_MIME_TIPLERI,
  MAKS_GORSEL_BOYUTU,
} from "@/lib/ai/parse";
import {
  DEFTER_METIN_ZAMAN_ASIMI_MS,
  DEFTER_ZAMAN_ASIMI_MS,
  defterCevapSemasi,
  defterKontrol,
  defterMetinIstemciOlustur,
  defterSonucuHttpDurumu,
  defterSonucuSemasi,
  defterSoruSemasi,
  defterYanitiSemasi,
  type DefterSonucu,
  type DefterYaniti,
} from "@/lib/ai/defter";

export const maxDuration = 60;

const DEMO_DEFTER_YANITI: DefterYaniti = {
  durum: "hata_bulundu",
  adim_aciklamasi: "Onlar basamağını toplarken eldeyi eklemeyi atlamışsın.",
  sokratik_soru:
    "Birler basamağından gelen eldeyi onlar basamağına eklersek ne değişir?",
  tesvik: "Harika gidiyorsun, bu adıma tekrar bakalım!",
};

const DEMO_METIN_DEFTER_YANITI: DefterYaniti = {
  durum: "tamam",
  adim_aciklamasi: "",
  sokratik_soru: "",
  tesvik: "Harika, cevabını dikkatle yazdın!",
};

function jsonYanit(sonuc: DefterSonucu, durum: number): Response {
  const guvenli = defterSonucuSemasi.parse(sonuc);
  return Response.json(guvenli, { status: durum });
}

function gecersizIstek(mesaj: string): Response {
  return jsonYanit(
    {
      tamam: false,
      kod: "gecersiz_istek",
      mesaj,
    },
    400
  );
}

function dosyaBenzeriMi(deger: FormDataEntryValue | null): deger is File {
  return (
    deger !== null &&
    typeof deger !== "string" &&
    typeof deger.arrayBuffer === "function" &&
    typeof deger.type === "string" &&
    typeof deger.size === "number"
  );
}

export async function POST(request: Request): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return gecersizIstek("Defter fotoğrafı gönderilemedi. Lütfen tekrar dene.");
  }

  const hamGorsel = form.get("gorsel");
  const hamCevap = form.get("cevap");
  const gorselVar = hamGorsel !== null;
  const cevapVar = hamCevap !== null;

  if (gorselVar && cevapVar) {
    return gecersizIstek(
      "Hem fotoğraf hem yazılı cevap birlikte gönderilemez."
    );
  }

  if (!gorselVar && !cevapVar) {
    return gecersizIstek("Lütfen bir defter fotoğrafı seç veya cevabını yaz.");
  }

  let dosya: File | undefined;
  let temizCevap: string | undefined;

  if (gorselVar) {
    if (!dosyaBenzeriMi(hamGorsel)) {
      return gecersizIstek("Lütfen bir defter fotoğrafı seç.");
    }

    if (hamGorsel.size <= 0) {
      return gecersizIstek(
        "Fotoğraf dosyası boş görünüyor. Tekrar çeker misin?"
      );
    }

    if (
      !DESTEKLENEN_MIME_TIPLERI.includes(
        hamGorsel.type as (typeof DESTEKLENEN_MIME_TIPLERI)[number]
      )
    ) {
      return gecersizIstek(
        "Yalnızca JPG, PNG veya WEBP fotoğraf yükleyebilirsin."
      );
    }

    if (hamGorsel.size > MAKS_GORSEL_BOYUTU) {
      return gecersizIstek(
        "Fotoğraf 6 MB'tan küçük olmalı. Biraz daha küçük bir fotoğraf seçebilir misin?"
      );
    }

    dosya = hamGorsel;
  } else {
    if (typeof hamCevap !== "string") {
      return gecersizIstek("Yazılı cevap geçersiz görünüyor.");
    }

    const cevapDogrulama = defterCevapSemasi.safeParse(hamCevap);
    if (!cevapDogrulama.success) {
      return gecersizIstek("Cevabın 1 ile 200 karakter arasında olmalı.");
    }

    temizCevap = cevapDogrulama.data.trim();
  }

  const hamSoru = form.get("soru");
  if (typeof hamSoru !== "string" || hamSoru.trim().length === 0) {
    return gecersizIstek("Soru bilgisi eksik görünüyor.");
  }

  let ayristirilmisSoru: unknown;
  try {
    ayristirilmisSoru = JSON.parse(hamSoru);
  } catch {
    return gecersizIstek("Soru bilgisi okunamadı.");
  }

  const soruDogrulama = defterSoruSemasi.safeParse(ayristirilmisSoru);
  if (!soruDogrulama.success) {
    const yollar = soruDogrulama.error.issues
      .slice(0, 3)
      .map((i) => (i.path.length > 0 ? i.path.join(".") : "(kok)"));
    console.error(`[api/defter] gecersiz_istek yollar=${yollar.join(",")}`);
    return gecersizIstek("Soru bilgisi geçersiz görünüyor.");
  }

  if (process.env.DEMO_MODE === "true") {
    const demoKaynak =
      temizCevap !== undefined ? DEMO_METIN_DEFTER_YANITI : DEMO_DEFTER_YANITI;
    const demoDogrulama = defterYanitiSemasi.safeParse(demoKaynak);
    if (!demoDogrulama.success) {
      console.error("[api/defter] hata: gecersiz_cikti");
      return jsonYanit(
        {
          tamam: false,
          kod: "gecersiz_cikti",
          mesaj:
            temizCevap !== undefined
              ? "Cevabını şu an inceleyemedik. Biraz sonra tekrar dener misin?"
              : "Çözümünü şu an inceleyemedik. Fotoğrafı biraz daha net çekip tekrar dener misin?",
        },
        502
      );
    }

    return jsonYanit(
      {
        tamam: true,
        yanit: demoDogrulama.data,
      },
      200
    );
  }

  const sonuc =
    temizCevap !== undefined
      ? await defterKontrol(
          {
            cevap: temizCevap,
            soru: soruDogrulama.data,
          },
          {
            modelCagir: defterMetinIstemciOlustur({
              zamanAsimiMs: DEFTER_METIN_ZAMAN_ASIMI_MS,
            }),
            zamanAsimiMs: DEFTER_METIN_ZAMAN_ASIMI_MS,
          }
        )
      : await defterKontrol(
          {
            gorsel: new Uint8Array(await dosya!.arrayBuffer()),
            mimeTipi: dosya!.type,
            soru: soruDogrulama.data,
          },
          {
            modelCagir: geminiIstemciOlustur({
              zamanAsimiMs: DEFTER_ZAMAN_ASIMI_MS,
            }),
            zamanAsimiMs: DEFTER_ZAMAN_ASIMI_MS,
          }
        );

  if (!sonuc.tamam) {
    console.error("[api/defter] hata:", sonuc.kod);
  }

  return jsonYanit(sonuc, defterSonucuHttpDurumu(sonuc));
}
