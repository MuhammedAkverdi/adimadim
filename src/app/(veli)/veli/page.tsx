import type { Metadata } from "next";
import { VeliPaneli } from "@/components/parent";

export const metadata: Metadata = {
  title: "Veli Paneli — AdımAdım",
  description:
    "Ödev fotoğrafını yükle, Odak modunu ayarla ve tek kartlık çalışma oturumunu başlat.",
};

export default function VeliSayfasi() {
  return <VeliPaneli />;
}
