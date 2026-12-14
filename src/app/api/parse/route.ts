import { odevDogrula, parseYanitiSemasi } from "@/lib/schema";
import type { ParseYaniti } from "@/lib/types";
import { geminiIstemciOlustur } from "@/lib/ai/gemini";
import type { DersTercihi } from "@/lib/ai/istem";
import {
  DESTEKLENEN_MIME_TIPLERI,
  HATA_MESAJLARI,
  MAKS_GORSEL_BOYUTU,
  parseOdev,
  parseYanitiHttpDurumu,
} from "@/lib/ai/parse";
import matematikFixture from "../../../../fixtures/matematik-bolme.json";
import turkceFixture from "../../../../fixtures/turkce-okuma.json";

export const maxDuration = 120;

function jsonYanit(yanit: ParseYaniti, durum: number): Response {
  const guvenli = parseYanitiSemasi.parse(yanit);
  return Response.json(guvenli, { status: durum });
}

function gecersizIstek(mesaj: string): Response {
  return jsonYanit(
    {
      durum: "hata",
      kod: "okunamadi",
      mesaj,
    },
    400
  );
}

function dersTercihiniOku(deger: FormDataEntryValue | null): DersTercihi {
  if (deger === "matematik" || deger === "turkce" || deger === "otomatik") {
    return deger;
  }
  return "otomatik";
}

function dosyaBenzeriMi(
  deger: FormDataEntryValue | null
): deger is File {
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
    return gecersizIstek("Fotoğraf gönderilemedi. Lütfen tekrar dene.");
  }

  const foto = form.get("foto");
  if (!dosyaBenzeriMi(foto)) {
    return gecersizIstek("Lütfen bir ödev fotoğrafı seç.");
  }

  if (foto.size <= 0) {
    return gecersizIstek("Fotoğraf dosyası boş görünüyor. Tekrar çeker misin?");
  }

  if (
    !DESTEKLENEN_MIME_TIPLERI.includes(
      foto.type as (typeof DESTEKLENEN_MIME_TIPLERI)[number]
    )
  ) {
    return gecersizIstek("Yalnızca JPG, PNG veya WEBP fotoğraf yükleyebilirsin.");
  }

  if (foto.size > MAKS_GORSEL_BOYUTU) {
    return gecersizIstek(
      "Fotoğraf 6 MB'tan küçük olmalı. Biraz daha küçük bir fotoğraf seçebilir misin?"
    );
  }

  const ders = dersTercihiniOku(form.get("ders"));

  if (process.env.DEMO_MODE === "true") {
    const hamFixture = ders === "turkce" ? turkceFixture : matematikFixture;
    const dogrulama = odevDogrula(hamFixture);
    if (!dogrulama.ok) {
      console.error("[api/parse] hata: gecersiz_cikti");
      return jsonYanit(
        {
          durum: "hata",
          kod: "gecersiz_cikti",
          mesaj: HATA_MESAJLARI.gecersiz_cikti,
        },
        422
      );
    }

    return jsonYanit(
      {
        durum: "tamam",
        odev: dogrulama.odev,
      },
      200
    );
  }

  const gorsel = new Uint8Array(await foto.arrayBuffer());
  const yanit = await parseOdev(
    {
      gorsel,
      mimeTipi: foto.type,
      ders,
    },
    {
      modelCagir: geminiIstemciOlustur(),
    }
  );

  if (yanit.durum === "hata") {
    console.error("[api/parse] hata:", yanit.kod);
  }

  return jsonYanit(yanit, parseYanitiHttpDurumu(yanit));
}
