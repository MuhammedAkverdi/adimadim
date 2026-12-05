"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { GirisIkonu } from "@/components/giris/GirisIkonu";
import {
  gunlukSinirAboneOl,
  gunlukSinirOzetiAnlik,
  VARSAYILAN_GUNLUK_OZET,
} from "@/components/parent/gunlukSinir";
import { Chip, OdakToggle } from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import {
  AILE_GUNLUK_LIMIT,
  planAboneOl,
  planEtiketi,
  planOzetiAnlik,
  VARSAYILAN_PLAN_OZETI,
} from "@/lib/plan";
import {
  AVATAR_SECENEKLERI,
  cihazVerileriniSil,
  SINIF_SECENEKLERI,
  useProfil,
} from "@/lib/profil";
import { SES_ORNEK_METIN, type SesTercihi } from "@/lib/ses/ayar";
import { durdur } from "@/lib/ses/istemci";
import {
  sesliOkuVeyaDurdur,
  useOkunanMetin,
  useSesHazir,
  useSesTercihi,
} from "@/lib/ses/useSes";
import { AVATAR_BILGI, Avatar } from "./Avatar";

const SES_SECENEKLERI: readonly { deger: SesTercihi; etiket: string }[] = [
  { deger: "kadin", etiket: "Kadın sesi" },
  { deger: "erkek", etiket: "Erkek sesi" },
];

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

export type AyarlarKapsami = "veli" | "cocuk";

export interface AyarlarPaneliProps {
  acik: boolean;
  onKapat: () => void;
  kapsam?: AyarlarKapsami;
}

export function AyarlarPaneli({
  acik,
  onKapat,
  kapsam = "cocuk",
}: AyarlarPaneliProps) {
  const veliMi = kapsam === "veli";
  const router = useRouter();
  const baslikId = useId();
  const adInputId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);

  const [profil, profilGuncelle] = useProfil();
  const [sesTercihi, sesTercihiDegistir] = useSesTercihi();
  const sesHazir = useSesHazir();
  const okunan = useOkunanMetin();
  const ornekDinleniyor = okunan === SES_ORNEK_METIN;
  const odakModu = useOdak();

  const planOzeti = useSyncExternalStore(
    planAboneOl,
    planOzetiAnlik,
    () => VARSAYILAN_PLAN_OZETI,
  );
  const gunlukOzet = useSyncExternalStore(
    gunlukSinirAboneOl,
    gunlukSinirOzetiAnlik,
    () => VARSAYILAN_GUNLUK_OZET,
  );

  const [adTaslak, setAdTaslak] = useState<string | null>(null);
  const [silmeOnayiAcik, setSilmeOnayiAcik] = useState(false);
  const [cikiliyor, setCikiliyor] = useState(false);

  const kapat = () => {
    setAdTaslak(null);
    setSilmeOnayiAcik(false);
    onKapat();
  };

  // Panel açılınca odağı panele al.
  useEffect(() => {
    if (!acik) return;
    panelRef.current?.focus();
  }, [acik]);

  // Esc tuşu ile kapatma ve Tab odak tuzağı.
  useEffect(() => {
    if (!acik) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setAdTaslak(null);
        setSilmeOnayiAcik(false);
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

  // Panel kapandığında veya bileşen kalktığında örnek ses okumayı durdur.
  useEffect(() => {
    if (!acik) return;
    return () => {
      durdur();
    };
  }, [acik]);

  if (!acik) {
    return null;
  }

  function handleAdDegisimi(deger: string) {
    const kirpilmis = deger.slice(0, 20);
    setAdTaslak(kirpilmis);
    profilGuncelle({ ad: kirpilmis });
  }

  function handleVerileriSilOnayla() {
    cihazVerileriniSil();
    kapat();
    router.push("/");
  }

  async function handleCikis() {
    if (cikiliyor) return;
    setCikiliyor(true);
    try {
      await fetch("/api/veli-giris", { method: "DELETE" });
    } catch {
      // Ağ hatasında da açılış sayfasına dönülür.
    } finally {
      window.location.replace("/");
      setCikiliyor(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Karartılmış arka plan */}
      <div
        aria-hidden="true"
        data-testid="ayarlar-arkaplan"
        onClick={kapat}
        className="fixed inset-0 bg-metin-ana/35"
      />

      {/* Sağdan açılan çekmece */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={baslikId}
        tabIndex={-1}
        className={[
          "relative z-10 flex h-full w-full max-w-[440px] flex-col overflow-x-hidden overflow-y-auto bg-kart shadow-2xl focus:outline-none",
          odakModu ? "" : "transition-transform duration-200 ease-out",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {/* Üst çubuk */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b-2 border-cizgi bg-kart px-4 py-4 sm:px-6">
          <h2
            id={baslikId}
            className="font-baslik text-[26px] font-extrabold leading-tight text-metin-ana"
          >
            Profil ve ayarlar
          </h2>
          <button
            type="button"
            aria-label="Kapat"
            onClick={kapat}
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

        {/* Bölümler */}
        <div className="flex flex-1 flex-col divide-y divide-cizgi px-4 py-4 sm:px-6">
          {/* 1. Profil */}
          <section aria-labelledby="ayarlar-profil-baslik" className="space-y-5 py-4 first:pt-1">
            <h3
              id="ayarlar-profil-baslik"
              className="font-baslik text-[22px] font-extrabold text-metin-ana"
            >
              Profil
            </h3>

            <div className="flex flex-col items-center gap-4">
              <Avatar avatar={profil.avatar} boyut={96} />

              <div
                role="radiogroup"
                aria-label="Profil resmi"
                className="flex flex-wrap items-center justify-center gap-3"
              >
                {AVATAR_SECENEKLERI.map((avatarId) => {
                  const secili = profil.avatar === avatarId;
                  const bilgi = AVATAR_BILGI[avatarId];
                  return (
                    <button
                      key={avatarId}
                      type="button"
                      role="radio"
                      aria-checked={secili}
                      aria-label={bilgi.etiket}
                      onClick={() => profilGuncelle({ avatar: avatarId })}
                      className={[
                        "inline-flex cursor-pointer items-center justify-center rounded-full p-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
                        secili
                          ? "ring-[3px] ring-yesil-koyu"
                          : "ring-2 ring-transparent hover:ring-cizgi",
                      ].join(" ")}
                    >
                      <Avatar avatar={avatarId} boyut={52} dekoratif />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={adInputId}
                className="block font-arayuz text-[16px] font-extrabold text-metin-ana"
              >
                Adın
              </label>
              <input
                id={adInputId}
                type="text"
                maxLength={20}
                placeholder="Adını yaz"
                value={adTaslak ?? profil.ad}
                onChange={(e) => handleAdDegisimi(e.target.value)}
                onBlur={() => setAdTaslak(null)}
                className="w-full min-h-[48px] rounded-[18px] border-2 border-cizgi bg-zemin px-4 py-2.5 font-arayuz text-[17px] font-bold text-metin-ana placeholder:text-metin-ikincil/80 focus-visible:border-yesil focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/50"
              />
            </div>

            <div className="space-y-2">
              <p className="font-arayuz text-[16px] font-extrabold text-metin-ana">
                Sınıfın
              </p>
              <div
                role="radiogroup"
                aria-label="Sınıfın"
                className="grid grid-cols-2 gap-2 sm:grid-cols-4"
              >
                {SINIF_SECENEKLERI.map((sinif) => {
                  const secili = profil.sinif === sinif;
                  return (
                    <button
                      key={sinif}
                      type="button"
                      role="radio"
                      aria-checked={secili}
                      onClick={() => profilGuncelle({ sinif })}
                      className={[
                        "inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-[18px] border-2 px-3 font-arayuz text-[16px] font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
                        secili
                          ? "border-yesil bg-yesil text-metin-ters"
                          : "border-cizgi bg-zemin text-metin-ana hover:bg-yesil-acik/50",
                      ].join(" ")}
                    >
                      {sinif}. sınıf
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. Çalışma modu */}
          <section aria-labelledby="ayarlar-mod-baslik" className="space-y-3 py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3
                  id="ayarlar-mod-baslik"
                  className="font-baslik text-[22px] font-extrabold text-metin-ana"
                >
                  Çalışma modu
                </h3>
                <p className="text-[15px] text-metin-ikincil">
                  Daha sakin renkler ve hareketsiz ekran
                </p>
              </div>
              <OdakToggle />
            </div>

            <details className="rounded-[18px] border-2 border-cizgi bg-zemin px-4 py-3">
              <summary className="cursor-pointer font-arayuz text-[15px] font-extrabold text-yesil-koyu focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60">
                Neler değişir?
              </summary>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-metin-ikincil">
                <li>
                  Sade ekran: süsler, hareketler ve süre sayacı kapanır; kartın
                  üstünde tek adımlık &quot;Şimdi&quot; yönergesi görünür.
                </li>
                <li>
                  Büyük ve ferah yazı: sorular daha büyük ve kısa satırlarla
                  açılır, her yeni kart otomatik sesli okunur.
                </li>
                <li>
                  Satır satır okuma: okuma metinleri tek cümle halinde,
                  ileri-geri düğmeleriyle takip edilir.
                </li>
                <li>
                  Sık ve kısa mola: her 2 kartta bir 45 saniyelik hareket
                  molası verilir.
                </li>
              </ul>
            </details>
          </section>

          {/* 3. Adım'ın sesi */}
          <section aria-labelledby="ayarlar-ses-baslik" className="space-y-3 py-5">
            <div>
              <h3
                id="ayarlar-ses-baslik"
                className="font-baslik text-[22px] font-extrabold text-metin-ana"
              >
                Adım&apos;ın sesi
              </h3>
              <p className="text-[15px] text-metin-ikincil">
                Soruları ve ipuçlarını okuyacak sesi seçebilirsin.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <div
                role="radiogroup"
                aria-label="Adım'ın sesi"
                className="inline-flex min-w-0 flex-nowrap items-center gap-1 rounded-[20px] border-2 border-cizgi bg-zemin p-1"
              >
                {SES_SECENEKLERI.map((secenek) => {
                  const secili = sesTercihi === secenek.deger;
                  return (
                    <button
                      key={secenek.deger}
                      type="button"
                      role="radio"
                      aria-checked={secili}
                      onClick={() => {
                        if (ornekDinleniyor) {
                          durdur();
                        }
                        sesTercihiDegistir(secenek.deger);
                      }}
                      className={[
                        "inline-flex min-h-[44px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[16px] px-1.5 font-arayuz text-[15px] font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 sm:px-3",
                        secili
                          ? "bg-yesil text-metin-ters"
                          : "bg-transparent text-metin-ikincil hover:text-metin-ana",
                      ].join(" ")}
                    >
                      {secenek.etiket}
                    </button>
                  );
                })}
              </div>

              {sesHazir ? (
                <button
                  type="button"
                  aria-pressed={ornekDinleniyor}
                  onClick={() => sesliOkuVeyaDurdur(SES_ORNEK_METIN)}
                  className="inline-flex min-h-[48px] w-[132px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[20px] border-2 border-cizgi bg-kart px-2 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                >
                  <Image
                    src="/ikon/hoparlor.svg"
                    alt=""
                    width={16}
                    height={16}
                    unoptimized
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 object-contain"
                  />
                  <span>{ornekDinleniyor ? "Dinleniyor…" : "Dinle"}</span>
                </button>
              ) : null}
            </div>
          </section>

          {/* 4. Plan durumu (yalnız veli kapsamı) */}
          {veliMi ? (
            <section aria-labelledby="ayarlar-plan-baslik" className="space-y-3 py-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="ayarlar-plan-baslik"
                  className="font-baslik text-[22px] font-extrabold text-metin-ana"
                >
                  Plan durumu
                </h3>
                <Chip renk={planOzeti.tur === "ucretsiz" ? "sari" : "yesil"}>
                  {planEtiketi(planOzeti.tur)}
                </Chip>
              </div>

              <div className="space-y-1.5">
                <p className="font-baslik text-[20px] font-bold text-metin-ana">
                  Bugün {gunlukOzet.kullanilan}/{gunlukOzet.limit} ödev hakkı
                </p>
                <p className="text-[14px] leading-relaxed text-metin-ikincil">
                  {gunlukOzet.tur === "ucretsiz"
                    ? `Kalan günlük hak: ${gunlukOzet.kalan} ödev hakkı. Günde ${AILE_GUNLUK_LIMIT} ödeve kadar kullanım için Aile planına geçebilirsin.`
                    : `Aile planıyla günde ${AILE_GUNLUK_LIMIT} ödeve kadar ödev hazırlayabilirsin.`}
                </p>
              </div>

              <div className="pt-1">
                <Link
                  href="/fiyatlar"
                  onClick={kapat}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-[20px] border-2 border-cizgi bg-zemin px-5 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                >
                  Planları incele
                </Link>
              </div>
            </section>
          ) : null}

          {/* 5. Örnek ödevle dene */}
          <section aria-labelledby="ayarlar-demo-baslik" className="space-y-3 py-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="ayarlar-demo-baslik"
                className="font-baslik text-[22px] font-extrabold text-metin-ana"
              >
                Örnek ödevle dene
              </h3>
              <Chip renk="lila">İnternetsiz demo</Chip>
            </div>
            <p className="text-[14px] text-metin-ikincil">
              Fotoğraf yüklemeden çocuk ekranını görmek için hazır örneklerden
              birini aç.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cocuk/matematik?demo=1"
                onClick={kapat}
                className="inline-flex min-h-[48px] items-center justify-center rounded-[18px] bg-mavi-acik px-3 text-center font-baslik text-[17px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
              >
                Matematik örneği
              </Link>
              <Link
                href="/cocuk/turkce?demo=1"
                onClick={kapat}
                className="inline-flex min-h-[48px] items-center justify-center rounded-[18px] bg-lila-acik px-3 text-center font-baslik text-[17px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lila/60"
              >
                Türkçe örneği
              </Link>
              <Link
                href="/cocuk/fen?demo=1"
                onClick={kapat}
                className="inline-flex min-h-[48px] items-center justify-center rounded-[18px] bg-yesil-acik px-3 text-center font-baslik text-[17px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-yesil/60"
              >
                Fen örneği
              </Link>
              <Link
                href="/cocuk/sosyal?demo=1"
                onClick={kapat}
                className="inline-flex min-h-[48px] items-center justify-center rounded-[18px] bg-sari-acik px-3 text-center font-baslik text-[17px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sari/60"
              >
                Sosyal örneği
              </Link>
            </div>
          </section>

          {/* 6. Gizlilik (yalnız veli kapsamı) */}
          {veliMi ? (
            <section aria-labelledby="ayarlar-gizlilik-baslik" className="space-y-3 py-5">
              <h3
                id="ayarlar-gizlilik-baslik"
                className="font-baslik text-[22px] font-extrabold text-metin-ana"
              >
                Gizlilik
              </h3>
              <p className="text-[14px] leading-relaxed text-metin-ikincil">
                Fotoğraflar sunucuda saklanmaz; bilgiler yalnız bu cihazda
                tutulur.
              </p>

              {!silmeOnayiAcik ? (
                <button
                  type="button"
                  onClick={() => setSilmeOnayiAcik(true)}
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-[18px] border-2 border-mercan bg-mercan-acik/60 px-4 py-2 font-arayuz text-[15px] font-extrabold text-metin-ana hover:bg-mercan-acik focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                >
                  Bu cihazdaki verileri sil
                </button>
              ) : (
                <div
                  role="alert"
                  className="space-y-3 rounded-[20px] border-2 border-mercan bg-mercan-acik/70 p-4"
                >
                  <p className="text-[14px] font-bold text-metin-ana">
                    Bu cihazdaki profil, ödev ve tercih kayıtları kalıcı olarak
                    silinecek. Devam etmek istiyor musun?
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleVerileriSilOnayla}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[16px] bg-mercan px-4 py-2 font-arayuz text-[15px] font-extrabold text-metin-ters focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                    >
                      Evet, sil
                    </button>
                    <button
                      type="button"
                      onClick={() => setSilmeOnayiAcik(false)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[16px] border-2 border-cizgi bg-kart px-4 py-2 font-arayuz text-[15px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                    >
                      Vazgeç
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : null}

          {/* 7. Alt not */}
          <footer className="py-4">
            <p className="text-center font-arayuz text-[13px] font-bold text-metin-ikincil">
              Adım bir yapay zekâ yardımcısıdır.
            </p>
          </footer>

          {/* 8. Çıkış yap (yalnız veli kapsamı) */}
          {veliMi ? (
            <div className="py-4">
              <button
                type="button"
                onClick={handleCikis}
                disabled={cikiliyor}
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border-2 border-cizgi bg-kart px-4 py-2 font-arayuz text-[16px] font-extrabold text-metin-ana hover:border-yesil focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <GirisIkonu tur="cikis" className="h-5 w-5 shrink-0" />
                <span>Çıkış yap</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
