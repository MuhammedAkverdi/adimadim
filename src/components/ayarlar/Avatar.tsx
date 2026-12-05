import Image from "next/image";
import type { AvatarId } from "@/lib/profil";

export interface AvatarBilgi {
  src: string;
  alt: string;
  etiket: string;
  zeminSinifi: string;
}

export const AVATAR_BILGI: Record<AvatarId, AvatarBilgi> = {
  mutlu: {
    src: "/maskot/kaplumbaga-mutlu.svg",
    alt: "Mutlu kaplumbağa profil resmi",
    etiket: "Mutlu kaplumbağa",
    zeminSinifi: "bg-yesil-acik",
  },
  dusunen: {
    src: "/maskot/kaplumbaga-dusunen.svg",
    alt: "Düşünen kaplumbağa profil resmi",
    etiket: "Düşünen kaplumbağa",
    zeminSinifi: "bg-mavi-acik",
  },
  sefkatli: {
    src: "/maskot/kaplumbaga-sefkatli.svg",
    alt: "Şefkatli kaplumbağa profil resmi",
    etiket: "Şefkatli kaplumbağa",
    zeminSinifi: "bg-lila-acik",
  },
  sevincli: {
    src: "/maskot/kaplumbaga-sevincli.svg",
    alt: "Sevinçli kaplumbağa profil resmi",
    etiket: "Sevinçli kaplumbağa",
    zeminSinifi: "bg-sari-acik",
  },
};

export interface AvatarProps {
  avatar: AvatarId;
  boyut?: number;
  className?: string;
  dekoratif?: boolean;
}

export function Avatar({
  avatar,
  boyut = 48,
  className = "",
  dekoratif = false,
}: AvatarProps) {
  const bilgi = Object.prototype.hasOwnProperty.call(AVATAR_BILGI, avatar)
    ? AVATAR_BILGI[avatar]
    : AVATAR_BILGI.mutlu;

  const guvenliBoyut =
    Number.isFinite(boyut) && boyut > 0 ? Math.round(boyut) : 48;
  const gorselBoyut = Math.max(24, Math.round(guvenliBoyut * 0.78));

  return (
    <span
      style={{ width: guvenliBoyut, height: guvenliBoyut }}
      className={[
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        bilgi.zeminSinifi,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Image
        src={bilgi.src}
        alt={dekoratif ? "" : bilgi.alt}
        width={gorselBoyut}
        height={gorselBoyut}
        unoptimized
        aria-hidden={dekoratif || undefined}
        className="h-[78%] w-[78%] select-none object-contain"
      />
    </span>
  );
}
