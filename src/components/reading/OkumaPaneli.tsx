"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import type { OkumaMetni } from "@/lib/types";
import {
  sesiDurdur,
  seslendir,
  useOkunanMetin,
  useSesliOkumaVar,
} from "./sesliOku";

export interface OkumaPaneliProps {
  metin: OkumaMetni;
  /** Sarı zeminle (hareketsiz) işaretlenecek cümle numaraları. */
  vurgulu?: readonly number[];
  /** Odak modunda son cümleden sonra "Okudum, sorulara geç" tıklandığında çağrılır. */
  onTamamla?: () => void;
}

export function OkumaPaneli({
  metin,
  vurgulu = [],
  onTamamla,
}: OkumaPaneliProps) {
  const sesli = useSesliOkumaVar();
  const okunan = useOkunanMetin();
  const odakModu = useOdak();
  const [cumleIndeks, setCumleIndeks] = useState(0);

  useEffect(() => {
    return () => {
      sesiDurdur();
    };
  }, []);

  if (odakModu && metin.cumleler.length > 0) {
    const sonIndeks = metin.cumleler.length - 1;
    const aktifIndeks = Math.min(Math.max(cumleIndeks, 0), sonIndeks);
    const aktifCumle = metin.cumleler[aktifIndeks];
    const isaretli = vurgulu.includes(aktifCumle.no);
    const sonCumleMi = aktifIndeks >= sonIndeks;

    return (
      <section aria-label="Okuma metni">
        {metin.baslik ? (
          <h2 className="mb-4 break-words font-baslik text-[32px] font-extrabold leading-tight sm:text-[44px]">
            {metin.baslik}
          </h2>
        ) : null}

        <p
          data-testid="okuma-cetveli-sayac"
          className="mb-4 font-arayuz text-[18px] font-extrabold text-metin-ikincil"
        >
          {`Cümle ${aktifIndeks + 1} / ${metin.cumleler.length}`}
        </p>

        <div
          data-testid={`cumle-${aktifCumle.no}`}
          data-vurgulu={isaretli ? "true" : "false"}
          className={[
            "flex items-start gap-4 rounded-[24px] px-4 py-4",
            isaretli ? "bg-sari-acik" : "bg-zemin/60",
          ].join(" ")}
        >
          <p className="min-w-0 max-w-[30ch] flex-1 break-words font-okuma text-[26px] leading-[1.7] text-metin-ana sm:text-[34px]">
            {aktifCumle.metin}
          </p>
          {sesli ? (
            <button
              type="button"
              data-sesli-oku-btn="true"
              aria-pressed={okunan === aktifCumle.metin.trim()}
              onClick={() => seslendir(aktifCumle.metin)}
              aria-label={
                okunan === aktifCumle.metin.trim()
                  ? `${aktifCumle.no}. cümle dinleniyor, durdur`
                  : `${aktifCumle.no}. cümleyi dinle`
              }
              className={
                okunan === aktifCumle.metin.trim()
                  ? "inline-flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full bg-yesil font-arayuz text-[14px] font-extrabold text-metin-ters focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 sm:h-auto sm:w-auto sm:min-h-[56px] sm:min-w-[56px] sm:px-3.5"
                  : "inline-flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full bg-yesil-acik focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
              }
            >
              {okunan === aktifCumle.metin.trim() ? (
                <>
                  <span
                    aria-hidden="true"
                    data-testid="dinleme-durdur-ikon"
                    className="block h-4 w-4 rounded-[3px] bg-current sm:hidden"
                  />
                  <span className="hidden sm:inline">Dinleniyor…</span>
                </>
              ) : (
                <Image
                  src="/ikon/hoparlor.svg"
                  alt=""
                  width={24}
                  height={24}
                  unoptimized
                />
              )}
            </button>
          ) : null}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={aktifIndeks === 0}
            onClick={() => {
              sesiDurdur();
              setCumleIndeks((i) => Math.max(0, i - 1));
            }}
            className="inline-flex min-h-[56px] min-w-[56px] cursor-pointer items-center justify-center rounded-[20px] border-2 border-cizgi bg-kart px-6 py-3 font-arayuz text-[18px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Önceki
          </button>

          {!sonCumleMi ? (
            <Button
              varyant="ana"
              ikon="/ikon/ok.svg"
              onClick={() => {
                sesiDurdur();
                setCumleIndeks((i) => Math.min(sonIndeks, i + 1));
              }}
              className="max-w-full"
            >
              Sonraki cümle
            </Button>
          ) : onTamamla ? (
            <Button
              varyant="ana"
              ikon="/ikon/ok.svg"
              onClick={() => {
                sesiDurdur();
                onTamamla();
              }}
              className="max-w-full"
            >
              Okudum, sorulara geç
            </Button>
          ) : null}
        </div>
      </section>
    );
  }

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
                  aria-pressed={okunan === cumle.metin.trim()}
                  onClick={() => seslendir(cumle.metin)}
                  aria-label={
                    okunan === cumle.metin.trim()
                      ? `${cumle.no}. cümle dinleniyor, durdur`
                      : `${cumle.no}. cümleyi dinle`
                  }
                  className={
                    okunan === cumle.metin.trim()
                      ? "inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-yesil font-arayuz text-[14px] font-extrabold text-metin-ters focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 sm:h-auto sm:w-auto sm:min-h-[48px] sm:px-3.5"
                      : "inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-yesil-acik focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                  }
                >
                  {okunan === cumle.metin.trim() ? (
                    <>
                      <span
                        aria-hidden="true"
                        data-testid="dinleme-durdur-ikon"
                        className="block h-3.5 w-3.5 rounded-[3px] bg-current sm:hidden"
                      />
                      <span className="hidden sm:inline">Dinleniyor…</span>
                    </>
                  ) : (
                    <Image src="/ikon/hoparlor.svg" alt="" width={24} height={24} unoptimized />
                  )}
                </button>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
