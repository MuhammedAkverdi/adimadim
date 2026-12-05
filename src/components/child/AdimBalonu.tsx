"use client";

import { useEffect, useState } from "react";
import { Mascot } from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import { tercihliOnYukle, useOkunanMetin } from "@/lib/ses/useSes";
import { type IpucuYonlendirme, veliYonlendirmesiMi } from "./canliAi";

export interface AdimBalonuProps {
  mesaj?: string | null;
  altMesaj?: string | null;
  yukleniyor?: boolean;
  yukleniyorMetni?: string;
  onSesliOku?: ((metin: string) => void) | null;
  yonlendirme?: IpucuYonlendirme | null;
  onKapat?: (() => void) | null;
  kompakt?: boolean;
  className?: string;
}

export function AdimBalonu({
  mesaj,
  altMesaj,
  yukleniyor = false,
  yukleniyorMetni = "Adım düşünüyor…",
  onSesliOku,
  yonlendirme,
  onKapat,
  kompakt = false,
  className = "",
}: AdimBalonuProps) {
  const temizMesaj = mesaj?.trim() ?? "";
  const temizAltMesaj = altMesaj?.trim() ?? "";
  const okunacakMetin = [temizMesaj, temizAltMesaj].filter(Boolean).join(" ");
  const okunan = useOkunanMetin();
  const odakModu = useOdak();
  const dinleniyor = okunacakMetin.length > 0 && okunan === okunacakMetin;

  const [oncekiYukleniyor, setOncekiYukleniyor] = useState(yukleniyor);
  const [oncekiMesaj, setOncekiMesaj] = useState(temizMesaj);
  const [kapali, setKapali] = useState(false);

  if (yukleniyor !== oncekiYukleniyor || temizMesaj !== oncekiMesaj) {
    setOncekiYukleniyor(yukleniyor);
    setOncekiMesaj(temizMesaj);
    if (kapali) {
      setKapali(false);
    }
  }

  const etkinYonlendirme: IpucuYonlendirme | undefined =
    yonlendirme === "veli"
      ? "veli"
      : yonlendirme === null
        ? undefined
        : veliYonlendirmesiMi(temizMesaj)
          ? "veli"
          : undefined;
  const veliModu = !yukleniyor && etkinYonlendirme === "veli";

  useEffect(() => {
    if (!kapali && !yukleniyor && okunacakMetin) {
      void tercihliOnYukle(okunacakMetin);
    }
  }, [kapali, yukleniyor, okunacakMetin]);

  if (kapali || (!yukleniyor && !temizMesaj)) {
    return null;
  }

  function handleVeliKapat() {
    setKapali(true);
    onKapat?.();
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="adim-balonu"
      data-yonlendirme={veliModu ? "veli" : undefined}
      className={[
        kompakt
          ? "mt-3 flex flex-col items-start gap-3 rounded-[22px] border-[3px] bg-kart p-3.5 sm:flex-row sm:items-center sm:p-4"
          : "mt-5 flex flex-col items-start gap-4 rounded-[28px] border-[3px] bg-kart p-5 sm:flex-row sm:items-center sm:p-6",
        veliModu ? "border-mavi" : "border-sari",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {veliModu ? (
        <div
          data-testid="veli-yonlendirme-ikon"
          aria-hidden="true"
          className={[
            "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-mavi/40 bg-mavi-acik text-mavi",
            kompakt ? "h-12 w-12" : "h-16 w-16",
          ].join(" ")}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className={kompakt ? "h-7 w-7" : "h-9 w-9"}
          >
            <circle
              cx="9"
              cy="8"
              r="3"
              stroke="currentColor"
              strokeWidth="1.9"
            />
            <path
              d="M3.5 18.5c.6-2.9 2.7-4.5 5.5-4.5s4.9 1.6 5.5 4.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <circle
              cx="16.5"
              cy="10"
              r="2.2"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M15 18.5c.4-1.8 1.6-2.9 3.3-2.9 1.3 0 2.3.6 2.9 1.7"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ) : !odakModu ? (
        <div className="shrink-0">
          <Mascot hal="dusunen" boyut={kompakt ? 64 : 104} />
        </div>
      ) : null}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={[
              "inline-flex items-center rounded-[16px] px-3.5 py-1 font-arayuz text-[15px] font-extrabold text-metin-ana",
              veliModu ? "bg-mavi-acik" : "bg-sari-acik",
            ].join(" ")}
          >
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
          <p
            className={
              kompakt
                ? "mt-2 font-okuma text-[18px] leading-[1.45] text-metin-ikincil sm:text-[19px]"
                : "mt-3 font-okuma text-[20px] leading-[1.48] text-metin-ikincil sm:text-[22px]"
            }
          >
            {yukleniyorMetni}
          </p>
        ) : (
          <>
            <p
              className={
                kompakt
                  ? "mt-2 font-okuma text-[18px] leading-[1.45] text-metin-ana sm:text-[19px]"
                  : "mt-3 font-okuma text-[20px] leading-[1.48] text-metin-ana sm:text-[22px]"
              }
            >
              {temizMesaj}
            </p>
            {temizAltMesaj ? (
              <p
                className={
                  kompakt
                    ? "mt-1.5 font-okuma text-[18px] font-bold leading-[1.45] text-metin-ana sm:text-[19px]"
                    : "mt-2 font-okuma text-[20px] font-bold leading-[1.48] text-metin-ana sm:text-[22px]"
                }
              >
                {temizAltMesaj}
              </p>
            ) : null}
            {veliModu ? (
              <div className={kompakt ? "mt-2.5" : "mt-4"}>
                <button
                  type="button"
                  onClick={handleVeliKapat}
                  className={[
                    "inline-flex cursor-pointer items-center justify-center rounded-[18px] border-2 border-cizgi bg-zemin px-4 py-2 font-arayuz text-[16px] font-extrabold text-metin-ana hover:bg-mavi-acik/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
                    odakModu ? "min-h-[56px]" : "min-h-[44px]",
                  ].join(" ")}
                >
                  Velime göstereceğim
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
