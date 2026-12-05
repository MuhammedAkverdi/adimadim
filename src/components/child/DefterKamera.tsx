"use client";

import { type ChangeEvent, useRef } from "react";
import { Button } from "@/components/ui";

export interface DefterKameraProps {
  onDosyaSec: (dosya: File) => void;
  yukleniyor?: boolean;
  disabled?: boolean;
}

export function DefterKamera({
  onDosyaSec,
  yukleniyor = false,
  disabled = false,
}: DefterKameraProps) {
  const dosyaGirdiRef = useRef<HTMLInputElement | null>(null);

  function handleDegisiklik(event: ChangeEvent<HTMLInputElement>) {
    const dosya = event.target.files?.[0];
    event.target.value = "";
    if (!dosya) return;
    onDosyaSec(dosya);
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
      <Button
        varyant="ikincil"
        ikon="/ikon/kamera.svg"
        disabled={disabled || yukleniyor}
        onClick={() => dosyaGirdiRef.current?.click()}
      >
        Defterimi göster
      </Button>
    </>
  );
}
