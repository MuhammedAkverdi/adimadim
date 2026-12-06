import type { Metadata } from "next";
import { cookies } from "next/headers";
import { FiyatlarIcerik } from "@/components/parent";
import { VELI_CEREZ_ADI, veliCereziGecerliMi } from "@/lib/veliGiris";

export const instant = false;

export const metadata: Metadata = {
  title: "Fiyatlar — AdımAdım",
  description:
    "AdımAdım Ücretsiz, Aile (299 TL/ay) ve Aile Yıllık (2.590 TL/yıl) planları.",
};

export default async function FiyatlarSayfasi() {
  const cerezler = await cookies();
  const cerez = cerezler.get(VELI_CEREZ_ADI)?.value;
  const veliGirisli = veliCereziGecerliMi(cerez);

  return <FiyatlarIcerik veliGirisli={veliGirisli} />;
}
