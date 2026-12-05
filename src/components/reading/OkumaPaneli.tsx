"use client";

import Image from "next/image";
import { useEffect } from "react";
import type { OkumaMetni } from "@/lib/types";
import { sesiDurdur, seslendir, useSesliOkumaVar } from "./sesliOku";

export interface OkumaPaneliProps {
  metin: OkumaMetni;
  /** Sarı zeminle (hareketsiz) işaretlenecek cümle numaraları. */
  vurgulu?: readonly number[];
}

export function OkumaPaneli({ metin, vurgulu = [] }: OkumaPaneliProps) {
  const sesli = useSesliOkumaVar();

  useEffect(() => {
    return () => {
      sesiDurdur();
    };
  }, []);

  return (
    <section aria-label="Okuma metni">
      {metin.baslik ? (
        <h2 className="mb-5 break-words font-baslik text-[28px] font-extrabold leading-tight sm:text-[40px]">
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
              <p className="min-w-0 flex-1 break-words font-okuma text-[22px] leading-[1.5] sm:text-[28px]">
                {cumle.metin}
              </p>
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
