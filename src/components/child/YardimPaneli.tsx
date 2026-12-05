"use client";

import { useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
  type TransitionEvent,
} from "react";
import { useOdak } from "@/components/ui/useOdak";

const KAPANMA_SURESI_MS = 260;
const ACILMA_YEDEK_SURESI_MS = 60;

const ODAKLANABILIR_SECICI = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "summary",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

function odaklanabilirOgeleriAl(kapsayici: HTMLElement): HTMLElement[] {
  return Array.from(
    kapsayici.querySelectorAll<HTMLElement>(ODAKLANABILIR_SECICI),
  ).filter(
    (oge) =>
      !oge.hasAttribute("disabled") &&
      oge.getAttribute("aria-hidden") !== "true" &&
      !oge.closest("[hidden], [inert]"),
  );
}

function ustCubukAltKenarOlc(): number | null {
  if (typeof document === "undefined") return null;
  const ustCubuk = document.querySelector("header");
  if (!ustCubuk) return null;
  const alt = Math.round(ustCubuk.getBoundingClientRect().bottom);
  return alt > 0 ? alt : null;
}

function ustCubukAboneOl(bildir: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("resize", bildir);
  let gozlemci: ResizeObserver | null = null;
  if (typeof ResizeObserver === "function") {
    const ustCubuk = document.querySelector("header");
    if (ustCubuk) {
      gozlemci = new ResizeObserver(bildir);
      gozlemci.observe(ustCubuk);
    }
  }
  return () => {
    window.removeEventListener("resize", bildir);
    gozlemci?.disconnect();
  };
}

function ustCubukSunucuDeger(): number | null {
  return null;
}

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

  const [oncekiAcik, setOncekiAcik] = useState(acik);
  const [kapaniyor, setKapaniyor] = useState(false);
  const [girildi, setGirildi] = useState(animasyonsuz && acik);

  if (acik !== oncekiAcik) {
    setOncekiAcik(acik);
    if (acik) {
      setKapaniyor(false);
      setGirildi(animasyonsuz);
    } else if (!animasyonsuz) {
      setKapaniyor(true);
      setGirildi(false);
    } else {
      setKapaniyor(false);
      setGirildi(false);
    }
  }

  useEffect(() => {
    if (!acik || animasyonsuz) return;
    let tamamlandi = false;
    let frame: number | null = null;
    let yedekZamanlayici: number | null = null;

    const temizle = () => {
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
      if (yedekZamanlayici !== null) {
        window.clearTimeout(yedekZamanlayici);
        yedekZamanlayici = null;
      }
    };

    const girisiTamamla = () => {
      if (tamamlandi) return;
      tamamlandi = true;
      temizle();
      setGirildi(true);
    };

    frame = window.requestAnimationFrame(girisiTamamla);
    if (!tamamlandi) {
      yedekZamanlayici = window.setTimeout(
        girisiTamamla,
        ACILMA_YEDEK_SURESI_MS,
      );
    }

    return () => {
      tamamlandi = true;
      temizle();
    };
  }, [acik, animasyonsuz]);

  useEffect(() => {
    if (!kapaniyor || animasyonsuz) return;
    const zamanlayici = window.setTimeout(() => {
      setKapaniyor(false);
    }, KAPANMA_SURESI_MS);
    return () => window.clearTimeout(zamanlayici);
  }, [kapaniyor, animasyonsuz]);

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
        return;
      }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const ogeler = odaklanabilirOgeleriAl(panel);
      if (ogeler.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const ilk = ogeler[0];
      const son = ogeler[ogeler.length - 1];
      const aktif = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!aktif || !panel.contains(aktif) || aktif === panel || aktif === ilk) {
          e.preventDefault();
          son.focus();
        }
      } else if (!aktif || !panel.contains(aktif) || aktif === son) {
        e.preventDefault();
        ilk.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [acik, onKapat]);

  const domda = acik || (!animasyonsuz && kapaniyor);

  const ustCubukAbone = useCallback(
    (bildir: () => void) => (domda ? ustCubukAboneOl(bildir) : () => {}),
    [domda],
  );
  const ustCubukAl = useCallback(
    () => (domda ? ustCubukAltKenarOlc() : null),
    [domda],
  );
  const ustBosluk = useSyncExternalStore(
    ustCubukAbone,
    ustCubukAl,
    ustCubukSunucuDeger,
  );

  if (!domda) {
    return null;
  }

  const acikKonumda = animasyonsuz ? acik : acik && girildi;

  function handleTransitionEnd(e: TransitionEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget && !acik && kapaniyor) {
      setKapaniyor(false);
    }
  }

  return (
    <div
      data-testid="yardim-kapsayici"
      style={ustBosluk !== null ? { top: `${ustBosluk}px` } : undefined}
      className={[
        "fixed inset-x-0 bottom-0 top-[52px] z-50 flex justify-end overflow-hidden sm:top-[60px]",
        !acik ? "pointer-events-none" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        aria-hidden="true"
        data-testid="yardim-arkaplan"
        onClick={acik ? onKapat : undefined}
        className={[
          "absolute inset-0 bg-metin-ana/20",
          animasyonsuz
            ? ""
            : [
                "transition-opacity duration-[250ms] ease-out",
                acikKonumda ? "opacity-100" : "opacity-0",
              ].join(" "),
        ]
          .filter(Boolean)
          .join(" ")}
      />

      <div
        ref={panelRef}
        id={id}
        role={acik ? "dialog" : undefined}
        aria-modal={acik ? "true" : undefined}
        aria-hidden={acik ? undefined : true}
        aria-labelledby={acik ? baslikId : undefined}
        data-testid="yardim-bolumu"
        tabIndex={-1}
        onTransitionEnd={handleTransitionEnd}
        className={[
          "relative z-10 flex h-full w-full flex-col overflow-x-hidden overflow-y-auto border-t-2 border-cizgi bg-kart shadow-2xl focus:outline-none sm:max-w-[440px] sm:border-l-2",
          animasyonsuz
            ? ""
            : [
                "transition-transform duration-[250ms] ease-out",
                acikKonumda ? "translate-x-0" : "translate-x-full",
              ].join(" "),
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
