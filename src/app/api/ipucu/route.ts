import { SABIT_UZUNTU_YANITI, mesajSiniflandir } from "@/lib/ai/guvenlik";
import {
  DEMO_IPUCU_YANITI,
  IPUCU_HATA_MESAJLARI,
  MAKS_IPUCU_GOVDE_BAYT,
  canliIpucu,
  canliIpucuGirdisiSemasi,
  geminiMetinIstemciOlustur,
  guvenlikOlayiniLogla,
  ipucuYanitiHttpDurumu,
  type CanliIpucuSonucu,
} from "@/lib/ai/ipucu";

export const maxDuration = 30;

function jsonYanit(sonuc: CanliIpucuSonucu): Response {
  return Response.json(sonuc, { status: ipucuYanitiHttpDurumu(sonuc) });
}

function gecersizIstekYaniti(mesaj?: string): Response {
  return jsonYanit({
    tamam: false,
    kod: "gecersiz_istek",
    mesaj: mesaj ?? IPUCU_HATA_MESAJLARI.gecersiz_istek,
  });
}

export async function POST(request: Request): Promise<Response> {
  const icerikUzunlugu = request.headers.get("content-length");
  if (icerikUzunlugu !== null) {
    const uzunlukSayisi = Number(icerikUzunlugu);
    if (Number.isFinite(uzunlukSayisi) && uzunlukSayisi > MAKS_IPUCU_GOVDE_BAYT) {
      return gecersizIstekYaniti("İstek gövdesi çok büyük.");
    }
  }

  let hamGovde: string;
  try {
    hamGovde = await request.text();
  } catch {
    return gecersizIstekYaniti("İstek okunamadı.");
  }

  if (Buffer.byteLength(hamGovde, "utf8") > MAKS_IPUCU_GOVDE_BAYT) {
    return gecersizIstekYaniti("İstek gövdesi çok büyük.");
  }

  let ayristirilmis: unknown;
  try {
    ayristirilmis = JSON.parse(hamGovde);
  } catch {
    return gecersizIstekYaniti("Geçerli bir JSON gövdesi gönderilmelidir.");
  }

  const dogrulama = canliIpucuGirdisiSemasi.safeParse(ayristirilmis);
  if (!dogrulama.success) {
    return gecersizIstekYaniti();
  }

  const cocugunAnlattigi = dogrulama.data.cocugunAnlattigi?.trim() ?? "";
  if (
    cocugunAnlattigi.length > 0 &&
    mesajSiniflandir(cocugunAnlattigi) === "uzuntu"
  ) {
    guvenlikOlayiniLogla("uzuntu");
    return jsonYanit({
      tamam: true,
      yanit: SABIT_UZUNTU_YANITI,
      yonlendirme: "veli",
    });
  }

  if (process.env.DEMO_MODE === "true") {
    return jsonYanit({
      tamam: true,
      yanit: DEMO_IPUCU_YANITI.yanit,
      yanilgi_turu: DEMO_IPUCU_YANITI.yanilgi_turu,
    });
  }

  const sonuc = await canliIpucu(dogrulama.data, {
    modelCagir: geminiMetinIstemciOlustur(),
  });

  if (!sonuc.tamam) {
    console.error("[api/ipucu] hata:", sonuc.kod);
  }

  return jsonYanit(sonuc);
}
