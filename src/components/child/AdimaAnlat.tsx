"use client";

import {
  type FormEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "@/components/ui";
import { MAKS_ANLATIM_UZUNLUGU } from "./canliAi";

interface SpeechRecognitionSonucAlternatifi {
  transcript: string;
}

interface SpeechRecognitionSonuc {
  0?: SpeechRecognitionSonucAlternatifi;
}

interface SpeechRecognitionSonucOlayi {
  results: ArrayLike<SpeechRecognitionSonuc>;
}

interface TarayiciSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((olay: SpeechRecognitionSonucOlayi) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionKurucu = new () => TarayiciSpeechRecognition;

function speechRecognitionKurucusuAl(): SpeechRecognitionKurucu | null {
  if (typeof window === "undefined") return null;
  const pencere = window as unknown as {
    SpeechRecognition?: SpeechRecognitionKurucu;
    webkitSpeechRecognition?: SpeechRecognitionKurucu;
  };
  const kurucu = pencere.SpeechRecognition ?? pencere.webkitSpeechRecognition;
  return typeof kurucu === "function" ? kurucu : null;
}

function bosAbone(): () => void {
  return () => {};
}

function sesTanimaVarSnapshot(): boolean {
  return speechRecognitionKurucusuAl() !== null;
}

function sesTanimaServerSnapshot(): boolean {
  return false;
}

export const ADIMA_ANLAT_HATA_MESAJI =
  "Şu an Adım'a ulaşamadım. Biraz sonra tekrar dener misin?";

export interface AdimaAnlatProps {
  acik: boolean;
  onAcikDegis: (acik: boolean) => void;
  onGonder: (anlatim: string) => Promise<boolean | void> | boolean | void;
  yukleniyor?: boolean;
  disabled?: boolean;
  hataMesaji?: string | null;
}

export function AdimaAnlat({
  acik,
  onAcikDegis,
  onGonder,
  yukleniyor = false,
  disabled = false,
  hataMesaji = null,
}: AdimaAnlatProps) {
  const [metin, setMetin] = useState("");
  const [dinliyor, setDinliyor] = useState(false);
  const [yerelHata, setYerelHata] = useState<string | null>(null);
  const tanimaRef = useRef<TarayiciSpeechRecognition | null>(null);

  const sesTanimaVar = useSyncExternalStore(
    bosAbone,
    sesTanimaVarSnapshot,
    sesTanimaServerSnapshot,
  );

  useEffect(() => {
    return () => {
      try {
        tanimaRef.current?.abort();
      } catch {
        // Sessizce geç
      }
      tanimaRef.current = null;
    };
  }, []);

  function dinlemeyiDurdur() {
    try {
      tanimaRef.current?.stop();
    } catch {
      // Sessizce geç
    }
    tanimaRef.current = null;
    setDinliyor(false);
  }

  function handleMikrofonTikla() {
    if (dinliyor) {
      dinlemeyiDurdur();
      return;
    }

    const Kurucu = speechRecognitionKurucusuAl();
    if (!Kurucu) return;

    try {
      const tanima = new Kurucu();
      tanima.lang = "tr-TR";
      tanima.interimResults = false;
      tanima.continuous = false;

      tanima.onresult = (olay) => {
        const parcalar: string[] = [];
        for (let i = 0; i < olay.results.length; i += 1) {
          const parca = olay.results[i]?.[0]?.transcript?.trim();
          if (parca) parcalar.push(parca);
        }
        const taninan = parcalar.join(" ").trim();
        if (taninan) {
          setMetin((onceki) => {
            const birlesik = onceki.trim()
              ? `${onceki.trim()} ${taninan}`
              : taninan;
            return birlesik.slice(0, MAKS_ANLATIM_UZUNLUGU);
          });
        }
      };

      tanima.onerror = () => {
        tanimaRef.current = null;
        setDinliyor(false);
      };

      tanima.onend = () => {
        tanimaRef.current = null;
        setDinliyor(false);
      };

      tanimaRef.current = tanima;
      setDinliyor(true);
      tanima.start();
    } catch {
      tanimaRef.current = null;
      setDinliyor(false);
    }
  }

  async function handleFormGonder(event: FormEvent) {
    event.preventDefault();
    const temiz = metin.trim();
    if (!temiz || yukleniyor || disabled) return;
    if (dinliyor) {
      dinlemeyiDurdur();
    }
    setYerelHata(null);
    try {
      const sonuc = await onGonder(temiz);
      if (sonuc === false) {
        setYerelHata(ADIMA_ANLAT_HATA_MESAJI);
        return;
      }
      setMetin("");
    } catch {
      setYerelHata(ADIMA_ANLAT_HATA_MESAJI);
    }
  }

  function handlePanelKapat() {
    if (dinliyor) {
      dinlemeyiDurdur();
    }
    onAcikDegis(false);
  }

  if (!acik) {
    return (
      <Button
        varyant="ikincil"
        ikon="/ikon/kalem.svg"
        disabled={disabled}
        onClick={() => onAcikDegis(true)}
      >
        Adım&apos;a anlat
      </Button>
    );
  }

  return (
    <div
      data-testid="adima-anlat-panel"
      className="mt-5 w-full rounded-[26px] border-[3px] border-cizgi bg-zemin p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-baslik text-[22px] font-extrabold text-metin-ana">
          Adım&apos;a anlat
        </p>
        <button
          type="button"
          onClick={handlePanelKapat}
          className="min-h-[44px] cursor-pointer rounded-[14px] border-2 border-cizgi bg-kart px-3.5 py-1.5 font-arayuz text-[15px] font-extrabold text-metin-ikincil hover:bg-sari-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
        >
          Kapat
        </button>
      </div>

      <p
        data-testid="yz-bilgi-satiri"
        className="mt-2.5 flex items-center gap-2 rounded-[14px] border border-cizgi/80 bg-kart px-3 py-2 font-arayuz text-[14px] font-bold leading-snug text-metin-ikincil"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className="h-4 w-4 shrink-0 text-mavi"
        >
          <circle
            cx="10"
            cy="10"
            r="8.5"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M10 9v4.5M10 6.3h.01"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <span>Adım bir yapay zekâ yardımcısıdır. Ödevinde sana yardım eder.</span>
      </p>

      <form onSubmit={handleFormGonder} className="mt-4 flex flex-col gap-3.5">
        <label
          htmlFor="adima-anlat-metin"
          className="font-arayuz text-[17px] font-bold text-metin-ikincil"
        >
          Nasıl düşündüğünü yaz
        </label>

        <textarea
          id="adima-anlat-metin"
          rows={3}
          maxLength={MAKS_ANLATIM_UZUNLUGU}
          value={metin}
          onChange={(e) => {
            setMetin(e.target.value);
            if (yerelHata) setYerelHata(null);
          }}
          disabled={yukleniyor || disabled}
          placeholder="Nasıl düşündüğünü yaz"
          className="w-full resize-none rounded-[20px] border-[3px] border-cizgi bg-kart px-4 py-3 font-okuma text-[20px] leading-[1.45] text-metin-ana placeholder:text-metin-ikincil/70 focus-visible:border-yesil focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/50 disabled:opacity-50"
        />

        <div className="flex flex-wrap items-center gap-3">
          {sesTanimaVar ? (
            <button
              type="button"
              disabled={yukleniyor || disabled}
              aria-pressed={dinliyor}
              onClick={handleMikrofonTikla}
              className={[
                "inline-flex min-h-[52px] cursor-pointer items-center justify-center rounded-[20px] border-[3px] px-5 py-2.5 font-baslik text-[20px] font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50",
                dinliyor
                  ? "border-mercan bg-mercan-acik text-metin-ana"
                  : "border-cizgi bg-kart text-yesil-koyu hover:bg-yesil-acik/50",
              ].join(" ")}
            >
              {dinliyor ? "Dinliyorum… Durdur" : "Konuş"}
            </button>
          ) : null}

          <Button
            type="submit"
            varyant="ana"
            ikon="/ikon/ok.svg"
            disabled={yukleniyor || disabled || metin.trim().length === 0}
          >
            Gönder
          </Button>
        </div>

        {(hataMesaji ?? yerelHata) ? (
          <p
            role="status"
            data-testid="adima-anlat-hata"
            className="rounded-[16px] border-2 border-sari bg-sari-acik px-3.5 py-2.5 font-arayuz text-[15px] font-bold leading-snug text-metin-ana"
          >
            {hataMesaji ?? yerelHata}
          </p>
        ) : null}
      </form>
    </div>
  );
}
