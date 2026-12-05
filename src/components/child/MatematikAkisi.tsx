"use client";

import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import {
  type FormEvent,
  type ReactNode,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  AnswerBox,
  Button,
  Card,
  Chip,
  Mascot,
  OdakToggle,
  StarBurst,
  StepTrack,
  StickyNote,
  Timer,
  TopBar,
} from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import {
  akisBaslat,
  akisReducer,
  cevapKontrolDetay,
  MAKS_YANLIS_DENEME,
} from "@/lib/check";
import { durdur } from "@/lib/ses/istemci";
import {
  sesliOkuVeyaDurdur,
  tercihliOnYukle,
  tercihliSesliOku,
  useOkunanMetin,
  useSesHazir,
} from "@/lib/ses/useSes";
import type { IpucuSeviyesi, Odev, OturumOlayi } from "@/lib/types";
import { ADIMA_ANLAT_HATA_MESAJI, AdimaAnlat } from "./AdimaAnlat";
import { AdimBalonu } from "./AdimBalonu";
import {
  canliIpucuDetayliIste,
  defterKontrolIste,
  type IpucuYonlendirme,
  veliYonlendirmesiMi,
} from "./canliAi";
import { DefterKamera } from "./DefterKamera";
import { KartGezinme } from "./KartGezinme";
import { YardimPaneli } from "./YardimPaneli";
import {
  BOS_CEVAP_MESAJ,
  CEVAP_BEKLEME_MESAJ,
  DEFTER_BEKLEME_MESAJ,
  DEFTER_BUTON_METNI,
  DEFTER_OKU_BEKLEME_MESAJ,
  DEFTER_OKU_BUTON_METNI,
  DEFTER_OKU_HATA_MESAJ,
  DEFTER_VELI_BUTON_METNI,
  DEFTER_YONERGE_METNI,
  type DefterKontrolKarari,
  defterOkuMesajiniOlustur,
  kendinCevapKontrolEt,
  kendinDefterKontrolEt,
  yerelKendinCevapKontrol,
} from "./defterKontrol";
import { OdevSayfasi } from "./OdevSayfasi";
import { SoruGorseli, soruOkumaMetniOlustur } from "./SoruGorseli";
import { TasmaSolmasi } from "./TasmaSolmasi";
import { useGeriSayim } from "./useGeriSayim";

export const KART_SURESI_SN = 120;
export const MOLA_SURESI_SN = 60;
export const ODAK_MOLA_SURESI_SN = 45;
export const ODAK_MOLA_BEKLEME_SN = 15;
export const ODAK_MOLA_GRUP_BOYUTU = 2;
const ORTA_UZUN_SORU_ESIGI = 120;
const UZUN_SORU_ESIGI = 200;

export interface MatematikAkisiProps {
  odev: Odev;
  baslangicSoruIndeks?: number;
  baslangicCozulenler?: readonly number[];
  demoModu?: boolean;
  onOlay?: (olay: OturumOlayi) => void;
  onBitir?: () => void;
}

const DEMO_MATEMATIK_BASLIK = "Eşit Paylaşım ve Kalansız Bölme Alıştırması";

function fixtureOdevMi(odev: Odev): boolean {
  return (
    odev.baslik === DEMO_MATEMATIK_BASLIK &&
    odev.sorular.length > 0 &&
    odev.sorular.every((soru) => soru.id.startsWith("mat-bolme-"))
  );
}

function sureBicimle(saniye: number): string {
  const guvenli = Math.max(0, Math.floor(saniye));
  const dakika = Math.floor(guvenli / 60);
  const kalan = guvenli % 60;
  return `${dakika}:${String(kalan).padStart(2, "0")}`;
}

function IpucuBalonu({
  seviye,
  toplam,
  children,
  className = "",
}: {
  seviye: number;
  toplam: number;
  children: ReactNode;
  className?: string;
}) {
  const guvenliToplam = Math.min(Math.max(Math.round(toplam), 1), 3);
  const guvenliSeviye = Math.min(
    Math.max(Math.round(Number.isFinite(seviye) ? seviye : 1), 1),
    guvenliToplam,
  );
  const noktalar = Array.from({ length: guvenliToplam }, (_, idx) => idx + 1);

  return (
    <div
      className={[
        "rounded-[40px] border-4 border-sari bg-kart p-7 sm:p-10",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mb-5 flex items-center gap-3.5">
        <span className="inline-flex items-center rounded-[20px] bg-sari px-4 py-1.5 font-arayuz text-[16px] font-extrabold leading-none text-metin-ana">
          {`İpucu ${guvenliSeviye} / ${guvenliToplam}`}
        </span>
        <div className="inline-flex items-center gap-2" aria-hidden="true">
          {noktalar.map((nokta) => (
            <span
              key={nokta}
              data-testid="hint-dot"
              data-filled={nokta <= guvenliSeviye ? "true" : "false"}
              className={[
                "h-3 w-3 rounded-full",
                nokta <= guvenliSeviye ? "bg-sari" : "bg-cizgi",
              ].join(" ")}
            />
          ))}
        </div>
      </div>
      <div className="text-metin-ana">{children}</div>
    </div>
  );
}

export function MatematikAkisi({
  odev,
  baslangicSoruIndeks = 0,
  baslangicCozulenler,
  demoModu,
  onOlay,
  onBitir,
}: MatematikAkisiProps) {
  const [durum, dispatch] = useReducer(
    (onceki: Parameters<typeof akisReducer>[0], eylem: Parameters<typeof akisReducer>[1]) =>
      akisReducer(onceki, eylem),
    {
      sorular: odev.sorular,
      baslangic: baslangicSoruIndeks,
      cozulenler: baslangicCozulenler,
    },
    ({ sorular, baslangic, cozulenler }) =>
      akisBaslat(sorular, baslangic, cozulenler),
  );
  const [girdi, setGirdi] = useState("");
  const [molaSayacAnahtari, setMolaSayacAnahtari] = useState(0);
  const [kartSayacAnahtari, setKartSayacAnahtari] = useState(0);
  const [balonMesaj, setBalonMesaj] = useState<string | null>(null);
  const [balonAltMesaj, setBalonAltMesaj] = useState<string | null>(null);
  const [balonYonlendirme, setBalonYonlendirme] =
    useState<IpucuYonlendirme | null>(null);
  const [balonYukleniyor, setBalonYukleniyor] = useState(false);
  const [anlatBalonMesaj, setAnlatBalonMesaj] = useState<string | null>(null);
  const [anlatBalonYonlendirme, setAnlatBalonYonlendirme] =
    useState<IpucuYonlendirme | null>(null);
  const [anlatBalonYukleniyor, setAnlatBalonYukleniyor] = useState(false);
  const [anlatHata, setAnlatHata] = useState<string | null>(null);
  const [defterOkuYukleniyor, setDefterOkuYukleniyor] = useState(false);
  const [defterOkuMesaj, setDefterOkuMesaj] = useState<string | null>(null);
  const [oncekiCanliIpuclari, setOncekiCanliIpuclari] = useState<string[]>([]);
  const [adimaAnlatAcik, setAdimaAnlatAcik] = useState(false);
  const [yardimAcik, setYardimAcik] = useState(false);
  const [kendinDefterYukleniyor, setKendinDefterYukleniyor] = useState(false);
  const [kendinBeklemeMetni, setKendinBeklemeMetni] = useState(
    DEFTER_BEKLEME_MESAJ,
  );
  const [kendinBosUyari, setKendinBosUyari] = useState(false);
  const [kendinBalonMesaj, setKendinBalonMesaj] = useState<string | null>(null);
  const [kendinBalonAltMesaj, setKendinBalonAltMesaj] = useState<string | null>(
    null,
  );
  const [defterHata, setDefterHata] = useState<string | null>(null);
  const [defterTesvik, setDefterTesvik] = useState<string | null>(null);
  const [dogruYazilis, setDogruYazilis] = useState<string | null>(null);
  const [cozulenCevaplar, setCozulenCevaplar] = useState<
    Record<number, { cevap: string; dogruYazilis?: string }>
  >({});
  const [odakMolaAcik, setOdakMolaAcik] = useState(false);
  const [odakMolaSayisi, setOdakMolaSayisi] = useState(0);
  const [cevapOdaklandi, setCevapOdaklandi] = useState(false);

  const canliAbortRef = useRef<AbortController | null>(null);
  const yardimBtnRef = useRef<HTMLButtonElement | null>(null);
  const sonOtomatikOkunanKartRef = useRef<string | null>(null);
  const cevapOdaklaRef = useRef(false);

  const onOlayRef = useRef(onOlay);
  useEffect(() => {
    onOlayRef.current = onOlay;
  }, [onOlay]);

  const olayBildir = useCallback((olay: OturumOlayi) => {
    onOlayRef.current?.(olay);
  }, []);

  const sesliOkumaVar = useSesHazir();
  const okunan = useOkunanMetin();
  const odakModu = useOdak();
  const azaltilmisHareket = useReducedMotion();
  const sadeGecis = Boolean(azaltilmisHareket || odakModu);

  const aktifSoru = odev.sorular[durum.soruIndeks] ?? odev.sorular[0];
  const soruOkumaMetni = soruOkumaMetniOlustur(aktifSoru);
  const aktifMikroAdim =
    aktifSoru.mikro_adimlar[durum.mikroAdimIndeks] ??
    aktifSoru.mikro_adimlar[0];
  const ipuclari = aktifMikroAdim.sokratik_ipuclari;
  const ipucuSayisi = ipuclari.length;

  // Her yeni kart açıldığında kart_basladi olayını bildir
  const sonBaslayanKartRef = useRef<string | null>(null);
  useEffect(() => {
    if (durum.asama === "kart" && aktifSoru) {
      const kartAnahtari = `${durum.soruIndeks}:${aktifSoru.id}`;
      if (sonBaslayanKartRef.current !== kartAnahtari) {
        sonBaslayanKartRef.current = kartAnahtari;
        olayBildir({
          tip: "kart_basladi",
          soru_id: aktifSoru.id,
          zaman: Date.now(),
        });
      }
    }
  }, [durum.asama, durum.soruIndeks, aktifSoru, olayBildir]);

  // Kart veya ipucu görünür olunca metni önden ses önbelleğine getir
  const aktifIpucuMetni =
    durum.asama === "ipucu" && durum.ipucuSeviyesi > 0
      ? (ipuclari[durum.ipucuSeviyesi - 1] ?? null)
      : null;

  useEffect(() => {
    if (durum.asama === "kart" && soruOkumaMetni) {
      void tercihliOnYukle(soruOkumaMetni);
    } else if (aktifIpucuMetni) {
      void tercihliOnYukle(aktifIpucuMetni);
    }
  }, [durum.asama, soruOkumaMetni, aktifIpucuMetni]);

  // Odak modunda yeni kart açılınca soru metni bir kez otomatik okunur
  useEffect(() => {
    if (!odakModu) {
      sonOtomatikOkunanKartRef.current = null;
      return;
    }
    if (
      durum.asama === "kart" &&
      !odakMolaAcik &&
      soruOkumaMetni &&
      sesliOkumaVar
    ) {
      const kartAnahtari = `${durum.soruIndeks}:${aktifSoru.id}`;
      if (sonOtomatikOkunanKartRef.current !== kartAnahtari) {
        sonOtomatikOkunanKartRef.current = kartAnahtari;
        void tercihliSesliOku(soruOkumaMetni);
      }
    }
  }, [odakModu, durum.asama, durum.soruIndeks, odakMolaAcik, aktifSoru.id, soruOkumaMetni, sesliOkumaVar]);

  useEffect(() => {
    if (durum.asama === "kart" && !yardimAcik && cevapOdaklaRef.current) {
      cevapOdaklaRef.current = false;
      const kutu = document.getElementById(
        "cevap-kutusu",
      ) as HTMLInputElement | null;
      kutu?.focus();
    }
  }, [durum.asama, yardimAcik]);

  // Sayfadan çıkılırken sesli okumayı ve devam eden canlı AI isteklerini durdur
  useEffect(() => {
    return () => {
      durdur();
      canliAbortRef.current?.abort();
      canliAbortRef.current = null;
    };
  }, []);

  const canliDurumuSifirla = useCallback((tamSifirla: boolean) => {
    canliAbortRef.current?.abort();
    canliAbortRef.current = null;
    setBalonMesaj(null);
    setBalonAltMesaj(null);
    setBalonYonlendirme(null);
    setBalonYukleniyor(false);
    setAnlatBalonMesaj(null);
    setAnlatBalonYonlendirme(null);
    setAnlatBalonYukleniyor(false);
    setAnlatHata(null);
    setDefterOkuYukleniyor(false);
    setDefterOkuMesaj(null);
    setKendinDefterYukleniyor(false);
    setKendinBosUyari(false);
    setKendinBalonMesaj(null);
    setKendinBalonAltMesaj(null);
    setDefterHata(null);
    if (tamSifirla) {
      setOncekiCanliIpuclari([]);
      setAdimaAnlatAcik(false);
      setYardimAcik(false);
      setDefterTesvik(null);
      setDogruYazilis(null);
    }
  }, []);

  const molaGorunur = durum.asama === "mola" || odakMolaAcik;
  const molaSuresiSn = odakModu ? ODAK_MOLA_SURESI_SN : MOLA_SURESI_SN;

  const kartSayaci = useGeriSayim({
    toplamSn: KART_SURESI_SN,
    aktif: !odakModu && (durum.asama === "kart" || durum.asama === "ipucu"),
    anahtar: `kart-${durum.soruIndeks}-${kartSayacAnahtari}`,
  });

  const handleMolaBitir = useCallback(() => {
    durdur();
    olayBildir({ tip: "mola_bitti", zaman: Date.now() });
    setGirdi("");
    setCevapOdaklandi(false);
    canliDurumuSifirla(true);
    setKartSayacAnahtari((n) => n + 1);
    if (odakMolaAcik) {
      setOdakMolaAcik(false);
      const mevcutGrupBoyutu = durum.grupBoyutlari[durum.grupIndeks] ?? 3;
      const reducerMolaYaparMi =
        durum.grupIciIndeks >= mevcutGrupBoyutu - 1 &&
        durum.grupIndeks < durum.grupBoyutlari.length - 1;
      dispatch({ tip: "SONRAKI_KART" });
      if (reducerMolaYaparMi) {
        dispatch({ tip: "MOLA_BITIR" });
      }
      return;
    }
    dispatch({ tip: "MOLA_BITIR" });
  }, [
    olayBildir,
    canliDurumuSifirla,
    odakMolaAcik,
    durum.grupBoyutlari,
    durum.grupIndeks,
    durum.grupIciIndeks,
  ]);

  const molaSayaci = useGeriSayim({
    toplamSn: molaSuresiSn,
    aktif: molaGorunur,
    anahtar: `mola-${molaSayacAnahtari}-${molaSuresiSn}`,
    onSureBitti: handleMolaBitir,
  });

  const kilitli = durum.yanlisSayisi >= MAKS_YANLIS_DENEME;
  const canliAiDestekli = Boolean(aktifSoru?.dogru_cevap);
  const matematikOtomatikDefterOku =
    odev.ders === "matematik" && aktifSoru.kontrol === "otomatik";

  function oncekiIpuclariniTopla(): string[] {
    const sabitAcilanlar =
      durum.ipucuSeviyesi > 0 ? ipuclari.slice(0, durum.ipucuSeviyesi) : [];
    return [...sabitAcilanlar, ...oncekiCanliIpuclari];
  }

  function handleCevapKontrol(event?: FormEvent) {
    event?.preventDefault();
    if (!aktifSoru || durum.asama !== "kart" || kilitli) return;

    const { sonuc, dogruYazilis: yazilis } = cevapKontrolDetay(aktifSoru, girdi);
    if (sonuc === "dogru" || sonuc === "yanlis") {
      olayBildir({
        tip: "cevap_verildi",
        soru_id: aktifSoru.id,
        dogru: sonuc === "dogru",
        zaman: Date.now(),
      });
    }
    dispatch({ tip: "CEVAP_SONUCU", sonuc, cevapTuru: aktifSoru.cevap_turu });

    if (sonuc === "dogru") {
      const temizCevap = girdi.trim();
      setCozulenCevaplar((onceki) => ({
        ...onceki,
        [durum.soruIndeks]: {
          cevap: temizCevap,
          ...(yazilis ? { dogruYazilis: yazilis } : {}),
        },
      }));
      canliDurumuSifirla(true);
      setDogruYazilis(yazilis ?? null);
      return;
    }

    if (sonuc === "yanlis") {
      const yeniYanlis = durum.yanlisSayisi + 1;
      if (yeniYanlis >= MAKS_YANLIS_DENEME) {
        canliDurumuSifirla(false);
        setAdimaAnlatAcik(false);
        setYardimAcik(false);
        return;
      }

      if (canliAiDestekli) {
        canliAbortRef.current?.abort();
        const controller = new AbortController();
        canliAbortRef.current = controller;

        setBalonMesaj(null);
        setBalonAltMesaj(null);
        setBalonYonlendirme(null);
        setBalonYukleniyor(true);
        setDefterOkuYukleniyor(false);
        setDefterOkuMesaj(null);

        const oncekiIpuclari = oncekiIpuclariniTopla();
        const girilenCevap = girdi.trim();

        void canliIpucuDetayliIste({
          soru: aktifSoru,
          cocugunCevabi: girilenCevap,
          oncekiIpuclari,
          signal: controller.signal,
        }).then((sonuc) => {
          if (controller.signal.aborted) return;
          setBalonYukleniyor(false);
          if (sonuc) {
            setBalonMesaj(sonuc.yanit);
            setBalonAltMesaj(null);
            setBalonYonlendirme(sonuc.yonlendirme ?? null);
            if (
              sonuc.yonlendirme !== "veli" &&
              !veliYonlendirmesiMi(sonuc.yanit)
            ) {
              setOncekiCanliIpuclari((onceki) => [...onceki, sonuc.yanit]);
            }
          }
        });
      }
    }
  }

  async function handleAdimaAnlatGonder(anlatim: string): Promise<boolean> {
    if (!aktifSoru || !canliAiDestekli || kilitli) return false;

    canliAbortRef.current?.abort();
    const controller = new AbortController();
    canliAbortRef.current = controller;

    setAnlatBalonMesaj(null);
    setAnlatBalonYonlendirme(null);
    setAnlatBalonYukleniyor(true);
    setAnlatHata(null);
    setDefterOkuYukleniyor(false);
    setDefterOkuMesaj(null);

    const oncekiIpuclari = oncekiIpuclariniTopla();
    const sonuc = await canliIpucuDetayliIste({
      soru: aktifSoru,
      cocugunAnlattigi: anlatim,
      oncekiIpuclari,
      signal: controller.signal,
    });

    if (controller.signal.aborted) return false;
    setAnlatBalonYukleniyor(false);

    if (sonuc) {
      setAnlatBalonMesaj(sonuc.yanit);
      setAnlatBalonYonlendirme(sonuc.yonlendirme ?? null);
      if (
        sonuc.yonlendirme !== "veli" &&
        !veliYonlendirmesiMi(sonuc.yanit)
      ) {
        setOncekiCanliIpuclari((onceki) => [...onceki, sonuc.yanit]);
      }
      if (sesliOkumaVar) {
        void tercihliSesliOku(sonuc.yanit);
      }
      return true;
    }

    setAnlatHata(ADIMA_ANLAT_HATA_MESAJI);
    return false;
  }

  async function handleDefterDosyaSec(dosya: File) {
    if (
      !aktifSoru ||
      !matematikOtomatikDefterOku ||
      durum.asama !== "kart" ||
      kilitli
    ) {
      return;
    }

    canliAbortRef.current?.abort();
    const controller = new AbortController();
    canliAbortRef.current = controller;

    setBalonMesaj(null);
    setBalonAltMesaj(null);
    setBalonYukleniyor(false);
    setDefterOkuMesaj(null);
    setDefterOkuYukleniyor(true);

    const sonuc = await defterKontrolIste({
      soru: aktifSoru,
      dosya,
      signal: controller.signal,
    });

    if (controller.signal.aborted) return;
    setDefterOkuYukleniyor(false);

    const mesaj = defterOkuMesajiniOlustur(sonuc);
    setDefterOkuMesaj(mesaj);
    void tercihliSesliOku(mesaj);
  }

  function handleDefterOkuHata() {
    if (
      !aktifSoru ||
      !matematikOtomatikDefterOku ||
      durum.asama !== "kart" ||
      kilitli
    ) {
      return;
    }
    setDefterOkuYukleniyor(false);
    setDefterOkuMesaj(DEFTER_OKU_HATA_MESAJ);
    void tercihliSesliOku(DEFTER_OKU_HATA_MESAJ);
  }

  function kendinKararUygula(
    karar: DefterKontrolKarari,
    kabulCevap?: string,
    kabulDogruYazilis?: string | null,
  ) {
    if (!aktifSoru) return;

    if (karar.tip === "tamam") {
      setCozulenCevaplar((onceki) => ({
        ...onceki,
        [durum.soruIndeks]: {
          cevap: (kabulCevap ?? "").trim(),
          ...(kabulDogruYazilis ? { dogruYazilis: kabulDogruYazilis } : {}),
        },
      }));
      canliDurumuSifirla(true);
      setDefterTesvik(karar.tesvik || null);
      olayBildir({
        tip: "kendin_isaretledi",
        soru_id: aktifSoru.id,
        zaman: Date.now(),
      });
      olayBildir({
        tip: "cevap_verildi",
        soru_id: aktifSoru.id,
        dogru: true,
        zaman: Date.now(),
      });
      dispatch({
        tip: "CEVAP_SONUCU",
        sonuc: "dogru",
        cevapTuru: aktifSoru.cevap_turu,
      });
      return;
    }

    if (karar.tip === "yanlis") {
      olayBildir({
        tip: "cevap_verildi",
        soru_id: aktifSoru.id,
        dogru: false,
        zaman: Date.now(),
      });
      const yeniYanlis = durum.yanlisSayisi + 1;
      dispatch({
        tip: "CEVAP_SONUCU",
        sonuc: "yanlis",
        cevapTuru: aktifSoru.cevap_turu,
      });
      if (yeniYanlis >= MAKS_YANLIS_DENEME) {
        setKendinBalonMesaj(null);
        setKendinBalonAltMesaj(null);
        setYardimAcik(false);
      } else {
        setKendinBalonMesaj(karar.mesaj);
        setKendinBalonAltMesaj(karar.altMesaj);
      }
      return;
    }

    if (karar.tip === "okunamadi") {
      setKendinBalonMesaj(karar.mesaj);
      setKendinBalonAltMesaj(null);
      return;
    }

    setDefterHata(karar.mesaj);
  }

  async function handleKendinCevapKontrol(event: FormEvent) {
    event.preventDefault();
    if (
      !aktifSoru ||
      durum.asama !== "kart" ||
      kilitli ||
      kendinDefterYukleniyor
    ) {
      return;
    }

    const temiz = girdi.trim();
    if (temiz.length === 0) {
      setKendinBosUyari(true);
      return;
    }

    setKendinBosUyari(false);
    setKendinBalonMesaj(null);
    setKendinBalonAltMesaj(null);
    setDefterHata(null);

    if (yerelKendinCevapKontrol(aktifSoru, temiz) === "dogru") {
      const detay = cevapKontrolDetay(
        { ...aktifSoru, kontrol: "otomatik" },
        temiz,
      );
      kendinKararUygula({ tip: "tamam", tesvik: "" }, temiz, detay.dogruYazilis);
      setDogruYazilis(detay.dogruYazilis ?? null);
      return;
    }

    canliAbortRef.current?.abort();
    const controller = new AbortController();
    canliAbortRef.current = controller;

    setKendinBeklemeMetni(CEVAP_BEKLEME_MESAJ);
    setKendinDefterYukleniyor(true);

    const karar = await kendinCevapKontrolEt({
      soru: aktifSoru,
      cevap: temiz,
      signal: controller.signal,
    });

    if (controller.signal.aborted) return;
    setKendinDefterYukleniyor(false);
    kendinKararUygula(karar, temiz);
  }

  async function handleKendinDefterDosyaSec(dosya: File) {
    if (!aktifSoru || durum.asama !== "kart" || kilitli) return;

    canliAbortRef.current?.abort();
    const controller = new AbortController();
    canliAbortRef.current = controller;

    setKendinBosUyari(false);
    setKendinBeklemeMetni(DEFTER_BEKLEME_MESAJ);
    setKendinDefterYukleniyor(true);
    setKendinBalonMesaj(null);
    setKendinBalonAltMesaj(null);
    setDefterHata(null);

    const karar = await kendinDefterKontrolEt({
      soru: aktifSoru,
      dosya,
      signal: controller.signal,
    });

    if (controller.signal.aborted) return;
    setKendinDefterYukleniyor(false);
    kendinKararUygula(karar, girdi.trim());
  }

  function handleKendinDefterHata(mesaj: string) {
    if (!aktifSoru || durum.asama !== "kart" || kilitli) return;
    setKendinDefterYukleniyor(false);
    setKendinBosUyari(false);
    setKendinBalonMesaj(null);
    setKendinBalonAltMesaj(null);
    setDefterHata(mesaj);
  }

  function handleKendinIsaretle() {
    if (!aktifSoru || durum.asama !== "kart" || kilitli) return;
    setCozulenCevaplar((onceki) => ({
      ...onceki,
      [durum.soruIndeks]: { cevap: girdi.trim() },
    }));
    canliDurumuSifirla(true);
    olayBildir({
      tip: "kendin_isaretledi",
      soru_id: aktifSoru.id,
      zaman: Date.now(),
    });
    dispatch({ tip: "KENDIN_ISARETLE" });
  }

  function handleVeliyleGec() {
    if (!aktifSoru) return;
    if (!kilitli) {
      olayBildir({
        tip: "kendin_isaretledi",
        soru_id: aktifSoru.id,
        zaman: Date.now(),
      });
    }
    handleSonrakiKart();
  }

  function handleIpucuIste() {
    if (!aktifSoru || kilitli || ipucuSayisi <= 0) return;
    if (durum.ipucuSeviyesi < ipucuSayisi) {
      const yeniSeviye = (durum.ipucuSeviyesi + 1) as IpucuSeviyesi;
      olayBildir({
        tip: "ipucu_acildi",
        soru_id: aktifSoru.id,
        seviye: yeniSeviye,
        zaman: Date.now(),
      });
    }
    setYardimAcik(false);
    dispatch({ tip: "IPUCU_ISTE", maksIpucu: ipucuSayisi });
  }

  function handleIpucuKapat() {
    durdur();
    setYardimAcik(false);
    cevapOdaklaRef.current = true;
    dispatch({ tip: "IPUCU_KAPAT" });
  }

  function handleMikroAdimIlerle() {
    durdur();
    dispatch({ tip: "MIKRO_ADIM_ILERLE" });
  }

  function handleMolaIste() {
    durdur();
    canliDurumuSifirla(false);
    setMolaSayacAnahtari((n) => n + 1);
    olayBildir({ tip: "mola_basladi", zaman: Date.now() });
    dispatch({ tip: "MOLA_ISTE" });
  }

  function handleSonrakiKart() {
    durdur();
    canliDurumuSifirla(true);
    setCevapOdaklandi(false);
    const sonSoruMu = durum.soruIndeks >= durum.toplamSoru - 1;
    const mevcutGrupBoyutu = durum.grupBoyutlari[durum.grupIndeks] ?? 3;
    const grupBittiMi = durum.grupIciIndeks >= mevcutGrupBoyutu - 1;
    const sonrakiGrupVarMi = durum.grupIndeks < durum.grupBoyutlari.length - 1;
    const reducerMolaYaparMi = grupBittiMi && sonrakiGrupVarMi;

    if (sonSoruMu) {
      olayBildir({ tip: "oturum_bitti", zaman: Date.now() });
      setGirdi("");
      dispatch({ tip: "SONRAKI_KART" });
      return;
    }

    if (odakModu) {
      const sonrakiIndeks = durum.soruIndeks + 1;
      setGirdi("");
      if (sonrakiIndeks % ODAK_MOLA_GRUP_BOYUTU === 0) {
        setOdakMolaAcik(true);
        setOdakMolaSayisi((n) => n + 1);
        setMolaSayacAnahtari((n) => n + 1);
        olayBildir({ tip: "mola_basladi", zaman: Date.now() });
      } else {
        dispatch({ tip: "SONRAKI_KART" });
        if (reducerMolaYaparMi) {
          dispatch({ tip: "MOLA_BITIR" });
        }
      }
      return;
    }

    if (reducerMolaYaparMi) {
      setMolaSayacAnahtari((n) => n + 1);
      olayBildir({ tip: "mola_basladi", zaman: Date.now() });
    }

    setGirdi("");
    dispatch({ tip: "SONRAKI_KART" });
  }

  function handleKartaGit(indeks: number) {
    if (
      indeks < 0 ||
      indeks >= durum.toplamSoru ||
      indeks === durum.soruIndeks
    ) {
      return;
    }
    durdur();
    canliDurumuSifirla(true);
    setGirdi("");
    setCevapOdaklandi(false);
    dispatch({ tip: "KARTA_GIT", indeks });
  }

  function odakEtkilesimdeSesiDurdur(event: SyntheticEvent) {
    if (!odakModu) return;
    const hedef = event.target as HTMLElement | null;
    if (hedef?.closest?.("[data-sesli-oku-btn]")) return;
    durdur();
  }

  const gecisBaslangic = odakModu
    ? false
    : sadeGecis
      ? { opacity: 0 }
      : { opacity: 0, y: 12 };
  const gecisHedef = sadeGecis ? { opacity: 1 } : { opacity: 1, y: 0 };
  const gecisSure = odakModu ? 0 : 0.35;
  const kalanKart = Math.max(
    1,
    odev.sorular.length - durum.cozulenSoruIndeksleri.length,
  );
  const simdiMetni =
    durum.yanlisSayisi > 0
      ? "Şimdi: bir daha bak, istersen yardım iste."
      : cevapOdaklandi
        ? "Şimdi: defterinde çöz, cevabı yaz."
        : "Şimdi: soruyu oku.";

  // MOLA EKRANI
  if (molaGorunur) {
    const oran = Math.max(0, Math.min(1, molaSayaci.kalanSn / molaSuresiSn));
    const yaricap = 44;
    const cevre = 2 * Math.PI * yaricap;
    const cizgiBosluk = cevre * (1 - oran);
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
        {!odakModu ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-clip"
          >
            <div className="absolute -top-24 -right-24 h-72 w-72 max-w-full rounded-full bg-kart/70" />
            <div className="absolute -bottom-28 -left-24 h-80 w-80 max-w-full rounded-full bg-kart/70" />
          </div>
        ) : null}

        <TopBar kompakt className="shrink-0">
          <OdakToggle className="!min-h-[38px] !py-1.5 sm:!min-h-[40px]" />
        </TopBar>

        <div className="relative z-10 mx-auto flex w-full max-w-[1040px] shrink-0 justify-center px-4 pt-1 sm:px-6">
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
              simdiki={
                durum.molaDonus === "ayni"
                  ? durum.soruIndeks + 1
                  : Math.min(durum.soruIndeks + 2, odev.sorular.length)
              }
              cozulenler={durum.cozulenSoruIndeksleri}
            />
          )}
        </div>

        <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col items-center justify-center-safe gap-8 overflow-y-auto px-6 py-6 md:flex-row">
          <motion.div
            key={`mola-${molaSayacAnahtari}`}
            initial={gecisBaslangic}
            animate={gecisHedef}
            transition={{ duration: gecisSure, ease: "easeOut" }}
            className="flex w-full flex-col items-center gap-10 md:flex-row md:items-center md:justify-center"
          >
            {!odakModu ? <Mascot hal="sevincli" boyut={220} /> : null}

            <div className="flex max-w-[520px] flex-col items-center text-center md:items-start md:text-left">
              <h1 className="font-baslik text-[48px] font-extrabold leading-tight text-metin-ana sm:text-[60px]">
                Mola zamanı!
              </h1>
              <p
                className={
                  odakModu
                    ? "mt-4 max-w-[30ch] font-okuma text-[26px] leading-[1.7] text-metin-ana sm:text-[32px]"
                    : "mt-3 font-okuma text-[22px] leading-[1.5] text-metin-ana sm:text-[26px]"
                }
              >
                {odakModu
                  ? "Ayağa kalk, kollarını yukarı uzat."
                  : "Derin bir nefes al, yavaşça ver. Ayağa kalk, kollarını yukarı uzat ve bir yudum su iç."}
              </p>

              <div className="mt-7 flex items-center gap-5">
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
                  onClick={handleMolaBitir}
                >
                  {odakModu ? "Hazırım" : "Hazırım, devam"}
                </Button>
              </div>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  // BİTTİ / KUTLAMA EKRANI
  if (durum.asama === "bitti") {
    const toplamMola = durum.toplamMolaSayisi + odakMolaSayisi;

    return (
      <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-zemin">
        {!odakModu ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-clip"
          >
            <div className="absolute -top-24 -right-20 h-72 w-72 max-w-full rounded-full bg-yesil-acik/80" />
            <div className="absolute -bottom-28 -left-24 h-80 w-80 max-w-full rounded-full bg-sari-acik/80" />
          </div>
        ) : null}

        <TopBar kompakt className="shrink-0">
          <OdakToggle className="!min-h-[38px] !py-1.5 sm:!min-h-[40px]" />
        </TopBar>

        <div className="relative z-10 mx-auto flex w-full max-w-[1040px] shrink-0 justify-center px-4 pt-1 sm:px-6">
          {odakModu ? (
            <span className="font-arayuz text-[18px] font-extrabold text-metin-ana">
              0 kart kaldı
            </span>
          ) : (
            <StepTrack
              toplam={odev.sorular.length}
              simdiki={odev.sorular.length}
              cozulenler={durum.cozulenSoruIndeksleri}
            />
          )}
        </div>

        <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[820px] flex-1 flex-col items-center justify-center-safe overflow-y-auto px-6 py-6 text-center">
          <motion.div
            key="bitti-kutlama"
            initial={gecisBaslangic}
            animate={gecisHedef}
            transition={{ duration: gecisSure, ease: "easeOut" }}
            className="flex flex-col items-center"
          >
            {odakModu ? (
              <span
                aria-hidden="true"
                className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-yesil font-baslik text-[44px] font-extrabold text-metin-ters"
              >
                ✓
              </span>
            ) : (
              <div className="relative flex flex-col items-center">
                <StarBurst aktif={true} />
                <Mascot hal="sevincli" boyut={210} />
              </div>
            )}

            <h1 className="mt-6 font-baslik text-[48px] font-extrabold leading-tight text-metin-ana sm:text-[64px]">
              Harika iş çıkardın!
            </h1>
            <p className="mt-3 font-arayuz text-[22px] font-bold text-metin-ikincil sm:text-[26px]">
              {odakModu
                ? "Görevleri kendi başına bitirdin."
                : "Görevleri kendi başına bitirdin. Cevapları sen buldun!"}
            </p>

            {!odakModu ? (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Chip renk="yesil">{`${durum.tamamlananSoruSayisi} görev`}</Chip>
                <Chip renk="lila">{`${toplamMola} mola`}</Chip>
                <Chip renk="sari">{`${durum.toplamIpucuSayisi} ipucu`}</Chip>
              </div>
            ) : null}

            {onBitir ? (
              <div className="mt-10">
                <Button
                  varyant="ana"
                  ikon="/ikon/yildiz.svg"
                  onClick={onBitir}
                >
                  Bitir
                </Button>
              </div>
            ) : null}
          </motion.div>
        </main>
      </div>
    );
  }

  // İPUCU EKRANI
  if (durum.asama === "ipucu" && durum.ipucuSeviyesi > 0 && ipucuSayisi > 0) {
    const gosterilenSeviye = Math.min(durum.ipucuSeviyesi, ipucuSayisi);
    const ipucuMetni = ipuclari[gosterilenSeviye - 1];

    if (ipucuMetni) {
      return (
        <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-zemin">
          {!odakModu ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-clip"
            >
              <div className="absolute -top-24 -right-24 h-72 w-72 max-w-full rounded-full bg-mavi-acik/80" />
              <div className="absolute -bottom-28 -left-24 h-80 w-80 max-w-full rounded-full bg-sari-acik/80" />
            </div>
          ) : null}

          <TopBar kompakt className="shrink-0">
            <OdakToggle className="!min-h-[38px] !py-1.5 sm:!min-h-[40px]" />
            {!odakModu ? (
              <Timer kalanSn={kartSayaci.kalanSn} toplamSn={KART_SURESI_SN} />
            ) : null}
          </TopBar>

          <div className="relative z-10 mx-auto flex w-full max-w-[1040px] shrink-0 items-center px-3 pt-0.5 pb-0.5 sm:px-6 sm:pt-1 sm:pb-1">
            <KartGezinme
              geriMumkun={durum.soruIndeks > 0}
              ileriMumkun={durum.soruIndeks < durum.toplamSoru - 1}
              onGeri={() => handleKartaGit(durum.soruIndeks - 1)}
              onIleri={() => handleKartaGit(durum.soruIndeks + 1)}
              className="shrink-0"
              orta={
                odakModu ? (
                  <span
                    data-testid="kalan-kart"
                    className="font-arayuz text-[15px] font-extrabold text-metin-ana sm:text-[17px]"
                  >
                    {`${kalanKart} kart kaldı`}
                  </span>
                ) : (
                  <StepTrack
                    toplam={odev.sorular.length}
                    simdiki={durum.soruIndeks + 1}
                    cozulenler={durum.cozulenSoruIndeksleri}
                    onAdimSec={handleKartaGit}
                  />
                )
              }
            />
          </div>

          <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col gap-3 overflow-y-auto px-3 pt-1.5 pb-3 sm:gap-4 sm:px-6 sm:pt-2 sm:pb-4 [@media(max-height:800px)]:gap-2.5 [@media(max-height:800px)]:pt-1 [@media(max-height:800px)]:pb-2">
              <div className="rounded-[24px] border-2 border-cizgi bg-kart/90 px-4 py-3 font-arayuz text-[18px] font-bold text-metin-ikincil sm:rounded-[28px] sm:px-7 sm:py-4 sm:text-[22px] [@media(max-height:800px)]:py-2.5 [@media(max-height:800px)]:text-[18px]">
                {aktifSoru.govde}
              </div>

              <motion.div
                key={`ipucu-${durum.soruIndeks}-${durum.mikroAdimIndeks}-${gosterilenSeviye}`}
                initial={gecisBaslangic}
                animate={gecisHedef}
                transition={{ duration: odakModu ? 0 : 0.3, ease: "easeOut" }}
                className="flex flex-col items-center gap-4 sm:gap-8 md:flex-row md:items-end [@media(max-height:800px)]:gap-5"
              >
              {!odakModu ? (
                <div className="shrink-0">
                  <Mascot
                    hal="dusunen"
                    boyut={200}
                    className="h-[120px] w-[120px] object-contain sm:h-[200px] sm:w-[200px] [@media(max-height:800px)]:h-[136px] [@media(max-height:800px)]:w-[136px]"
                  />
                </div>
              ) : null}

              <IpucuBalonu
                seviye={gosterilenSeviye}
                toplam={ipucuSayisi}
                className="w-full flex-1 !p-5 sm:!p-8 [@media(max-height:800px)]:!p-5"
              >
                <p
                  className={
                    odakModu
                      ? "max-w-[30ch] font-okuma text-[24px] leading-[1.6] text-metin-ana sm:text-[32px] [@media(max-height:800px)]:text-[24px] [@media(max-height:800px)]:leading-[1.45]"
                      : "font-okuma text-[20px] leading-[1.45] text-metin-ana sm:text-[28px] [@media(max-height:800px)]:text-[22px]"
                  }
                >
                  {ipucuMetni}
                </p>
                <p className="mt-3 font-arayuz text-[16px] font-bold text-metin-ikincil sm:mt-4 sm:text-[18px] [@media(max-height:800px)]:mt-2.5 [@media(max-height:800px)]:text-[16px]">
                  Cevabı ben söylemem; sen bulacaksın. Ben yanındayım.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-7 sm:gap-4 [@media(max-height:800px)]:mt-4 [@media(max-height:800px)]:gap-3">
                  <Button
                    varyant="ana"
                    ikon="/ikon/onay.svg"
                    onClick={handleIpucuKapat}
                    className="min-h-[56px] text-[20px] sm:min-h-[76px] sm:text-[26px] [@media(max-height:800px)]:min-h-[58px] [@media(max-height:800px)]:text-[22px]"
                  >
                    Anladım, deniyorum
                  </Button>

                  {durum.ipucuSeviyesi < ipucuSayisi ? (
                    <Button
                      varyant="ikincil"
                      ikon="/ikon/ampul.svg"
                      onClick={handleIpucuIste}
                      className="min-h-[56px] text-[20px] sm:min-h-[76px] sm:text-[26px] [@media(max-height:800px)]:min-h-[58px] [@media(max-height:800px)]:text-[22px]"
                    >
                      Bir ipucu daha
                    </Button>
                  ) : null}

                  {sesliOkumaVar ? (
                    <Button
                      varyant="ikincil"
                      ikon="/ikon/hoparlor.svg"
                      data-sesli-oku-btn="true"
                      aria-pressed={okunan === ipucuMetni.trim()}
                      onClick={() => sesliOkuVeyaDurdur(ipucuMetni)}
                      className="min-h-[56px] text-[20px] sm:min-h-[76px] sm:text-[26px] [@media(max-height:800px)]:min-h-[58px] [@media(max-height:800px)]:text-[22px]"
                    >
                      {okunan === ipucuMetni.trim()
                        ? "Dinleniyor…"
                        : "Sesli Oku"}
                    </Button>
                  ) : null}
                </div>
              </IpucuBalonu>
            </motion.div>
          </main>
        </div>
      );
    }
  }

  // KART / DOĞRU EKRANI
  const sonSoruMu = durum.soruIndeks >= durum.toplamSoru - 1;
  const cokluMikroAdim = aktifSoru.mikro_adimlar.length > 1;
  const sonrakiMikroAdimVar =
    durum.mikroAdimIndeks < aktifSoru.mikro_adimlar.length - 1;
  const ortaUzunSoru = aktifSoru.govde.length >= ORTA_UZUN_SORU_ESIGI;
  const uzunSoru = aktifSoru.govde.length >= UZUN_SORU_ESIGI;
  const sonAcilanSeviye =
    durum.ipucuSeviyesi > 0 && ipucuSayisi > 0
      ? Math.min(durum.ipucuSeviyesi, ipucuSayisi)
      : 0;
  const sonAcilanIpucu =
    sonAcilanSeviye > 0 ? (ipuclari[sonAcilanSeviye - 1] ?? null) : null;
  const cozulenKayit = cozulenCevaplar[durum.soruIndeks];
  const cevapBilinmiyor = cozulenKayit === undefined;
  const dogruBaslik = cevapBilinmiyor ? "Bu soruyu çözdün." : "Harika!";
  const gosterilenDogruYazilis = cozulenKayit?.dogruYazilis ?? dogruYazilis;

  return (
    <div
      onPointerDownCapture={odakEtkilesimdeSesiDurdur}
      onKeyDownCapture={odakEtkilesimdeSesiDurdur}
      className="relative flex h-[100dvh] flex-col overflow-hidden bg-zemin"
    >
      {!odakModu ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-clip"
        >
          <div className="absolute -top-24 -right-24 h-72 w-72 max-w-full rounded-full bg-mavi-acik/80" />
          <div className="absolute -bottom-28 -left-24 h-80 w-80 max-w-full rounded-full bg-yesil-acik/80" />
        </div>
      ) : null}

      <TopBar kompakt className="shrink-0">
        <OdakToggle className="!min-h-[38px] !py-1.5 sm:!min-h-[40px]" />
        {!odakModu ? (
          <Timer kalanSn={kartSayaci.kalanSn} toplamSn={KART_SURESI_SN} />
        ) : null}
      </TopBar>

      <div className="relative z-10 mx-auto flex w-full max-w-[1040px] shrink-0 items-center px-3 pt-0.5 pb-0.5 sm:px-6 sm:pt-1 sm:pb-1">
        <KartGezinme
          geriMumkun={durum.soruIndeks > 0}
          ileriMumkun={durum.soruIndeks < durum.toplamSoru - 1}
          onGeri={() => handleKartaGit(durum.soruIndeks - 1)}
          onIleri={() => handleKartaGit(durum.soruIndeks + 1)}
          className="shrink-0"
          orta={
            odakModu ? (
              <span
                data-testid="kalan-kart"
                className="font-arayuz text-[15px] font-extrabold text-metin-ana sm:text-[17px]"
              >
                {`${kalanKart} kart kaldı`}
              </span>
            ) : (
              <StepTrack
                toplam={odev.sorular.length}
                simdiki={durum.soruIndeks + 1}
                cozulenler={durum.cozulenSoruIndeksleri}
                onAdimSec={handleKartaGit}
              />
            )
          }
        />
      </div>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col items-center px-3 pt-1 pb-2 sm:px-6 sm:pt-1.5 sm:pb-3">
        <motion.div
          key={`kart-${durum.soruIndeks}-${durum.asama}`}
          initial={gecisBaslangic}
          animate={gecisHedef}
          transition={{ duration: gecisSure, ease: "easeOut" }}
          className="flex min-h-0 w-full flex-1 flex-col pb-1.5 sm:pb-2"
        >
          <Card
            data-testid="soru-karti"
            className="flex max-h-full min-h-0 w-full min-w-0 flex-col overflow-x-hidden overflow-y-auto !rounded-[28px] !px-4 !py-3.5 sm:!rounded-[36px] sm:!px-8 sm:!py-5 [@media(max-height:800px)]:!py-3.5 [@media(max-height:700px)]:!py-3"
          >
            <TasmaSolmasi
              uzunSoru={uzunSoru}
              sifirlamaAnahtari={`${aktifSoru.id}-${durum.asama}-${odakModu ? "odak" : "normal"}`}
            >
              {odakModu ? (
                durum.asama === "kart" ? (
                  <p
                    data-testid="simdi-satiri"
                    className="font-arayuz text-[15px] font-extrabold text-yesil-koyu sm:text-[18px] [@media(max-height:760px)]:text-[16px]"
                  >
                    {simdiMetni}
                  </p>
                ) : null
              ) : (
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <Chip renk="mavi">{`Soru ${aktifSoru.no} · Matematik`}</Chip>
                  <OdevSayfasi gizle={demoModu ?? fixtureOdevMi(odev)} />
                </div>
              )}

              <h1
                className={
                  odakModu
                    ? ortaUzunSoru
                      ? "mt-2 max-w-[30ch] break-words font-baslik text-[clamp(1.55rem,4.6vh,2.65rem)] font-extrabold leading-[1.45] text-metin-ana sm:mt-3 [@media(max-height:700px)]:mt-1.5 [@media(max-height:700px)]:text-[clamp(1.3rem,3.9vh,1.95rem)] [@media(max-height:700px)]:leading-[1.35]"
                      : "mt-2 max-w-[30ch] break-words font-baslik text-[clamp(1.8rem,5.4vh,3.1rem)] font-extrabold leading-[1.45] text-metin-ana sm:mt-3 [@media(max-height:700px)]:mt-1.5 [@media(max-height:700px)]:text-[clamp(1.55rem,4.6vh,2.3rem)] [@media(max-height:700px)]:leading-[1.35]"
                    : ortaUzunSoru
                      ? "mt-2 break-words font-baslik text-[clamp(1.45rem,4.4vh,2.45rem)] font-extrabold leading-[1.25] text-metin-ana sm:mt-3 [@media(max-height:700px)]:mt-1.5 [@media(max-height:700px)]:text-[clamp(1.25rem,3.75vh,1.8rem)]"
                      : "mt-2 break-words font-baslik text-[clamp(1.7rem,5.2vh,2.9rem)] font-extrabold leading-[1.25] text-metin-ana sm:mt-3 [@media(max-height:700px)]:mt-1.5 [@media(max-height:700px)]:text-[clamp(1.45rem,4.4vh,2.1rem)]"
                }
              >
                {aktifSoru.govde}
              </h1>

              <SoruGorseli
                soru={aktifSoru}
                demoModu={demoModu ?? fixtureOdevMi(odev)}
                className="mt-2.5 sm:mt-3 [@media(max-height:760px)]:mt-2"
              />
            </TasmaSolmasi>

            {durum.asama === "dogru" ? (
              <div className="mt-3 shrink-0 sm:mt-4 [@media(max-height:760px)]:mt-2.5">
                {aktifSoru.cevap_turu === "secenek" &&
                aktifSoru.secenekler &&
                aktifSoru.kontrol !== "kendin_isaretle" ? (
                  <div
                    role="group"
                    aria-label="Seçenekler"
                    className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 [@media(max-height:800px)]:gap-2"
                  >
                    {aktifSoru.secenekler.map((secenek) => {
                      const secili = cozulenKayit?.cevap === secenek.harf;
                      return (
                        <button
                          key={secenek.harf}
                          type="button"
                          disabled
                          aria-pressed={secili}
                          className={[
                            "flex min-h-[52px] min-w-0 cursor-pointer items-center gap-3 rounded-[20px] border-[3px] px-3.5 py-2 text-left font-arayuz text-[18px] font-extrabold text-metin-ana transition-colors duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[64px] sm:gap-4 sm:rounded-[24px] sm:px-5 sm:py-2.5 sm:text-[22px] [@media(max-height:800px)]:min-h-[48px] [@media(max-height:800px)]:py-2",
                            secili
                              ? "border-yesil bg-yesil-acik"
                              : "border-cizgi bg-kart hover:bg-zemin",
                          ].join(" ")}
                        >
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lila font-baslik text-[18px] font-extrabold text-metin-ters sm:h-11 sm:w-11 sm:text-[22px] [@media(max-height:800px)]:h-8 [@media(max-height:800px)]:w-8 [@media(max-height:800px)]:text-[18px]">
                            {secenek.harf}
                          </span>
                          <span className="min-w-0 break-words font-okuma text-[18px] sm:text-[22px] [@media(max-height:800px)]:text-[18px]">
                            {secenek.metin}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                    <AnswerBox
                      id="cevap-kutusu"
                      value={cozulenKayit?.cevap ?? ""}
                      onChange={() => {}}
                      aria-label="Cevabın"
                      disabled
                      inputMode={
                        aktifSoru.cevap_turu === "sayi" ? "numeric" : "text"
                      }
                      className={
                        aktifSoru.cevap_turu === "metin"
                          ? "!h-[76px] w-full max-w-[240px] !text-[24px] sm:max-w-[260px] [@media(max-height:700px)]:!h-[60px] [@media(max-height:700px)]:!text-[20px]"
                          : "!h-[76px] w-full max-w-[180px] !text-[32px] sm:max-w-[260px] [@media(max-height:700px)]:!h-[60px] [@media(max-height:700px)]:!text-[26px]"
                      }
                    />
                  </div>
                )}

                <div
                  role="status"
                  className="mt-4 flex shrink-0 flex-col items-center gap-3 rounded-[24px] bg-yesil-acik/60 px-4 py-4 text-center sm:mt-6 sm:gap-5 sm:rounded-[28px] sm:px-6 sm:py-6 [@media(max-height:800px)]:mt-3 [@media(max-height:800px)]:gap-2.5 [@media(max-height:800px)]:py-3.5"
                >
                  {odakModu ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-yesil font-baslik text-[28px] font-extrabold text-metin-ters sm:h-16 sm:w-16 sm:text-[36px] [@media(max-height:800px)]:h-12 [@media(max-height:800px)]:w-12 [@media(max-height:800px)]:text-[28px]"
                      >
                        ✓
                      </span>
                      <p className="font-baslik text-[26px] font-extrabold text-yesil-koyu sm:text-[32px] [@media(max-height:800px)]:text-[26px]">
                        {dogruBaslik}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="relative flex flex-col items-center">
                        <StarBurst aktif={true} />
                        <Mascot
                          hal="sevincli"
                          boyut={150}
                          className="h-[92px] w-[92px] object-contain sm:h-[140px] sm:w-[140px] [@media(max-height:800px)]:h-[88px] [@media(max-height:800px)]:w-[88px]"
                        />
                      </div>
                      <p className="font-baslik text-[28px] font-extrabold text-yesil-koyu sm:text-[38px] [@media(max-height:800px)]:text-[28px]">
                        {dogruBaslik}
                      </p>
                      {defterTesvik ? (
                        <p className="font-okuma text-[18px] font-bold text-metin-ana sm:text-[21px] [@media(max-height:800px)]:text-[18px]">
                          {defterTesvik}
                        </p>
                      ) : null}
                    </>
                  )}
                  {gosterilenDogruYazilis ? (
                    <p className="font-okuma text-[18px] font-bold text-metin-ana sm:text-[21px] [@media(max-height:800px)]:text-[18px]">
                      {`Doğru yazılışı: ${gosterilenDogruYazilis}`}
                    </p>
                  ) : null}
                  <Button
                    varyant="ana"
                    ikon="/ikon/ok.svg"
                    onClick={handleSonrakiKart}
                    className="min-h-[56px] text-[20px] sm:min-h-[72px] sm:text-[26px] [@media(max-height:800px)]:min-h-[58px] [@media(max-height:800px)]:text-[22px]"
                  >
                    {sonSoruMu ? "Bitir" : "Sonraki soru"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-3 shrink-0 sm:mt-4 [@media(max-height:760px)]:mt-2.5">
                {aktifSoru.kontrol === "kendin_isaretle" ? (
                  <div className="flex flex-col gap-2.5 sm:gap-3 [@media(max-height:760px)]:gap-2">
                    {!odakModu ? (
                      <p className="font-arayuz text-[16px] font-extrabold text-metin-ana sm:text-[19px] [@media(max-height:760px)]:text-[16px]">
                        {DEFTER_YONERGE_METNI}
                      </p>
                    ) : null}
                    <form
                      onSubmit={handleKendinCevapKontrol}
                      onFocus={() => setCevapOdaklandi(true)}
                      className="flex flex-wrap items-center gap-2.5 sm:gap-3.5"
                    >
                      <AnswerBox
                        id="cevap-kutusu"
                        value={girdi}
                        onChange={(v) => {
                          setGirdi(v);
                          setKendinBosUyari(false);
                        }}
                        aria-label="Cevabın"
                        placeholder="Yaz"
                        disabled={kilitli || kendinDefterYukleniyor}
                        maxLength={200}
                        inputMode={
                          aktifSoru.cevap_turu === "sayi" ? "numeric" : "text"
                        }
                        className={
                          aktifSoru.cevap_turu === "metin"
                            ? "!h-[76px] w-full max-w-[360px] !text-[24px] [@media(max-height:700px)]:!h-[60px] [@media(max-height:700px)]:!text-[20px]"
                            : "!h-[76px] w-full max-w-[240px] !text-[30px] sm:max-w-[260px] [@media(max-height:700px)]:!h-[60px] [@media(max-height:700px)]:!text-[24px]"
                        }
                      />
                      <Button
                        type="submit"
                        varyant="ana"
                        boyut="kisa-ekran"
                        ikon="/ikon/onay.svg"
                        disabled={kilitli || kendinDefterYukleniyor}
                      >
                        Kontrol et
                      </Button>
                    </form>
                  </div>
                ) : aktifSoru.cevap_turu === "secenek" &&
                  aktifSoru.secenekler ? (
                  <form
                    onSubmit={handleCevapKontrol}
                    onFocus={() => setCevapOdaklandi(true)}
                    className="flex flex-col gap-3 sm:gap-4 [@media(max-height:800px)]:gap-2.5"
                  >
                    <div
                      role="group"
                      aria-label="Seçenekler"
                      className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 [@media(max-height:800px)]:gap-2"
                    >
                      {aktifSoru.secenekler.map((secenek) => {
                        const secili = girdi === secenek.harf;
                        return (
                          <button
                            key={secenek.harf}
                            type="button"
                            disabled={kilitli}
                            aria-pressed={secili}
                            onClick={() => {
                              setCevapOdaklandi(true);
                              setGirdi(secenek.harf);
                            }}
                            className={[
                              "flex min-h-[52px] min-w-0 cursor-pointer items-center gap-3 rounded-[20px] border-[3px] px-3.5 py-2 text-left font-arayuz text-[18px] font-extrabold text-metin-ana transition-colors duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[64px] sm:gap-4 sm:rounded-[24px] sm:px-5 sm:py-2.5 sm:text-[22px] [@media(max-height:800px)]:min-h-[48px] [@media(max-height:800px)]:py-2",
                              secili
                                ? "border-yesil bg-yesil-acik"
                                : "border-cizgi bg-kart hover:bg-zemin",
                            ].join(" ")}
                          >
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lila font-baslik text-[18px] font-extrabold text-metin-ters sm:h-11 sm:w-11 sm:text-[22px] [@media(max-height:800px)]:h-8 [@media(max-height:800px)]:w-8 [@media(max-height:800px)]:text-[18px]">
                              {secenek.harf}
                            </span>
                            <span className="min-w-0 break-words font-okuma text-[18px] sm:text-[22px] [@media(max-height:800px)]:text-[18px]">
                              {secenek.metin}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div>
                      <Button
                        type="submit"
                        varyant="ana"
                        boyut="kisa-ekran"
                        ikon="/ikon/onay.svg"
                        disabled={kilitli}
                      >
                        Kontrol et
                      </Button>
                    </div>
                  </form>
                ) : (
                  <form
                    onSubmit={handleCevapKontrol}
                    onFocus={() => setCevapOdaklandi(true)}
                    className="flex flex-wrap items-center gap-3 sm:gap-4"
                  >
                    {!odakModu ? (
                      <label
                        htmlFor="cevap-kutusu"
                        className="font-arayuz text-[18px] font-extrabold text-metin-ana sm:text-[22px] [@media(max-height:800px)]:text-[19px]"
                      >
                        {aktifSoru.cevap_turu === "sayi"
                          ? "Defterindeki sayı:"
                          : "Defterindeki cevap:"}
                      </label>
                    ) : null}
                    <AnswerBox
                      id="cevap-kutusu"
                      value={girdi}
                      onChange={setGirdi}
                      aria-label="Cevabın"
                      disabled={kilitli}
                      inputMode={
                        aktifSoru.cevap_turu === "sayi" ? "numeric" : "text"
                      }
                      className={
                        aktifSoru.cevap_turu === "metin"
                          ? "!h-[76px] w-full max-w-[240px] !text-[24px] sm:max-w-[260px] [@media(max-height:700px)]:!h-[60px] [@media(max-height:700px)]:!text-[20px]"
                          : "!h-[76px] w-full max-w-[180px] !text-[32px] sm:max-w-[260px] [@media(max-height:700px)]:!h-[60px] [@media(max-height:700px)]:!text-[26px]"
                      }
                    />
                    <Button
                      type="submit"
                      varyant="ana"
                      boyut="kisa-ekran"
                      ikon="/ikon/onay.svg"
                      disabled={kilitli}
                    >
                      Kontrol et
                    </Button>
                  </form>
                )}

                {durum.geriBildirimMesaji &&
                (aktifSoru.kontrol !== "kendin_isaretle" || kilitli) ? (
                  <div
                    role="status"
                    className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 border-sari bg-sari-acik px-4 py-3 sm:mt-4 sm:gap-4 sm:rounded-[22px] sm:px-5 sm:py-3.5"
                  >
                    <p className="font-arayuz text-[17px] font-extrabold text-metin-ana sm:text-[20px]">
                      {durum.geriBildirimMesaji}
                    </p>
                    {durum.sonrakiMumkun ? (
                      aktifSoru.kontrol === "kendin_isaretle" && kilitli ? (
                        <Button
                          varyant="ikincil"
                          ikon="/ikon/ok.svg"
                          onClick={handleVeliyleGec}
                          className="min-h-[52px] text-[18px] sm:min-h-[64px] sm:text-[22px]"
                        >
                          {DEFTER_VELI_BUTON_METNI}
                        </Button>
                      ) : (
                        <Button
                          varyant="ikincil"
                          ikon="/ikon/ok.svg"
                          onClick={handleSonrakiKart}
                          className="min-h-[52px] text-[18px] sm:min-h-[64px] sm:text-[22px]"
                        >
                          {sonSoruMu ? "Bitir" : "Sonraki soru"}
                        </Button>
                      )
                    ) : null}
                  </div>
                ) : null}

                {aktifSoru.kontrol !== "kendin_isaretle" && !kilitli ? (
                  <AdimBalonu
                    mesaj={balonMesaj}
                    altMesaj={balonAltMesaj}
                    yonlendirme={balonYonlendirme}
                    yukleniyor={balonYukleniyor}
                    onSesliOku={sesliOkumaVar ? sesliOkuVeyaDurdur : null}
                    kompakt
                  />
                ) : null}

                {aktifSoru.kontrol === "kendin_isaretle" &&
                !kilitli &&
                kendinBosUyari ? (
                  <div
                    role="status"
                    className="mt-6 rounded-[22px] border-2 border-sari bg-sari-acik px-5 py-4"
                  >
                    <p className="font-arayuz text-[20px] font-extrabold text-metin-ana">
                      {BOS_CEVAP_MESAJ}
                    </p>
                  </div>
                ) : null}

                {aktifSoru.kontrol === "kendin_isaretle" && !kilitli ? (
                  <>
                    <AdimBalonu
                      mesaj={defterHata ?? kendinBalonMesaj}
                      altMesaj={defterHata ? null : kendinBalonAltMesaj}
                      yukleniyor={kendinDefterYukleniyor}
                      yukleniyorMetni={kendinBeklemeMetni}
                      onSesliOku={sesliOkumaVar ? sesliOkuVeyaDurdur : null}
                    />
                    {defterHata ? (
                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={handleKendinIsaretle}
                          className="inline-flex min-h-[44px] max-w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border-2 border-cizgi bg-kart px-4 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                        >
                          {DEFTER_VELI_BUTON_METNI}
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : null}

                {!odakModu && kartSayaci.sureBitti ? (
                  <div
                    role="status"
                    className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border-2 border-mavi bg-mavi-acik px-5 py-4"
                  >
                    <p className="font-arayuz text-[18px] font-extrabold text-metin-ana">
                      Kısa bir mola ister misin?
                    </p>
                    <Button
                      varyant="ikincil"
                      ikon="/ikon/ok.svg"
                      onClick={handleMolaIste}
                      className="max-w-full"
                    >
                      Mola ver
                    </Button>
                  </div>
                ) : null}

                {odakModu ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t-2 border-cizgi/70 pt-3 sm:mt-4 sm:pt-3.5 [@media(max-height:760px)]:mt-2.5 [@media(max-height:760px)]:pt-2.5">
                    <button
                      ref={yardimBtnRef}
                      type="button"
                      aria-label="Yardım iste"
                      title="Yardım iste"
                      aria-haspopup="dialog"
                      aria-expanded={yardimAcik}
                      aria-controls="yardim-bolumu"
                      disabled={kilitli}
                      onClick={() => setYardimAcik((acik) => !acik)}
                      className="inline-flex min-h-[56px] min-w-[56px] shrink-0 cursor-pointer items-center justify-center rounded-[18px] border-2 border-cizgi bg-kart px-3.5 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Image
                        src="/ikon/ampul.svg"
                        alt=""
                        width={24}
                        height={24}
                        unoptimized
                        aria-hidden="true"
                        className="h-6 w-6 shrink-0 object-contain"
                      />
                    </button>

                    {sesliOkumaVar ? (
                      <button
                        type="button"
                        data-sesli-oku-btn="true"
                        aria-label={
                          okunan === soruOkumaMetni.trim()
                            ? "Dinleniyor…"
                            : "Sesli Oku"
                        }
                        title="Sesli Oku"
                        aria-pressed={okunan === soruOkumaMetni.trim()}
                        onClick={() => sesliOkuVeyaDurdur(soruOkumaMetni)}
                        className="inline-flex min-h-[56px] min-w-[56px] shrink-0 cursor-pointer items-center justify-center rounded-[18px] border-2 border-cizgi bg-zemin px-3.5 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                      >
                        <Image
                          src="/ikon/hoparlor.svg"
                          alt=""
                          width={24}
                          height={24}
                          unoptimized
                          aria-hidden="true"
                          className="h-6 w-6 shrink-0 object-contain"
                        />
                      </button>
                    ) : null}

                    {aktifSoru.kontrol === "kendin_isaretle" ? (
                      <DefterKamera
                        onDosyaSec={handleKendinDefterDosyaSec}
                        onHata={handleKendinDefterHata}
                        yukleniyor={kendinDefterYukleniyor}
                        disabled={kilitli}
                        etiket={DEFTER_BUTON_METNI}
                        boyut="kompakt"
                        varyant="ikincil"
                      />
                    ) : null}
                  </div>
                ) : aktifSoru.kontrol === "kendin_isaretle" ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t-2 border-cizgi/70 pt-3 sm:mt-4 sm:gap-3 sm:pt-3.5 [@media(max-height:760px)]:mt-2.5 [@media(max-height:760px)]:pt-2.5">
                    <button
                      ref={yardimBtnRef}
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={yardimAcik}
                      aria-controls="yardim-bolumu"
                      disabled={kilitli}
                      onClick={() => setYardimAcik((acik) => !acik)}
                      className="inline-flex min-h-[44px] max-w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border-2 border-cizgi bg-kart px-4 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Image
                        src="/maskot/kaplumbaga-mutlu.svg"
                        alt=""
                        width={24}
                        height={20}
                        unoptimized
                        aria-hidden="true"
                        className="h-5 w-6 shrink-0 object-contain"
                      />
                      <span>Yardım iste</span>
                    </button>

                    {sesliOkumaVar ? (
                      <button
                        type="button"
                        data-sesli-oku-btn="true"
                        aria-pressed={okunan === soruOkumaMetni.trim()}
                        onClick={() => sesliOkuVeyaDurdur(soruOkumaMetni)}
                        className="inline-flex min-h-[44px] max-w-full cursor-pointer items-center gap-2 rounded-[18px] border-2 border-cizgi bg-zemin px-4 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                      >
                        <Image
                          src="/ikon/hoparlor.svg"
                          alt=""
                          width={20}
                          height={20}
                          unoptimized
                          aria-hidden="true"
                          className="h-5 w-5 shrink-0 object-contain"
                        />
                        <span>
                          {okunan === soruOkumaMetni.trim()
                            ? "Dinleniyor…"
                            : "Sesli Oku"}
                        </span>
                      </button>
                    ) : null}

                    <DefterKamera
                      onDosyaSec={handleKendinDefterDosyaSec}
                      onHata={handleKendinDefterHata}
                      yukleniyor={kendinDefterYukleniyor}
                      disabled={kilitli}
                      etiket={DEFTER_BUTON_METNI}
                      boyut="kompakt"
                      varyant="ikincil"
                    />
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t-2 border-cizgi/70 pt-3 sm:mt-4 sm:gap-3 sm:pt-3.5 [@media(max-height:760px)]:mt-2.5 [@media(max-height:760px)]:pt-2.5">
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                      {sesliOkumaVar ? (
                        <button
                          type="button"
                          data-sesli-oku-btn="true"
                          aria-pressed={okunan === soruOkumaMetni.trim()}
                          onClick={() => sesliOkuVeyaDurdur(soruOkumaMetni)}
                          className="inline-flex min-h-[44px] max-w-full cursor-pointer items-center gap-2 rounded-[16px] border-2 border-cizgi bg-zemin px-3.5 py-1.5 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 sm:rounded-[18px] sm:px-4 sm:py-2 sm:text-[16px]"
                        >
                          <Image
                            src="/ikon/hoparlor.svg"
                            alt=""
                            width={20}
                            height={20}
                            unoptimized
                            aria-hidden="true"
                            className="h-5 w-5 shrink-0 object-contain"
                          />
                          <span>
                            {okunan === soruOkumaMetni.trim()
                              ? "Dinleniyor…"
                              : "Sesli Oku"}
                          </span>
                        </button>
                      ) : null}
                    </div>

                    <button
                      ref={yardimBtnRef}
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={yardimAcik}
                      aria-controls="yardim-bolumu"
                      disabled={kilitli}
                      onClick={() => setYardimAcik((acik) => !acik)}
                      className="inline-flex min-h-[46px] max-w-full cursor-pointer items-center justify-center gap-2.5 rounded-[20px] border-[3px] border-cizgi bg-kart pl-2.5 pr-4 font-baslik text-[18px] font-extrabold leading-none text-yesil-koyu shadow-[0_4px_0_var(--cizgi)] select-none active:enabled:translate-y-0.5 active:enabled:shadow-[0_2px_0_var(--cizgi)] hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[54px] sm:gap-3 sm:rounded-[24px] sm:pl-3.5 sm:pr-6 sm:text-[21px] [@media(max-height:800px)]:min-h-[46px] [@media(max-height:800px)]:text-[18px]"
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-yesil-acik sm:h-10 sm:w-10 [@media(max-height:800px)]:h-8 [@media(max-height:800px)]:w-8">
                        <Image
                          src="/maskot/kaplumbaga-mutlu.svg"
                          alt=""
                          width={24}
                          height={24}
                          unoptimized
                          aria-hidden="true"
                          className="h-5 w-5 object-contain sm:h-6 sm:w-6"
                        />
                      </span>
                      <span>Yardım iste</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </motion.div>
      </main>

      <YardimPaneli
        acik={durum.asama === "kart" && yardimAcik}
        onKapat={() => setYardimAcik(false)}
        tetikleyiciRef={yardimBtnRef}
        id="yardim-bolumu"
      >
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="font-baslik text-[20px] font-extrabold text-metin-ana">
              Küçük adım
            </p>
            {cokluMikroAdim ? (
              <span className="font-arayuz text-[15px] font-bold text-metin-ikincil">
                {`Küçük adım ${durum.mikroAdimIndeks + 1} / ${aktifSoru.mikro_adimlar.length}`}
              </span>
            ) : null}
          </div>

          <StickyNote>
            <p className="font-okuma text-[20px] leading-[1.45] sm:text-[22px]">
              {aktifMikroAdim.yonerge}
            </p>
          </StickyNote>

          {sonrakiMikroAdimVar ? (
            <div className="mt-3">
              <button
                type="button"
                onClick={handleMikroAdimIlerle}
                className="min-h-[44px] max-w-full cursor-pointer rounded-[16px] border-2 border-cizgi bg-zemin px-4 py-2 text-left font-arayuz text-[16px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
              >
                Bu adımı yaptım, sıradaki küçük adım
              </button>
            </div>
          ) : null}
        </div>

        {ipucuSayisi > 0 && (durum.ipucuSeviyesi < ipucuSayisi || sonAcilanIpucu) ? (
          <div className="flex flex-col items-start gap-4">
            {durum.ipucuSeviyesi < ipucuSayisi ? (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  varyant="ipucu"
                  ikon="/ikon/ampul.svg"
                  disabled={kilitli}
                  onClick={handleIpucuIste}
                  className="max-w-full"
                >
                  İpucu al
                </Button>
              </div>
            ) : null}

            {sonAcilanIpucu ? (
              <div data-testid="acilan-ipucu-alani" className="w-full min-w-0">
                <IpucuBalonu
                  seviye={sonAcilanSeviye}
                  toplam={ipucuSayisi}
                  className="!rounded-[28px] !p-5 sm:!p-6"
                >
                  <p className="break-words font-okuma text-[20px] font-extrabold leading-snug sm:text-[22px]">
                    {sonAcilanIpucu}
                  </p>
                  {sesliOkumaVar ? (
                    <div className="mt-4">
                      <button
                        type="button"
                        data-sesli-oku-btn="true"
                        aria-pressed={okunan === sonAcilanIpucu.trim()}
                        onClick={() => sesliOkuVeyaDurdur(sonAcilanIpucu)}
                        className="inline-flex min-h-[44px] max-w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border-2 border-cizgi bg-kart px-3.5 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                      >
                        <Image
                          src="/ikon/hoparlor.svg"
                          alt=""
                          width={20}
                          height={20}
                          unoptimized
                          aria-hidden="true"
                          className="h-5 w-5 shrink-0 object-contain"
                        />
                        <span>
                          {okunan === sonAcilanIpucu.trim()
                            ? "Dinleniyor…"
                            : "İpucunu sesli oku"}
                        </span>
                      </button>
                    </div>
                  ) : null}
                </IpucuBalonu>
              </div>
            ) : null}
          </div>
        ) : null}

        <AdimBalonu
          mesaj={anlatBalonMesaj}
          yonlendirme={anlatBalonYonlendirme}
          yukleniyor={anlatBalonYukleniyor}
          onSesliOku={sesliOkumaVar ? sesliOkuVeyaDurdur : null}
          className="mt-0"
        />

        {canliAiDestekli && !kilitli ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {!adimaAnlatAcik ? (
                <AdimaAnlat
                  acik={false}
                  onAcikDegis={setAdimaAnlatAcik}
                  onGonder={handleAdimaAnlatGonder}
                  yukleniyor={anlatBalonYukleniyor}
                  disabled={kilitli}
                  hataMesaji={anlatHata}
                />
              ) : null}
            </div>

            {adimaAnlatAcik ? (
              <AdimaAnlat
                acik={true}
                onAcikDegis={setAdimaAnlatAcik}
                onGonder={handleAdimaAnlatGonder}
                yukleniyor={anlatBalonYukleniyor}
                disabled={kilitli}
                hataMesaji={anlatHata}
              />
            ) : null}
          </div>
        ) : null}

        {matematikOtomatikDefterOku && !kilitli ? (
          <div className="flex flex-col gap-3 border-t-2 border-cizgi/60 pt-4">
            <DefterKamera
              onDosyaSec={handleDefterDosyaSec}
              onHata={handleDefterOkuHata}
              yukleniyor={defterOkuYukleniyor}
              disabled={kilitli}
              etiket={DEFTER_OKU_BUTON_METNI}
              boyut="kompakt"
              varyant="ikincil"
            />
            <AdimBalonu
              mesaj={defterOkuMesaj}
              yukleniyor={defterOkuYukleniyor}
              yukleniyorMetni={DEFTER_OKU_BEKLEME_MESAJ}
              onSesliOku={sesliOkumaVar ? sesliOkuVeyaDurdur : null}
              className="mt-0"
            />
          </div>
        ) : null}
      </YardimPaneli>
    </div>
  );
}
