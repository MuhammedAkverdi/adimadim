"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";

/**
 * `cacheComponents` açıkken Next, ayrılan sayfayı gizleyip durumunu saklar.
 * Biten bir akış geri dönüldüğünde "bitti" halinde kalmasın diye, sayfa
 * gizlenirken `tur` artar; `tur` akışın `key` değerinde kullanılır.
 */
export function useBitinceSifirla(): readonly [number, () => void] {
  const bittiRef = useRef(false);
  const [tur, setTur] = useState(0);

  useLayoutEffect(
    () => () => {
      if (!bittiRef.current) return;
      bittiRef.current = false;
      setTur((n) => n + 1);
    },
    [],
  );

  const bittiIsaretle = useCallback(() => {
    bittiRef.current = true;
  }, []);

  return [tur, bittiIsaretle];
}
