"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

const ALTTAN_ESIK_PX = 8;

function altTasmaVarMi(el: HTMLElement): boolean {
  if (el.clientHeight <= 0) return false;
  return el.scrollHeight - el.scrollTop - el.clientHeight > ALTTAN_ESIK_PX;
}

export interface TasmaSolmasiProps {
  uzunSoru: boolean;
  /** Soru değiştiğinde kaydırma konumunu başa alıp taşmayı yeniden ölçer. */
  sifirlamaAnahtari?: string | number;
  children: ReactNode;
}

/**
 * Soru metni ve tablo/görsel alanını kendi içinde dikey kaydırılabilir kılar.
 * İçerik taştığında alt kenarda sabit, animasyonsuz bir solma gösterir;
 * sona kaydırıldığında veya taşma olmadığında solma görünmez.
 */
export function TasmaSolmasi({
  uzunSoru,
  sifirlamaAnahtari,
  children,
}: TasmaSolmasiProps) {
  const kutuRef = useRef<HTMLDivElement>(null);
  const [altTasma, setAltTasma] = useState(false);

  const olcumuGuncelle = useCallback(() => {
    const el = kutuRef.current;
    if (!el) return;
    setAltTasma(altTasmaVarMi(el));
  }, []);

  useEffect(() => {
    const el = kutuRef.current;
    if (!el) return;

    el.scrollTop = 0;

    let iptal = false;
    const rafId = window.requestAnimationFrame(() => {
      if (!iptal) {
        olcumuGuncelle();
      }
    });

    const handleResize = () => olcumuGuncelle();
    window.addEventListener("resize", handleResize);

    let gozlemci: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      gozlemci = new ResizeObserver(() => {
        if (!iptal) {
          olcumuGuncelle();
        }
      });
      gozlemci.observe(el);
    }

    return () => {
      iptal = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      gozlemci?.disconnect();
    };
  }, [olcumuGuncelle, sifirlamaAnahtari]);

  return (
    <div className="relative flex min-h-0 shrink flex-col">
      <div
        ref={kutuRef}
        data-testid="soru-metni-alani"
        data-uzun-soru={uzunSoru ? "true" : "false"}
        onScroll={olcumuGuncelle}
        onLoadCapture={olcumuGuncelle}
        className="min-h-0 shrink overflow-y-auto pb-2"
      >
        {children}
      </div>
      {altTasma ? (
        <div
          data-testid="soru-tasma-solmasi"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-kart via-kart/80 to-transparent"
        />
      ) : null}
    </div>
  );
}
