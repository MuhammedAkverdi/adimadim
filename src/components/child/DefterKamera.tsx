"use client";

import Image from "next/image";
import { type ChangeEvent, useRef } from "react";
import { Button, type ButtonVaryant } from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import { DEFTER_KAMERA_YOK_MESAJ } from "./defterKontrol";

export interface DefterKameraProps {
  onDosyaSec: (dosya: File) => void;
  onHata?: (mesaj: string) => void;
  yukleniyor?: boolean;
  disabled?: boolean;
  etiket?: string;
  boyut?: "buyuk" | "kompakt" | "ikon";
  varyant?: ButtonVaryant;
}

export function DefterKamera({
  onDosyaSec,
  onHata,
  yukleniyor = false,
  disabled = false,
  etiket = "Defterimi göster",
  boyut = "buyuk",
  varyant = "ikincil",
}: DefterKameraProps) {
  const dosyaGirdiRef = useRef<HTMLInputElement | null>(null);
  const odakModu = useOdak();

  function handleDegisiklik(event: ChangeEvent<HTMLInputElement>) {
    const dosya = event.target.files?.[0];
    event.target.value = "";
    if (!dosya) return;
    onDosyaSec(dosya);
  }

  function handleTikla() {
    if (disabled || yukleniyor) return;
    try {
      const girdi = dosyaGirdiRef.current;
      if (!girdi || typeof girdi.click !== "function") {
        onHata?.(DEFTER_KAMERA_YOK_MESAJ);
        return;
      }
      girdi.click();
    } catch {
      onHata?.(DEFTER_KAMERA_YOK_MESAJ);
    }
  }

  return (
    <>
      <input
        ref={dosyaGirdiRef}
        type="file"
        accept="image/*"
        capture="environment"
        aria-label="Defter fotoğrafı seç"
        data-testid="defter-dosya-girdisi"
        onChange={handleDegisiklik}
        className="sr-only"
      />
      {boyut === "ikon" ? (
        <button
          type="button"
          aria-label={etiket}
          title={etiket}
          disabled={disabled || yukleniyor}
          onClick={handleTikla}
          className="inline-flex min-h-[56px] min-w-[56px] shrink-0 cursor-pointer items-center justify-center rounded-[18px] border-2 border-cizgi bg-kart px-3.5 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Image
            src="/ikon/kamera.svg"
            alt=""
            width={24}
            height={24}
            unoptimized
            aria-hidden="true"
            className="h-6 w-6 shrink-0 object-contain"
          />
        </button>
      ) : boyut === "kompakt" ? (
        <button
          type="button"
          disabled={disabled || yukleniyor}
          onClick={handleTikla}
          className={
            varyant === "ana"
              ? `inline-flex ${odakModu ? "min-h-[56px]" : "min-h-[44px]"} max-w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] bg-yesil px-4 py-2 font-arayuz text-[15px] font-extrabold text-metin-ters shadow-[0_4px_0_var(--yesil-koyu)] active:enabled:translate-y-0.5 active:enabled:shadow-[0_2px_0_var(--yesil-koyu)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50`
              : `inline-flex ${odakModu ? "min-h-[56px]" : "min-h-[44px]"} max-w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border-2 border-cizgi bg-kart px-3.5 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50`
          }
        >
          <span
            className={
              varyant === "ana"
                ? "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-kart"
                : "inline-flex h-6 w-6 shrink-0 items-center justify-center"
            }
          >
            <Image
              src="/ikon/kamera.svg"
              alt=""
              width={18}
              height={18}
              unoptimized
              aria-hidden="true"
              className="h-[18px] w-[18px] shrink-0 object-contain"
            />
          </span>
          <span>{etiket}</span>
        </button>
      ) : (
        <Button
          varyant={varyant}
          ikon="/ikon/kamera.svg"
          disabled={disabled || yukleniyor}
          onClick={handleTikla}
        >
          {etiket}
        </Button>
      )}
    </>
  );
}
