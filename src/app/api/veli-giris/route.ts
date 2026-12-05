import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  VELI_CEREZ_ADI,
  VELI_CEREZ_DEGERI,
  VELI_CEREZ_SURESI_SN,
  veliBilgisiDogrula,
} from "@/lib/veliGiris";

const girisIstekSemasi = z.object({
  kullanici: z.string(),
  sifre: z.string(),
});

/** Demo veli kilidi: giriş yapar ve httpOnly çerez yazar. */
export async function POST(request: NextRequest) {
  let hamVeri: unknown;
  try {
    hamVeri = await request.json();
  } catch {
    return NextResponse.json(
      { durum: "hata", mesaj: "Geçersiz istek gövdesi." },
      { status: 400 },
    );
  }

  const dogrulama = girisIstekSemasi.safeParse(hamVeri);
  if (!dogrulama.success) {
    return NextResponse.json(
      { durum: "hata", mesaj: "Kullanıcı adı ve şifre metin olmalıdır." },
      { status: 400 },
    );
  }

  const gecerli = veliBilgisiDogrula(
    dogrulama.data.kullanici,
    dogrulama.data.sifre,
  );

  if (!gecerli) {
    return NextResponse.json(
      { durum: "hata", mesaj: "Kullanıcı adı veya şifre hatalı." },
      { status: 401 },
    );
  }

  const yanit = NextResponse.json({ durum: "tamam" }, { status: 200 });
  yanit.cookies.set({
    name: VELI_CEREZ_ADI,
    value: VELI_CEREZ_DEGERI,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: VELI_CEREZ_SURESI_SN,
  });
  return yanit;
}

/** Demo veli kilidi: oturum çerezini siler. */
export async function DELETE() {
  const yanit = NextResponse.json({ durum: "tamam" }, { status: 200 });
  yanit.cookies.set({
    name: VELI_CEREZ_ADI,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return yanit;
}
