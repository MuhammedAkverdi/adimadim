import {
  DEMO_ICGORU,
  ICGORU_MAKS_GOVDE_BOYUTU,
  icgoruGeminiIstemciOlustur,
  icgoruIstekSemasi,
  icgoruSonucSemasi,
  icgoruUret,
  icgoruYanitiHttpDurumu,
  type IcgoruSonuc,
} from "@/lib/ai/icgoru";

export const maxDuration = 30;

function jsonYanit(yanit: IcgoruSonuc, durum: number): Response {
  const guvenli = icgoruSonucSemasi.parse(yanit);
  return Response.json(guvenli, { status: durum });
}

function gecersizIstek(mesaj: string, durum = 400): Response {
  return jsonYanit(
    {
      durum: "hata",
      kod: "gecersiz_cikti",
      mesaj,
    },
    durum,
  );
}

export async function POST(request: Request): Promise<Response> {
  const icerikUzunlugu = request.headers.get("content-length");
  if (icerikUzunlugu !== null) {
    const uzunluk = Number(icerikUzunlugu);
    if (Number.isFinite(uzunluk) && uzunluk > ICGORU_MAKS_GOVDE_BOYUTU) {
      return gecersizIstek("İstek boyutu en fazla 16 KB olabilir.", 413);
    }
  }

  let hamMetin: string;
  try {
    hamMetin = await request.text();
  } catch {
    return gecersizIstek("İstek gövdesi okunamadı.");
  }

  if (new TextEncoder().encode(hamMetin).byteLength > ICGORU_MAKS_GOVDE_BOYUTU) {
    return gecersizIstek("İstek boyutu en fazla 16 KB olabilir.", 413);
  }

  let govde: unknown;
  try {
    govde = JSON.parse(hamMetin);
  } catch {
    return gecersizIstek("İstek geçerli JSON biçiminde değil.");
  }

  const dogrulama = icgoruIstekSemasi.safeParse(govde);
  if (!dogrulama.success) {
    return gecersizIstek("Oturum özeti geçerli değil.");
  }

  if (process.env.DEMO_MODE === "true") {
    return jsonYanit(
      {
        durum: "tamam",
        icgoru: DEMO_ICGORU,
      },
      200,
    );
  }

  const yanit = await icgoruUret(dogrulama.data.oturumlar, {
    modelCagir: icgoruGeminiIstemciOlustur(),
  });

  if (yanit.durum === "hata") {
    console.error("[api/icgoru] hata:", yanit.kod);
  }

  return jsonYanit(yanit, icgoruYanitiHttpDurumu(yanit));
}
