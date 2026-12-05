import Image from "next/image";

export type MascotHal = "mutlu" | "sevincli" | "dusunen";

export interface MascotProps {
  hal?: MascotHal;
  boyut?: number;
  className?: string;
}

const MASKOT_HARITA: Record<MascotHal, { src: string; alt: string }> = {
  mutlu: {
    src: "/maskot/kaplumbaga-mutlu.svg",
    alt: "Mutlu kaplumbağa maskot Adım",
  },
  sevincli: {
    src: "/maskot/kaplumbaga-sevincli.svg",
    alt: "Sevinçli kaplumbağa maskot Adım",
  },
  dusunen: {
    src: "/maskot/kaplumbaga-dusunen.svg",
    alt: "Düşünen kaplumbağa maskot Adım",
  },
};

export function Mascot({ hal = "mutlu", boyut = 180, className = "" }: MascotProps) {
  const guvenliHal: MascotHal =
    hal && Object.prototype.hasOwnProperty.call(MASKOT_HARITA, hal)
      ? hal
      : "mutlu";

  const { src, alt } = MASKOT_HARITA[guvenliHal];
  const genislik = Number.isFinite(boyut) && boyut > 0 ? Math.round(boyut) : 180;
  const yukseklik = Math.round(genislik * (180 / 230));

  return (
    <Image
      src={src}
      alt={alt}
      width={genislik}
      height={yukseklik}
      unoptimized
      className={["h-auto select-none", className].filter(Boolean).join(" ")}
    />
  );
}
