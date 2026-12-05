import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { VELI_CEREZ_ADI, veliCereziGecerliMi } from "@/lib/veliGiris";

export const instant = false;

const IZINLI_SONRA_YOLLARI: ReadonlySet<string> = new Set(["/veli", "/ozet"]);

function yolAdiniAl(deger: string): string | null {
  const kirpilmis = deger.trim();
  if (!kirpilmis.startsWith("/") || kirpilmis.startsWith("//")) {
    return null;
  }
  const yol = kirpilmis.split(/[?#]/, 1)[0];
  return IZINLI_SONRA_YOLLARI.has(yol) ? yol : null;
}

function yonlendirmeYolunuAl(basliklar: Headers): string {
  const adaylar = [
    basliklar.get("x-pathname"),
    basliklar.get("x-invoke-path"),
    basliklar.get("next-url"),
    basliklar.get("x-matched-path"),
  ];

  for (const aday of adaylar) {
    if (!aday) continue;
    const yol = yolAdiniAl(aday);
    if (yol) return yol;
  }

  return "/veli";
}

/** Sunucu tarafı ikinci veli kilidi kontrolü: /veli ve /ozet dinamik işlenir. */
export default async function VeliLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cerezler = await cookies();
  const cerez = cerezler.get(VELI_CEREZ_ADI)?.value;

  if (!veliCereziGecerliMi(cerez)) {
    const basliklar = await headers();
    const sonra = yonlendirmeYolunuAl(basliklar);
    redirect(`/giris?sonra=${encodeURIComponent(sonra)}`);
  }

  return <>{children}</>;
}
