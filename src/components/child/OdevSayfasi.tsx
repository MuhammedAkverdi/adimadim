"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export const ODEV_FOTO_STORAGE_KEY = "adimadim.odev.foto";

export interface OdevSayfasiProps {
  /** Demo veya fixture ödevinde cihazdaki eski ödev fotoğrafını gizler. */
  gizle?: boolean;
}

function urlDemoModuMu(): boolean {
  try {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("demo") === "1";
  } catch {
    return false;
  }
}

function fotoAboneOl(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function fotoSnapshot(): string | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    if (urlDemoModuMu()) return null;
    const ham = window.localStorage.getItem(ODEV_FOTO_STORAGE_KEY);
    if (!ham || !ham.startsWith("data:image/")) return null;
    return ham;
  } catch {
    return null;
  }
}

function fotoServerSnapshot(): string | null {
  return null;
}

export function OdevSayfasi({ gizle = false }: OdevSayfasiProps = {}) {
  const fotoDataUrl = useSyncExternalStore(
    fotoAboneOl,
    fotoSnapshot,
    fotoServerSnapshot,
  );
  const [acik, setAcik] = useState(false);
  const acBtnRef = useRef<HTMLButtonElement | null>(null);
  const kapatBtnRef = useRef<HTMLButtonElement | null>(null);
  const katmanRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!acik) return;

    const oncekiAktif = document.activeElement as HTMLElement | null;
    const tetikleyici = acBtnRef.current;
    kapatBtnRef.current?.focus();

    function handleTus(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setAcik(false);
        return;
      }

      if (event.key === "Tab" && katmanRef.current) {
        const odaklanabilir = Array.from(
          katmanRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );

        if (odaklanabilir.length === 0) {
          event.preventDefault();
          return;
        }

        const ilk = odaklanabilir[0];
        const son = odaklanabilir[odaklanabilir.length - 1];

        if (odaklanabilir.length === 1) {
          event.preventDefault();
          ilk.focus();
          return;
        }

        if (event.shiftKey && document.activeElement === ilk) {
          event.preventDefault();
          son.focus();
        } else if (!event.shiftKey && document.activeElement === son) {
          event.preventDefault();
          ilk.focus();
        }
      }
    }

    window.addEventListener("keydown", handleTus);
    return () => {
      window.removeEventListener("keydown", handleTus);
      if (tetikleyici) {
        tetikleyici.focus();
      } else {
        oncekiAktif?.focus?.();
      }
    };
  }, [acik]);

  if (gizle || !fotoDataUrl) {
    return null;
  }

  return (
    <>
      <button
        ref={acBtnRef}
        type="button"
        onClick={() => setAcik(true)}
        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[18px] border-2 border-cizgi bg-zemin px-4 py-1.5 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
      >
        Ödev sayfana bak
      </button>

      {acik ? (
        <div
          ref={katmanRef}
          role="dialog"
          aria-modal="true"
          aria-label="Ödev sayfası"
          data-testid="odev-sayfasi-katman"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setAcik(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-metin-ana/70 p-4 sm:p-8"
        >
          <div className="flex max-h-[92vh] w-full max-w-[960px] flex-col items-center gap-4 rounded-[32px] border-[3px] border-cizgi bg-kart p-5 sm:p-7">
            <div className="flex w-full items-center justify-between gap-4">
              <p className="font-baslik text-[24px] font-extrabold text-metin-ana">
                Ödev sayfası
              </p>
              <button
                ref={kapatBtnRef}
                type="button"
                onClick={() => setAcik(false)}
                className="min-h-[44px] cursor-pointer rounded-[18px] border-2 border-cizgi bg-zemin px-5 py-2 font-baslik text-[18px] font-extrabold text-metin-ana hover:bg-sari-acik focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
              >
                Kapat
              </button>
            </div>

            <div className="flex w-full flex-1 items-center justify-center overflow-auto rounded-[20px] bg-zemin p-3">
              <Image
                src={fotoDataUrl}
                alt="Ödev sayfası"
                width={1200}
                height={1600}
                unoptimized
                className="max-h-[74vh] w-auto max-w-full rounded-[16px] object-contain"
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
