import { geminiIstemciOlustur } from "@/lib/ai/gemini";
import {
  DESTEKLENEN_MIME_TIPLERI,
  MAKS_GORSEL_BOYUTU,
} from "@/lib/ai/parse";
import {
  DEFTER_ZAMAN_ASIMI_MS,
  defterKontrol,
  defterSonucuHttpDurumu,
  defterSonucuSemasi,
  defterSoruSemasi,
  defterYanitiSemasi,
  type DefterSonucu,
  type DefterYaniti,
} from "@/lib/ai/defter";

const DEMO_DEFTER_YANITI: DefterYaniti = {
  durum: "hata_bulundu",
  adim_aciklamasi: "Onlar basamağını toplarken eldeyi eklemeyi atlamışsın.",
  sokratik_soru:
    "Birler basamağından gelen eldeyi onlar basamağına eklersek ne değişir?",
  tesvik: "Harika gidiyorsun, bu adıma tekrar bakalım!",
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

  const dosya = form.get("gorsel");
  if (!dosyaBenzeriMi(dosya)) {
    return gecersizIstek("Lütfen bir defter fotoğrafı seç.");
  }

  if (dosya.size <= 0) {
    return gecersizIstek(
      "Fotoğraf dosyası boş görünüyor. Tekrar çeker misin?"
    );
  }

  if (
    !DESTEKLENEN_MIME_TIPLERI.includes(
      dosya.type as (typeof DESTEKLENEN_MIME_TIPLERI)[number]
    )
  ) {
    return gecersizIstek(
      "Yalnızca JPG, PNG veya WEBP fotoğraf yükleyebilirsin."
    );
  }

  if (dosya.size > MAKS_GORSEL_BOYUTU) {
    return gecersizIstek(
      "Fotoğraf 6 MB'tan küçük olmalı. Biraz daha küçük bir fotoğraf seçebilir misin?"
    );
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
    const demoDogrulama = defterYanitiSemasi.safeParse(DEMO_DEFTER_YANITI);
    if (!demoDogrulama.success) {
      console.error("[api/defter] hata: gecersiz_cikti");
      return jsonYanit(
        {
          tamam: false,
          kod: "gecersiz_cikti",
          mesaj:
            "Çözümünü şu an inceleyemedik. Fotoğrafı biraz daha net çekip tekrar dener misin?",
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

  const gorsel = new Uint8Array(await dosya.arrayBuffer());
  const sonuc = await defterKontrol(
    {
      gorsel,
      mimeTipi: dosya.type,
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
