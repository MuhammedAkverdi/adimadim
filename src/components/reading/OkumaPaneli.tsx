"use client";

import Image from "next/image";
import { useEffect, useSyncExternalStore } from "react";
import type { OkumaMetni } from "@/lib/types";

function aboneYok(): () => void {
  return () => {};
}

function sesVarMi(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.speechSynthesis) &&
    typeof window.speechSynthesis.speak === "function" &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

function seslendir(metin: string): void {
  try {
    if (!sesVarMi()) return;
    if (typeof window.speechSynthesis.cancel === "function") {
      window.speechSynthesis.cancel();
    }
    const soz = new window.SpeechSynthesisUtterance(metin);
    soz.lang = "tr-TR";
    soz.rate = 0.9;
    window.speechSynthesis.speak(soz);
  } catch {
    // Tarayıcı ses sentezi desteklemiyorsa veya hata verirse sessizce geç
  }
}

function sesiDurdur(): void {
  try {
    if (
      typeof window !== "undefined" &&
      Boolean(window.speechSynthesis) &&
      typeof window.speechSynthesis.cancel === "function"
    ) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Sessizce geç
  }
}

export interface OkumaPaneliProps {
  metin: OkumaMetni;
  /** Sarı zeminle (hareketsiz) işaretlenecek cümle numaraları. */
  vurgulu?: readonly number[];
}

export function OkumaPaneli({ metin, vurgulu = [] }: OkumaPaneliProps) {
  const sesli = useSyncExternalStore(aboneYok, sesVarMi, () => false);

  useEffect(() => {
    return () => {
      sesiDurdur();
    };
  }, []);

  return (
    <section aria-label="Okuma metni">
      {metin.baslik ? (
        <h2 className="mb-5 font-baslik text-[40px] font-extrabold leading-tight">
          {metin.baslik}
        </h2>
      ) : null}
      <ol className="flex flex-col gap-3">
        {metin.cumleler.map((cumle) => {
          const isaretli = vurgulu.includes(cumle.no);
          return (
            <li
              key={cumle.no}
              data-testid={`cumle-${cumle.no}`}
              data-vurgulu={isaretli ? "true" : "false"}
              className={[
                "flex items-start gap-3 rounded-[24px] px-4 py-2",
                isaretli ? "bg-sari-acik" : "",
              ].join(" ")}
            >
              <span className="w-8 shrink-0 font-arayuz text-[18px] font-extrabold leading-[48px] text-metin-ikincil">
                {cumle.no}.
              </span>
              <p className="flex-1 font-okuma text-[28px] leading-[1.5]">{cumle.metin}</p>
              {sesli ? (
                <button
                  type="button"
                  onClick={() => seslendir(cumle.metin)}
                  aria-label={`${cumle.no}. cümleyi dinle`}
                  className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-yesil-acik focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                >
                  <Image src="/ikon/hoparlor.svg" alt="" width={24} height={24} unoptimized />
                </button>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
