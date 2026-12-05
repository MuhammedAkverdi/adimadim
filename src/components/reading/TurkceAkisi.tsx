"use client";

import { useCallback, useEffect, useState } from "react";
import { KartGezinme } from "@/components/child/KartGezinme";
import { useGeriSayim } from "@/components/child/useGeriSayim";
import { Button, Card, Chip, Mascot, OdakToggle, StepTrack, TopBar } from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import { MOLA_GRUP_BOYUTU } from "@/lib/check";
import { dersEtiketi } from "@/lib/ders";
import {
  aktifOturumKartBasladiMi,
  devamDurumuOku,
  odevImzasiOlustur,
  oturumMetaYaz,
} from "@/lib/session/devam";
import {
  aktifOturum,
  olayEkle,
  olayEkleSimdi,
  oturumBaslat,
  oturumuBitir,
} from "@/lib/session/oturum";
import type { Odev } from "@/lib/types";
import { OkumaPaneli } from "./OkumaPaneli";
import { sesiDurdur } from "./sesliOku";
import { type CozulenCevap, SoruKarti } from "./SoruKarti";

const MOLA_SURESI_SN = 60;
const ODAK_MOLA_SURESI_SN = 45;
const ODAK_MOLA_BEKLEME_SN = 15;
const ODAK_MOLA_GRUP_BOYUTU = 2;

function sureBicimle(saniye: number): string {
  const guvenli = Math.max(0, Math.floor(saniye));
  const dakika = Math.floor(guvenli / 60);
  const kalan = guvenli % 60;
  return `${dakika}:${String(kalan).padStart(2, "0")}`;
}

export interface TurkceAkisiProps {
  /** `odevDogrula`'dan geçmiş ödev (Türkçe, Fen Bilimleri veya Sosyal Bilgiler). */
  odev: Odev;
  /** Demo ödevi (`?demo=1`) gerçek ödev oturumundan ayrı imzayla ayrılır. */
  demoModu?: boolean;
  /** Son soru bitip oturum kapatıldıktan sonra çağrılır. */
  onBitir?: () => void;
}

type Asama =
  | { ad: "okuma" }
  | { ad: "soru"; sira: number }
  | { ad: "mola"; sonrakiSira: number; molaSayisi: number }
  | { ad: "bitti" };

export function TurkceAkisi({
  odev,
  demoModu = false,
  onBitir,
}: TurkceAkisiProps) {
  const [baslangic] = useState(() => {
    const devam = devamDurumuOku(odev, demoModu);
    const kartBasladi = aktifOturumKartBasladiMi(odev, devam.oturumId);
    return { ...devam, kartBasladi };
  });
  const [asama, setAsama] = useState<Asama>(() => {
    if (baslangic.oturumId && baslangic.kartBasladi) {
      return { ad: "soru", sira: baslangic.soruIndeks };
    }
    return odev.metin ? { ad: "okuma" } : { ad: "soru", sira: 0 };
  });
  const [cozulenSoruIndeksleri, setCozulenSoruIndeksleri] = useState<number[]>(
    () => (baslangic.oturumId ? baslangic.cozulenler : []),
  );
  const [cozulenCevaplar, setCozulenCevaplar] = useState<
    Record<number, CozulenCevap>
  >({});
  const odakModu = useOdak();
  const molaSuresiSn = odakModu ? ODAK_MOLA_SURESI_SN : MOLA_SURESI_SN;

  useEffect(() => {
    const imza = odevImzasiOlustur(odev, demoModu);
    const devam = devamDurumuOku(odev, demoModu);
    const mevcutAktif = aktifOturum();

    if (devam.oturumId && mevcutAktif?.id === devam.oturumId) {
      if (aktifOturumKartBasladiMi(odev, devam.oturumId)) {
        oturumMetaYaz(imza, devam.soruIndeks);
      } else {
        oturumMetaYaz(imza);
        if (!odev.metin) {
          olayEkle({
            tip: "kart_basladi",
            soru_id: odev.sorular[0].id,
            zaman: Date.now(),
          });
          oturumMetaYaz(imza, 0);
        }
      }
      return;
    }

    oturumBaslat(odev.ders, Date.now());
    // Okuma metni yoksa ilk soru hemen açılır.
    if (!odev.metin) {
      olayEkle({
        tip: "kart_basladi",
        soru_id: odev.sorular[0].id,
        zaman: Date.now(),
      });
      oturumMetaYaz(imza, 0);
    } else {
      oturumMetaYaz(imza);
    }
  }, [odev, demoModu]);

  useEffect(() => {
    return () => {
      sesiDurdur();
    };
  }, []);

  const soruyaGec = useCallback(
    (sira: number) => {
      olayEkle({
        tip: "kart_basladi",
        soru_id: odev.sorular[sira].id,
        zaman: Date.now(),
      });
      oturumMetaYaz(odevImzasiOlustur(odev, demoModu), sira);
      setAsama({ ad: "soru", sira });
    },
    [odev, demoModu],
  );

  const molaSonrakiSira = asama.ad === "mola" ? asama.sonrakiSira : null;
  const molaAnahtar =
    asama.ad === "mola"
      ? `${odev.ders}-mola-${asama.molaSayisi}`
      : `${odev.ders}-mola-0`;

  const molaBitir = useCallback(() => {
    if (molaSonrakiSira === null) return;
    sesiDurdur();
    olayEkleSimdi({ tip: "mola_bitti" });
    soruyaGec(molaSonrakiSira);
  }, [molaSonrakiSira, soruyaGec]);

  const molaSayaci = useGeriSayim({
    toplamSn: molaSuresiSn,
    aktif: asama.ad === "mola",
    anahtar: `${molaAnahtar}-${molaSuresiSn}`,
    onSureBitti: molaBitir,
  });

  function geriGit(sira: number) {
    sesiDurdur();
    if (sira > 0) {
      soruyaGec(sira - 1);
    } else if (odev.metin) {
      setAsama({ ad: "okuma" });
    }
  }

  function ileriGit(sira: number) {
    if (sira >= odev.sorular.length - 1) return;
    sesiDurdur();
    soruyaGec(sira + 1);
  }

  function adimSec(indeks: number) {
    if (
      !Number.isInteger(indeks) ||
      indeks < 0 ||
      indeks >= odev.sorular.length
    ) {
      return;
    }
    if (asama.ad !== "soru" || asama.sira === indeks) return;
    sesiDurdur();
    soruyaGec(indeks);
  }

  function soruCozuldu(sira: number, kayit: CozulenCevap) {
    setCozulenSoruIndeksleri((onceki) =>
      onceki.includes(sira) ? onceki : [...onceki, sira],
    );
    setCozulenCevaplar((onceki) => ({
      ...onceki,
      [sira]: kayit,
    }));
  }

  function sonraki(sira: number, sonuc: { cozuldu: boolean } = { cozuldu: true }) {
    sesiDurdur();
    if (sonuc.cozuldu) {
      setCozulenSoruIndeksleri((onceki) =>
        onceki.includes(sira) ? onceki : [...onceki, sira],
      );
    }
    const sonrakiSira = sira + 1;
    const molaGrupBoyutu = odakModu ? ODAK_MOLA_GRUP_BOYUTU : MOLA_GRUP_BOYUTU;
    if (sonrakiSira < odev.sorular.length) {
      if (sonrakiSira % molaGrupBoyutu === 0) {
        olayEkleSimdi({ tip: "mola_basladi" });
        oturumMetaYaz(odevImzasiOlustur(odev, demoModu), sonrakiSira);
        setAsama({
          ad: "mola",
          sonrakiSira,
          molaSayisi: Math.floor(sonrakiSira / molaGrupBoyutu),
        });
      } else {
        soruyaGec(sonrakiSira);
      }
    } else {
      oturumuBitir(Date.now());
      setAsama({ ad: "bitti" });
      onBitir?.();
    }
  }

  if (asama.ad === "mola") {
    const oran = Math.max(0, Math.min(1, molaSayaci.kalanSn / molaSuresiSn));
    const yaricap = 44;
    const cevre = 2 * Math.PI * yaricap;
    const cizgiBosluk = cevre * (1 - oran);
    const kalanKart = Math.max(
      1,
      odev.sorular.length - cozulenSoruIndeksleri.length,
    );
    const gecenSn = Math.max(0, molaSuresiSn - molaSayaci.kalanSn);
    const beklemeKalanSn = Math.max(0, ODAK_MOLA_BEKLEME_SN - gecenSn);
    const hazirimEtkin = !odakModu || beklemeKalanSn === 0;

    return (
      <div
        className={[
          "relative flex h-[100dvh] flex-col overflow-hidden",
          odakModu ? "bg-zemin" : "bg-mavi-acik",
        ].join(" ")}
      >
        <TopBar kompakt className="shrink-0">
          <OdakToggle className="!min-h-[38px] !py-1.5 sm:!min-h-[40px]" />
        </TopBar>

        <div className="mx-auto flex w-full max-w-[820px] shrink-0 justify-center px-4 pt-1 sm:px-6">
          {odakModu ? (
            <span
              data-testid="kalan-kart"
              className="font-arayuz text-[18px] font-extrabold text-metin-ana"
            >
              {`${kalanKart} kart kaldı`}
            </span>
          ) : (
            <StepTrack
              toplam={odev.sorular.length}
              simdiki={Math.min(asama.sonrakiSira + 1, odev.sorular.length)}
              cozulenler={cozulenSoruIndeksleri}
            />
          )}
        </div>

        <main className="mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col items-center justify-center-safe gap-8 overflow-y-auto px-4 py-6 sm:px-6 md:flex-row">
          {!odakModu ? <Mascot hal="sevincli" boyut={220} /> : null}

          <div className="flex max-w-[520px] flex-col items-center text-center md:items-start md:text-left">
            <h1 className="font-baslik text-[36px] font-extrabold leading-tight text-metin-ana sm:text-[56px]">
              Mola zamanı!
            </h1>
            <p
              className={
                odakModu
                  ? "mt-4 max-w-[30ch] font-okuma text-[26px] leading-[1.7] text-metin-ana sm:text-[32px]"
                  : "mt-3 font-okuma text-[20px] leading-[1.5] text-metin-ana sm:text-[26px]"
              }
            >
              {odakModu
                ? "Ayağa kalk, kollarını yukarı uzat."
                : "Derin bir nefes al, yavaşça ver. Ayağa kalk, kollarını yukarı uzat ve bir yudum su iç."}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-5 md:justify-start">
              <div
                role="timer"
                aria-label={`Mola kalan süre ${sureBicimle(molaSayaci.kalanSn)}`}
                className="relative flex h-[108px] w-[108px] shrink-0 items-center justify-center"
              >
                <svg
                  viewBox="0 0 104 104"
                  className="h-full w-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="52"
                    cy="52"
                    r={yaricap}
                    fill="none"
                    stroke="var(--bg-kart)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="52"
                    cy="52"
                    r={yaricap}
                    fill="none"
                    stroke="var(--mavi)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={cevre}
                    strokeDashoffset={cizgiBosluk}
                  />
                </svg>
                <span className="absolute font-baslik text-[26px] font-extrabold text-metin-ana tabular-nums">
                  {sureBicimle(molaSayaci.kalanSn)}
                </span>
              </div>

              <p className="font-arayuz text-[18px] font-bold text-metin-ikincil">
                {odakModu && !hazirimEtkin
                  ? `${beklemeKalanSn} sn sonra Hazırım açılır.`
                  : "Mola bitince kaldığın yerden devam ederiz."}
              </p>
            </div>

            <div className="mt-8">
              <Button
                varyant="ikincil"
                ikon="/ikon/ok.svg"
                disabled={!hazirimEtkin}
                onClick={molaBitir}
              >
                {odakModu ? "Hazırım" : "Hazırım, devam"}
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-zemin">
      <TopBar kompakt className="shrink-0">
        <OdakToggle className="!min-h-[38px] !py-1.5 sm:!min-h-[40px]" />
      </TopBar>
      {asama.ad === "okuma" && odev.metin ? (
        <main className="mx-auto flex min-h-0 w-full max-w-[1080px] flex-1 flex-col items-center gap-4 px-4 pt-2 pb-5 sm:px-6">
          <Card className="min-h-0 w-full min-w-0 flex-1 overflow-y-auto">
            {!odakModu ? (
              <div className="mb-5">
                <Chip renk="lila">{`${dersEtiketi(odev.ders)} · Okuduğunu anlama`}</Chip>
              </div>
            ) : null}
            <OkumaPaneli
              metin={odev.metin}
              onTamamla={odakModu ? () => soruyaGec(0) : undefined}
            />
          </Card>
          {!odakModu ? (
            <Button
              ikon="/ikon/ok.svg"
              onClick={() => soruyaGec(0)}
              className="max-w-full shrink-0"
            >
              Okudum, sorulara geç
            </Button>
          ) : null}
        </main>
      ) : asama.ad === "soru" ? (
        <>
          <div className="mx-auto flex w-full max-w-[960px] shrink-0 items-center px-3 pt-0.5 pb-0.5 sm:px-6 sm:pt-1 sm:pb-1">
            <KartGezinme
              geriMumkun={asama.sira > 0 || Boolean(odev.metin)}
              ileriMumkun={asama.sira < odev.sorular.length - 1}
              onGeri={() => geriGit(asama.sira)}
              onIleri={() => ileriGit(asama.sira)}
              className="shrink-0"
              orta={
                odakModu ? (
                  <span
                    data-testid="kalan-kart"
                    className="font-arayuz text-[15px] font-extrabold text-metin-ana sm:text-[17px]"
                  >
                    {`${Math.max(1, odev.sorular.length - cozulenSoruIndeksleri.length)} kart kaldı`}
                  </span>
                ) : (
                  <StepTrack
                    toplam={odev.sorular.length}
                    simdiki={asama.sira + 1}
                    cozulenler={cozulenSoruIndeksleri}
                    onAdimSec={adimSec}
                  />
                )
              }
            />
          </div>
          <main className="mx-auto flex min-h-0 w-full max-w-[960px] flex-1 flex-col items-center px-3 pt-1 pb-2 sm:px-6 sm:pt-1.5 sm:pb-3">
            <div className="flex min-h-0 w-full flex-1 flex-col pb-1.5 sm:pb-2">
              <SoruKarti
                key={`${asama.sira}:${odev.sorular[asama.sira].id}`}
                soru={odev.sorular[asama.sira]}
                ders={odev.ders}
                metin={odev.metin}
                sonSoruMu={asama.sira === odev.sorular.length - 1}
                cozulduMu={cozulenSoruIndeksleri.includes(asama.sira)}
                cozulenCevap={cozulenCevaplar[asama.sira]}
                onCozuldu={(kayit) => soruCozuldu(asama.sira, kayit)}
                onSonraki={(sonuc) => sonraki(asama.sira, sonuc)}
              />
            </div>
          </main>
        </>
      ) : (
        <main className="mx-auto flex min-h-0 w-full max-w-[820px] flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6">
          <p className="text-[26px] font-bold">Çalışman bitti…</p>
        </main>
      )}
    </div>
  );
}
