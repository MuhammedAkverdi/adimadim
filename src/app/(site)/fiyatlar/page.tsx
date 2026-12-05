import type { Metadata } from "next";
import { FiyatlarIcerik } from "@/components/parent";

export const metadata: Metadata = {
  title: "Fiyatlar — AdımAdım",
  description:
    "AdımAdım Ücretsiz, Aile (149 TL/ay) ve Aile Yıllık (1.290 TL/yıl) planları.",
};

export default function FiyatlarSayfasi() {
  return <FiyatlarIcerik />;
}
