import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { VELI_CEREZ_ADI, veliCereziGecerliMi } from "@/lib/veliGiris";

export const instant = false;

/** Sunucu tarafı ikinci veli kilidi kontrolü: /veli ve /ozet dinamik işlenir. */
export default async function VeliLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cerezler = await cookies();
  const cerez = cerezler.get(VELI_CEREZ_ADI)?.value;

  if (!veliCereziGecerliMi(cerez)) {
    redirect("/giris?sonra=%2Fveli");
  }

  return <>{children}</>;
}
