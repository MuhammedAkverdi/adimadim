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
import { AdimaAnlat } from "./AdimaAnlat";
import { AdimBalonu } from "./AdimBalonu";
import { canliIpucuIste, defterKontrolIste } from "./canliAi";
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
import { useGeriSayim } from "./useGeriSayim";

export const KART_SURESI_SN = 120;
export const MOLA_SURESI_SN = 60;
export const ODAK_MOLA_SURESI_SN = 45;
export const ODAK_MOLA_BEKLEME_SN = 15;
export const ODAK_MOLA_GRUP_BOYUTU = 2;

export interface MatematikAkisiProps {
  odev: Odev;
  baslangicSoruIndeks?: number;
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
  demoModu,
  onOlay,
  onBitir,
}: MatematikAkisiProps) {
  const [durum, dispatch] = useReducer(
    (onceki: Parameters<typeof akisReducer>[0], eylem: Parameters<typeof akisReducer>[1]) =>
      akisReducer(onceki, eylem),
    { sorular: odev.sorular, baslangic: baslangicSoruIndeks },
    ({ sorular, baslangic }) => akisBaslat(sorular, baslangic),
  );
  const [girdi, setGirdi] = useState("");
  const [molaSayacAnahtari, setMolaSayacAnahtari] = useState(0);
  const [kartSayacAnahtari, setKartSayacAnahtari] = useState(0);
  const [balonMesaj, setBalonMesaj] = useState<string | null>(null);
  const [balonAltMesaj, setBalonAltMesaj] = useState<string | null>(null);
  const [balonYukleniyor, setBalonYukleniyor] = useState(false);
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
  const [odakMolaAcik, setOdakMolaAcik] = useState(false);
  const [odakMolaSayisi, setOdakMolaSayisi] = useState(0);
  const [cevapOdaklandi, setCevapOdaklandi] = useState(false);

  const canliAbortRef = useRef<AbortController | null>(null);
  const yardimBtnRef = useRef<HTMLButtonElement | null>(null);
  const sonOtomatikOkunanKartRef = useRef<string | null>(null);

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
    setBalonYukleniyor(false);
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
        setBalonYukleniyor(true);
        setDefterOkuYukleniyor(false);
        setDefterOkuMesaj(null);

        const oncekiIpuclari = oncekiIpuclariniTopla();
        const girilenCevap = girdi.trim();

        void canliIpucuIste({
          soru: aktifSoru,
          cocugunCevabi: girilenCevap,
          oncekiIpuclari,
          signal: controller.signal,
        }).then((yanit) => {
          if (controller.signal.aborted) return;
          setBalonYukleniyor(false);
          if (yanit) {
            setBalonMesaj(yanit);
            setBalonAltMesaj(null);
            setOncekiCanliIpuclari((onceki) => [...onceki, yanit]);
            setYardimAcik(true);
          }
        });
      }
    }
  }

  async function handleAdimaAnlatGonder(anlatim: string) {
    if (!aktifSoru || !canliAiDestekli || kilitli) return;

    canliAbortRef.current?.abort();
    const controller = new AbortController();
    canliAbortRef.current = controller;

    setBalonMesaj(null);
    setBalonAltMesaj(null);
    setBalonYukleniyor(true);
    setDefterOkuYukleniyor(false);
    setDefterOkuMesaj(null);

    const oncekiIpuclari = oncekiIpuclariniTopla();
    const yanit = await canliIpucuIste({
      soru: aktifSoru,
      cocugunAnlattigi: anlatim,
      oncekiIpuclari,
      signal: controller.signal,
    });

    if (controller.signal.aborted) return;
    setBalonYukleniyor(false);

    if (yanit) {
      setBalonMesaj(yanit);
      setBalonAltMesaj(null);
      setOncekiCanliIpuclari((onceki) => [...onceki, yanit]);
      if (sesliOkumaVar) {
        void tercihliSesliOku(yanit);
      }
    }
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

  function kendinKararUygula(karar: DefterKontrolKarari) {
    if (!aktifSoru) return;

    if (karar.tip === "tamam") {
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
      kendinKararUygula({ tip: "tamam", tesvik: "" });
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
    kendinKararUygula(karar);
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
    kendinKararUygula(karar);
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
    if (!aktifSoru || durum.asama !== "kart") return;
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
    olayBildir({
      tip: "kendin_isaretledi",
      soru_id: aktifSoru.id,
      zaman: Date.now(),
    });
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
    dispatch({ tip: "IPUCU_ISTE", maksIpucu: ipucuSayisi });
  }

  function handleIpucuKapat() {
    durdur();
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

        <TopBar className="shrink-0">
          <OdakToggle />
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

        <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col items-center justify-center gap-8 overflow-y-auto px-6 py-6 md:flex-row">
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

        <TopBar className="shrink-0">
          <OdakToggle />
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

        <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[820px] flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-6 text-center">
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

          <TopBar className="shrink-0">
            <OdakToggle />
            {!odakModu ? (
              <Timer kalanSn={kartSayaci.kalanSn} toplamSn={KART_SURESI_SN} />
            ) : null}
          </TopBar>

          <div className="relative z-10 mx-auto flex w-full max-w-[1040px] shrink-0 flex-col items-center gap-2.5 px-4 pt-2 pb-1 sm:px-6">
            <KartGezinme
              geriMumkun={durum.soruIndeks > 0}
              ileriMumkun={durum.soruIndeks < durum.toplamSoru - 1}
              onGeri={() => handleKartaGit(durum.soruIndeks - 1)}
              onIleri={() => handleKartaGit(durum.soruIndeks + 1)}
              className="shrink-0"
            />
            <div className="flex w-full shrink-0 justify-center">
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
                  simdiki={durum.soruIndeks + 1}
                  cozulenler={durum.cozulenSoruIndeksleri}
                  onAdimSec={handleKartaGit}
                />
              )}
            </div>
          </div>

          <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col gap-4 overflow-y-auto px-4 pt-2 pb-4 sm:px-6">
              <div className="rounded-[28px] border-2 border-cizgi bg-kart/90 px-7 py-5 font-arayuz text-[22px] font-bold text-metin-ikincil">
                {aktifSoru.govde}
              </div>

              <motion.div
                key={`ipucu-${durum.soruIndeks}-${durum.mikroAdimIndeks}-${gosterilenSeviye}`}
                initial={gecisBaslangic}
                animate={gecisHedef}
                transition={{ duration: odakModu ? 0 : 0.3, ease: "easeOut" }}
                className="flex flex-col items-center gap-8 md:flex-row md:items-end"
              >
              {!odakModu ? (
                <div className="shrink-0">
                  <Mascot hal="dusunen" boyut={200} />
                </div>
              ) : null}

              <IpucuBalonu
                seviye={gosterilenSeviye}
                toplam={ipucuSayisi}
                className="w-full flex-1"
              >
                <p
                  className={
                    odakModu
                      ? "max-w-[30ch] font-okuma text-[28px] leading-[1.7] text-metin-ana sm:text-[34px]"
                      : "font-okuma text-[24px] leading-[1.48] text-metin-ana sm:text-[30px]"
                  }
                >
                  {ipucuMetni}
                </p>
                <p className="mt-4 font-arayuz text-[18px] font-bold text-metin-ikincil">
                  Cevabı ben söylemem; sen bulacaksın. Ben yanındayım.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <Button
                    varyant="ana"
                    ikon="/ikon/onay.svg"
                    onClick={handleIpucuKapat}
                  >
                    Anladım, deniyorum
                  </Button>

                  {durum.ipucuSeviyesi < ipucuSayisi ? (
                    <Button
                      varyant="ikincil"
                      ikon="/ikon/ampul.svg"
                      onClick={handleIpucuIste}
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

      <TopBar className="shrink-0">
        <OdakToggle />
        {!odakModu ? (
          <Timer kalanSn={kartSayaci.kalanSn} toplamSn={KART_SURESI_SN} />
        ) : null}
      </TopBar>

      <div className="relative z-10 mx-auto flex w-full max-w-[1040px] shrink-0 flex-col items-center gap-2.5 px-4 pt-2 pb-1 sm:px-6">
        <KartGezinme
          geriMumkun={durum.soruIndeks > 0}
          ileriMumkun={durum.soruIndeks < durum.toplamSoru - 1}
          onGeri={() => handleKartaGit(durum.soruIndeks - 1)}
          onIleri={() => handleKartaGit(durum.soruIndeks + 1)}
          className="shrink-0"
        />
        <div className="flex w-full shrink-0 justify-center">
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
              simdiki={durum.soruIndeks + 1}
              cozulenler={durum.cozulenSoruIndeksleri}
              onAdimSec={handleKartaGit}
            />
          )}
        </div>
      </div>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 flex-col items-center px-4 pt-2 pb-4 sm:px-6">
        <motion.div
          key={`kart-${durum.soruIndeks}-${durum.asama}`}
          initial={gecisBaslangic}
          animate={gecisHedef}
          transition={{ duration: gecisSure, ease: "easeOut" }}
          className="flex min-h-0 w-full flex-1 flex-col pb-3"
        >
          <Card
            data-testid="soru-karti"
            className="max-h-full w-full min-w-0 overflow-y-auto !px-6 !py-6 sm:!px-12 sm:!py-8"
          >
            {odakModu ? (
              durum.asama === "kart" ? (
                <p
                  data-testid="simdi-satiri"
                  className="font-arayuz text-[20px] font-extrabold text-yesil-koyu"
                >
                  {simdiMetni}
                </p>
              ) : null
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Chip renk="mavi">{`Soru ${aktifSoru.no} · Matematik`}</Chip>
                <OdevSayfasi gizle={demoModu ?? fixtureOdevMi(odev)} />
              </div>
            )}

            <h1
              className={
                odakModu
                  ? "mt-5 max-w-[30ch] break-words font-baslik text-[38px] font-extrabold leading-[1.7] text-metin-ana sm:text-[55px]"
                  : "mt-6 break-words font-baslik text-[32px] font-extrabold leading-tight text-metin-ana sm:text-[46px]"
              }
            >
              {aktifSoru.govde}
            </h1>

            <SoruGorseli
              soru={aktifSoru}
              demoModu={demoModu ?? fixtureOdevMi(odev)}
              className="mt-5"
            />

            {durum.asama === "dogru" ? (
              <div
                role="status"
                className="mt-8 flex flex-col items-center gap-6 rounded-[28px] bg-yesil-acik/60 px-6 py-8 text-center"
              >
                {odakModu ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-yesil font-baslik text-[36px] font-extrabold text-metin-ters"
                    >
                      ✓
                    </span>
                    <p className="font-baslik text-[32px] font-extrabold text-yesil-koyu">
                      Harika!
                    </p>
                  </>
                ) : (
                  <>
                    <div className="relative flex flex-col items-center">
                      <StarBurst aktif={true} />
                      <Mascot hal="sevincli" boyut={150} />
                    </div>
                    <p className="font-baslik text-[40px] font-extrabold text-yesil-koyu">
                      Harika!
                    </p>
                    {defterTesvik ? (
                      <p className="font-okuma text-[20px] font-bold text-metin-ana sm:text-[22px]">
                        {defterTesvik}
                      </p>
                    ) : null}
                  </>
                )}
                {dogruYazilis ? (
                  <p className="font-okuma text-[20px] font-bold text-metin-ana sm:text-[22px]">
                    {`Doğru yazılışı: ${dogruYazilis}`}
                  </p>
                ) : null}
                <Button
                  varyant="ana"
                  ikon="/ikon/ok.svg"
                  onClick={handleSonrakiKart}
                >
                  {sonSoruMu ? "Bitir" : "Sonraki soru"}
                </Button>
              </div>
            ) : (
              <div className="mt-8">
                {aktifSoru.kontrol === "kendin_isaretle" ? (
                  <div className="flex flex-col gap-4">
                    {!odakModu ? (
                      <p className="font-arayuz text-[22px] font-extrabold text-metin-ana sm:text-[24px]">
                        {DEFTER_YONERGE_METNI}
                      </p>
                    ) : null}
                    <form
                      onSubmit={handleKendinCevapKontrol}
                      onFocus={() => setCevapOdaklandi(true)}
                      className="flex flex-wrap items-center gap-4"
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
                            ? "w-full max-w-[360px] text-[24px]"
                            : "w-full max-w-[260px]"
                        }
                      />
                      <Button
                        type="submit"
                        varyant="ana"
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
                    className="flex flex-col gap-5"
                  >
                    <div
                      role="group"
                      aria-label="Seçenekler"
                      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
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
                              "flex min-h-[68px] cursor-pointer items-center gap-4 rounded-[24px] border-[3px] px-5 py-3 text-left font-arayuz text-[22px] font-extrabold text-metin-ana transition-colors duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50",
                              secili
                                ? "border-yesil bg-yesil-acik"
                                : "border-cizgi bg-kart hover:bg-zemin",
                            ].join(" ")}
                          >
                            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lila font-baslik text-[22px] font-extrabold text-metin-ters">
                              {secenek.harf}
                            </span>
                            <span className="font-okuma text-[24px]">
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
                    className="flex flex-wrap items-center gap-4"
                  >
                    {!odakModu ? (
                      <label
                        htmlFor="cevap-kutusu"
                        className="font-arayuz text-[22px] font-extrabold text-metin-ana"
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
                          ? "w-full max-w-[260px] text-[24px]"
                          : "w-full max-w-[260px]"
                      }
                    />
                    <Button
                      type="submit"
                      varyant="ana"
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
                    className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border-2 border-sari bg-sari-acik px-5 py-4"
                  >
                    <p className="font-arayuz text-[20px] font-extrabold text-metin-ana">
                      {durum.geriBildirimMesaji}
                    </p>
                    {durum.sonrakiMumkun ? (
                      aktifSoru.kontrol === "kendin_isaretle" && kilitli ? (
                        <Button
                          varyant="ikincil"
                          ikon="/ikon/ok.svg"
                          onClick={handleVeliyleGec}
                        >
                          {DEFTER_VELI_BUTON_METNI}
                        </Button>
                      ) : (
                        <Button
                          varyant="ikincil"
                          ikon="/ikon/ok.svg"
                          onClick={handleSonrakiKart}
                        >
                          {sonSoruMu ? "Bitir" : "Sonraki soru"}
                        </Button>
                      )
                    ) : null}
                  </div>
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
                  <div className="mt-6 flex flex-nowrap items-center gap-3 border-t-2 border-cizgi/70 pt-5">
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
                  <div className="mt-6 flex flex-wrap items-center gap-3 border-t-2 border-cizgi/70 pt-5">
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
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-cizgi/70 pt-5">
                    <div className="flex flex-wrap items-center gap-3">
                      {sesliOkumaVar ? (
                        <button
                          type="button"
                          data-sesli-oku-btn="true"
                          aria-pressed={okunan === soruOkumaMetni.trim()}
                          onClick={() => sesliOkuVeyaDurdur(soruOkumaMetni)}
                          className="inline-flex min-h-[44px] max-w-full cursor-pointer items-center gap-2 rounded-[18px] border-2 border-cizgi bg-zemin px-4 py-2 font-arayuz text-[16px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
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
                      className="inline-flex min-h-[56px] max-w-full cursor-pointer items-center justify-center gap-3 rounded-[24px] border-[3px] border-cizgi bg-kart pl-3.5 pr-6 font-baslik text-[22px] font-extrabold leading-none text-yesil-koyu shadow-[0_5px_0_var(--cizgi)] select-none active:enabled:translate-y-0.5 active:enabled:shadow-[0_2px_0_var(--cizgi)] hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yesil-acik">
                        <Image
                          src="/maskot/kaplumbaga-mutlu.svg"
                          alt=""
                          width={24}
                          height={24}
                          unoptimized
                          aria-hidden="true"
                          className="h-6 w-6 object-contain"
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

        {ipucuSayisi > 0 && durum.ipucuSeviyesi < ipucuSayisi ? (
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

        <AdimBalonu
          mesaj={balonMesaj}
          altMesaj={balonAltMesaj}
          yukleniyor={balonYukleniyor}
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
                  yukleniyor={balonYukleniyor}
                  disabled={kilitli}
                />
              ) : null}
            </div>

            {adimaAnlatAcik ? (
              <AdimaAnlat
                acik={true}
                onAcikDegis={setAdimaAnlatAcik}
                onGonder={handleAdimaAnlatGonder}
                yukleniyor={balonYukleniyor}
                disabled={kilitli}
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
