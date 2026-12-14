import {
  MAKS_SES_GOVDE_BAYT,
  SES_HATA_MESAJLARI,
  geminiSesIstemciOlustur,
  sesGirdisiSemasi,
  sesUret,
  sesYanitiHttpDurumu,
  type SesHataKodu,
} from "@/lib/ai/ses";

export const maxDuration = 30;

const ONBELLEK_BASLIGI = "private, max-age=86400";

function hataYaniti(kod: SesHataKodu, mesaj?: string): Response {
  const govde = {
    tamam: false as const,
    kod,
    mesaj: mesaj ?? SES_HATA_MESAJLARI[kod],
  };
  return Response.json(govde, { status: sesYanitiHttpDurumu(govde) });
}

export async function POST(request: Request): Promise<Response> {
  const icerikUzunlugu = request.headers.get("content-length");
  if (icerikUzunlugu !== null) {
    const uzunlukSayisi = Number(icerikUzunlugu);
    if (
      Number.isFinite(uzunlukSayisi) &&
      uzunlukSayisi > MAKS_SES_GOVDE_BAYT
    ) {
      return hataYaniti("gecersiz_istek", "İstek gövdesi çok büyük.");
    }
  }

  let hamGovde: string;
  try {
    hamGovde = await request.text();
  } catch {
    return hataYaniti("gecersiz_istek", "İstek okunamadı.");
  }

  if (Buffer.byteLength(hamGovde, "utf8") > MAKS_SES_GOVDE_BAYT) {
    return hataYaniti("gecersiz_istek", "İstek gövdesi çok büyük.");
  }

  let ayristirilmis: unknown;
  try {
    ayristirilmis = JSON.parse(hamGovde);
  } catch {
    return hataYaniti(
      "gecersiz_istek",
      "Geçerli bir JSON gövdesi gönderilmelidir."
    );
  }

  const dogrulama = sesGirdisiSemasi.safeParse(ayristirilmis);
  if (!dogrulama.success) {
    return hataYaniti("gecersiz_istek");
  }

  if (process.env.DEMO_MODE === "true") {
    return new Response(null, { status: 204 });
  }

  const sonuc = await sesUret(dogrulama.data, {
    modelCagir: geminiSesIstemciOlustur(),
  });

  if (!sonuc.tamam) {
    console.error("[api/ses] hata:", sonuc.kod);
    return hataYaniti(sonuc.kod, sonuc.mesaj);
  }

  return new Response(Buffer.from(sonuc.wav), {
    status: 200,
    headers: {
      "Content-Type": sonuc.mimeTipi,
      "Cache-Control": ONBELLEK_BASLIGI,
    },
  });
}
