"use client";

import { useEffect } from "react";
import { Mascot } from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import { tercihliOnYukle, useOkunanMetin } from "@/lib/ses/useSes";

export interface AdimBalonuProps {
  mesaj?: string | null;
  altMesaj?: string | null;
  yukleniyor?: boolean;
  yukleniyorMetni?: string;
  onSesliOku?: ((metin: string) => void) | null;
  className?: string;
}

export function AdimBalonu({
  mesaj,
  altMesaj,
  yukleniyor = false,
  yukleniyorMetni = "Adım düşünüyor…",
  onSesliOku,
  className = "",
}: AdimBalonuProps) {
  const temizMesaj = mesaj?.trim() ?? "";
  const temizAltMesaj = altMesaj?.trim() ?? "";
  const okunacakMetin = [temizMesaj, temizAltMesaj].filter(Boolean).join(" ");
  const okunan = useOkunanMetin();
  const odakModu = useOdak();
  const dinleniyor = okunacakMetin.length > 0 && okunan === okunacakMetin;

  useEffect(() => {
    if (!yukleniyor && okunacakMetin) {
      void tercihliOnYukle(okunacakMetin);
    }
  }, [yukleniyor, okunacakMetin]);

  if (!yukleniyor && !temizMesaj) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="adim-balonu"
      className={[
        "mt-5 flex flex-col items-start gap-4 rounded-[28px] border-[3px] border-sari bg-kart p-5 sm:flex-row sm:items-center sm:p-6",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {!odakModu ? (
        <div className="shrink-0">
          <Mascot hal="dusunen" boyut={104} />
        </div>
      ) : null}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-[16px] bg-sari-acik px-3.5 py-1 font-arayuz text-[15px] font-extrabold text-metin-ana">
            Adım diyor ki:
          </span>

          {!yukleniyor && okunacakMetin && onSesliOku ? (
            <button
              type="button"
              data-sesli-oku-btn="true"
              aria-pressed={dinleniyor}
              onClick={() => onSesliOku(okunacakMetin)}
              className={[
                "cursor-pointer rounded-[14px] border-2 border-cizgi bg-zemin px-3 py-1 font-arayuz text-[14px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
                odakModu ? "min-h-[56px] min-w-[56px]" : "min-h-[44px]",
              ].join(" ")}
            >
              {dinleniyor ? "Dinleniyor…" : "Dinle"}
            </button>
          ) : null}
        </div>

        {yukleniyor ? (
          <p className="mt-3 font-okuma text-[20px] leading-[1.48] text-metin-ikincil sm:text-[22px]">
            {yukleniyorMetni}
          </p>
        ) : (
          <>
            <p className="mt-3 font-okuma text-[20px] leading-[1.48] text-metin-ana sm:text-[22px]">
              {temizMesaj}
            </p>
            {temizAltMesaj ? (
              <p className="mt-2 font-okuma text-[20px] font-bold leading-[1.48] text-metin-ana sm:text-[22px]">
                {temizAltMesaj}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
