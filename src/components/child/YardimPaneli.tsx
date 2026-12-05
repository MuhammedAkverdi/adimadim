"use client";

import { useReducedMotion } from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { useOdak } from "@/components/ui/useOdak";

export interface YardimPaneliProps {
  acik: boolean;
  onKapat: () => void;
  tetikleyiciRef?: RefObject<HTMLButtonElement | null>;
  id?: string;
  baslik?: string;
  children: ReactNode;
}

export function YardimPaneli({
  acik,
  onKapat,
  tetikleyiciRef,
  id,
  baslik = "Yardım",
  children,
}: YardimPaneliProps) {
  const baslikId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const oncekiAcikRef = useRef(false);
  const odakModu = useOdak();
  const azaltilmisHareket = useReducedMotion();
  const animasyonsuz = Boolean(odakModu || azaltilmisHareket);

  useEffect(() => {
    if (acik) {
      panelRef.current?.focus({ preventScroll: true });
    } else if (oncekiAcikRef.current) {
      tetikleyiciRef?.current?.focus();
    }
    oncekiAcikRef.current = acik;
  }, [acik, tetikleyiciRef]);

  useEffect(() => {
    if (!acik) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onKapat();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [acik, onKapat]);

  if (!acik) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        data-testid="yardim-arkaplan"
        onClick={onKapat}
        className="fixed inset-0 bg-metin-ana/35"
      />

      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={baslikId}
        data-testid="yardim-bolumu"
        tabIndex={-1}
        className={[
          "relative z-10 flex h-full w-full max-w-[440px] flex-col overflow-x-hidden overflow-y-auto bg-kart shadow-2xl focus:outline-none",
          animasyonsuz ? "" : "transition-transform duration-200 ease-out",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b-2 border-cizgi bg-kart px-4 py-4 sm:px-6">
          <h2
            id={baslikId}
            className="font-baslik text-[26px] font-extrabold leading-tight text-metin-ana"
          >
            {baslik}
          </h2>
          <button
            type="button"
            aria-label="Kapat"
            onClick={onKapat}
            className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-cizgi bg-zemin text-metin-ana hover:bg-yesil-acik/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M6 6L18 18M18 6L6 18"
                stroke="currentColor"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
          {children}
        </div>
      </div>
    </div>
  );
}
