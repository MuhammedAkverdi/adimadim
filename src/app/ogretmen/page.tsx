import type { Metadata } from "next";
import { OgretmenOnizleme } from "@/components/teacher";

export const metadata: Metadata = {
  title: "Öğretmen Önizlemesi — AdımAdım",
  description:
    "Önizleme: örnek sınıf zorlanma haritası ve veli paylaşım bağlantısı.",
};

export default function OgretmenSayfasi() {
  return <OgretmenOnizleme />;
}
