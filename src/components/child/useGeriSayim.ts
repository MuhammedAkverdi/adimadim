"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface UseGeriSayimSecenekleri {
  toplamSn: number;
  aktif: boolean;
  anahtar: string | number;
  onSureBitti?: () => void;
}

export interface UseGeriSayimSonuc {
  kalanSn: number;
  sureBitti: boolean;
  sifirla: () => void;
}

/**
 * Kart (120 sn) ve mola (60 sn) geri sayımları için sakin sayaç hook'u.
 * `anahtar` değiştiğinde ek render olmadan `toplamSn` değerine sıfırlanır.
 */
export function useGeriSayim({
  toplamSn,
  aktif,
  anahtar,
  onSureBitti,
}: UseGeriSayimSecenekleri): UseGeriSayimSonuc {
  const guvenliToplam =
    Number.isFinite(toplamSn) && toplamSn > 0 ? Math.floor(toplamSn) : 0;

  const [sayac, setSayac] = useState<{
    anahtar: string | number;
    kalanSn: number;
  }>({
    anahtar,
    kalanSn: guvenliToplam,
  });

  const onSureBittiRef = useRef(onSureBitti);
  useEffect(() => {
    onSureBittiRef.current = onSureBitti;
  }, [onSureBitti]);

  const bildirildiAnahtarRef = useRef<string | number | null>(null);

  const kalanSn = sayac.anahtar === anahtar ? sayac.kalanSn : guvenliToplam;
  const sureBitti = kalanSn <= 0;

  useEffect(() => {
    if (!aktif || guvenliToplam <= 0) {
      return;
    }

    const id = window.setInterval(() => {
      setSayac((onceki) => {
        const mevcut =
          onceki.anahtar === anahtar ? onceki.kalanSn : guvenliToplam;
        if (mevcut <= 0) {
          return onceki.anahtar === anahtar
            ? onceki
            : { anahtar, kalanSn: 0 };
        }
        return { anahtar, kalanSn: mevcut - 1 };
      });
    }, 1000);

    return () => {
      window.clearInterval(id);
    };
  }, [aktif, anahtar, guvenliToplam]);

  useEffect(() => {
    if (
      kalanSn === 0 &&
      aktif &&
      guvenliToplam > 0 &&
      bildirildiAnahtarRef.current !== anahtar
    ) {
      bildirildiAnahtarRef.current = anahtar;
      onSureBittiRef.current?.();
    }
  }, [kalanSn, aktif, anahtar, guvenliToplam]);

  const sifirla = useCallback(() => {
    bildirildiAnahtarRef.current = null;
    setSayac({ anahtar, kalanSn: guvenliToplam });
  }, [anahtar, guvenliToplam]);

  return { kalanSn, sureBitti, sifirla };
}
