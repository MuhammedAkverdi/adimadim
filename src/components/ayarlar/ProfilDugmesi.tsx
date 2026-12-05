"use client";

import { useCallback, useRef, useState } from "react";
import { useProfil } from "@/lib/profil";
import { Avatar } from "./Avatar";
import { type AyarlarKapsami, AyarlarPaneli } from "./AyarlarPaneli";

export interface ProfilDugmesiProps {
  className?: string;
  kapsam?: AyarlarKapsami;
}

export function ProfilDugmesi({
  className = "",
  kapsam = "cocuk",
}: ProfilDugmesiProps) {
  const [profil] = useProfil();
  const [acik, setAcik] = useState(false);
  const dugmeRef = useRef<HTMLButtonElement | null>(null);

  const kapat = useCallback(() => {
    setAcik(false);
    dugmeRef.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={dugmeRef}
        type="button"
        aria-label="Profil ve ayarlar"
        aria-haspopup="dialog"
        aria-expanded={acik}
        onClick={() => setAcik(true)}
        className={[
          "inline-flex min-h-[48px] min-w-[48px] cursor-pointer items-center gap-2.5 rounded-full border-2 border-cizgi bg-kart p-1 sm:pr-4 hover:border-yesil focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Avatar avatar={profil.avatar} boyut={48} dekoratif />
        <span className="hidden max-w-[140px] truncate font-arayuz text-[16px] font-extrabold text-metin-ana sm:inline">
          {profil.ad || "Profil"}
        </span>
      </button>

      {acik ? (
        <AyarlarPaneli acik={acik} onKapat={kapat} kapsam={kapsam} />
      ) : null}
    </>
  );
}
