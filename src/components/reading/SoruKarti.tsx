"use client";

import Image from "next/image";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { AdimBalonu } from "@/components/child/AdimBalonu";
import { DefterKamera } from "@/components/child/DefterKamera";
import { YardimPaneli } from "@/components/child/YardimPaneli";
import {
  SoruGorseli,
  soruOkumaMetniOlustur,
} from "@/components/child/SoruGorseli";
import { TasmaSolmasi } from "@/components/child/TasmaSolmasi";
import {
  BOS_CEVAP_MESAJ,
  CEVAP_BEKLEME_MESAJ,
  DEFTER_BEKLEME_MESAJ,
  DEFTER_BUTON_METNI,
  DEFTER_VELI_BUTON_METNI,
  DEFTER_VELI_MESAJ,
  DEFTER_YONERGE_METNI,
  type DefterKontrolKarari,
  kendinCevapKontrolEt,
  kendinDefterKontrolEt,
  yerelKendinCevapKontrol,
} from "@/components/child/defterKontrol";
import {
  AnswerBox,
  Button,
  Card,
  Chip,
  StarBurst,
  StickyNote,
} from "@/components/ui";
import { useOdak } from "@/components/ui/useOdak";
import { cevapKontrolDetay } from "@/lib/check";
import { dersEtiketi } from "@/lib/ders";
import { tercihliSesliOku } from "@/lib/ses/useSes";
import { olayEkleSimdi } from "@/lib/session/oturum";
import type { Ders, IpucuSeviyesi, OkumaMetni, Soru } from "@/lib/types";
import { OkumaPaneli } from "./OkumaPaneli";
import {
  onYukleMetin,
  sesiDurdur,
  seslendir,
  useOkunanMetin,
  useSesliOkumaVar,
} from "./sesliOku";

const EN_FAZLA_YANLIS = 3;
const ORTA_UZUN_SORU_ESIGI = 120;
const UZUN_SORU_ESIGI = 200;

const KUCUK_IKINCIL_BTN =
  "inline-flex min-h-[44px] max-w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border-2 border-cizgi bg-kart px-3.5 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50";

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

export interface CozulenCevap {
  cevap: string;
  dogruYazilis?: string;
}

export interface SoruKartiProps {
  soru: Soru;
  ders?: Ders;
  metin?: OkumaMetni;
  demoModu?: boolean;
  sonSoruMu: boolean;
  cozulduMu?: boolean;
  cozulenCevap?: CozulenCevap;
  onCozuldu?: (kayit: CozulenCevap) => void;
  onSonraki: (sonuc: { cozuldu: boolean }) => void;
}

export function SoruKarti({
  soru,
  ders = "turkce",
  metin,
  demoModu,
  sonSoruMu,
  cozulduMu = false,
  cozulenCevap,
  onCozuldu,
  onSonraki,
}: SoruKartiProps) {
  const secenekliOtomatik =
    soru.cevap_turu === "secenek" && soru.kontrol !== "kendin_isaretle";
  const baslangicCozuldu = Boolean(cozulduMu || cozulenCevap);
  const [deger, setDeger] = useState(
    secenekliOtomatik ? "" : (cozulenCevap?.cevap ?? ""),
  );
  const [secilen, setSecilen] = useState<string | null>(
    secenekliOtomatik ? (cozulenCevap?.cevap || null) : null,
  );
  const [yanlis, setYanlis] = useState(0);
  const [dogru, setDogru] = useState(baslangicCozuldu);
  const [dogruYazilis, setDogruYazilis] = useState<string | null>(
    cozulenCevap?.dogruYazilis ?? null,
  );
  const [uyari, setUyari] = useState(false);
  const [seviye, setSeviye] = useState<0 | IpucuSeviyesi>(0);
  const [mikroAdimIndeks, setMikroAdimIndeks] = useState(0);
  const [metinAcik, setMetinAcik] = useState(false);
  const [yardimAcik, setYardimAcik] = useState(false);
  const [defterYukleniyor, setDefterYukleniyor] = useState(false);
  const [defterBeklemeMetni, setDefterBeklemeMetni] = useState(
    DEFTER_BEKLEME_MESAJ,
  );
  const [defterBalonMesaj, setDefterBalonMesaj] = useState<string | null>(null);
  const [defterBalonAltMesaj, setDefterBalonAltMesaj] = useState<string | null>(null);
  const [defterHata, setDefterHata] = useState<string | null>(null);
  const [defterTesvik, setDefterTesvik] = useState<string | null>(null);
  const [cevapOdaklandi, setCevapOdaklandi] = useState(false);
  const defterAbortRef = useRef<AbortController | null>(null);
  const sonOtomatikOkunanIdRef = useRef<string | null>(null);
  const yardimBtnRef = useRef<HTMLButtonElement | null>(null);
  const sesli = useSesliOkumaVar();
  const okunan = useOkunanMetin();
  const odakModu = useOdak();
  const yardimPanelId = useId();

  useEffect(() => {
    return () => {
      sesiDurdur();
      defterAbortRef.current?.abort();
      defterAbortRef.current = null;
    };
  }, []);

  const kilitli = !dogru && yanlis >= EN_FAZLA_YANLIS;
  const bitti = dogru || kilitli;
  const aktifMikroAdim = soru.mikro_adimlar[mikroAdimIndeks] ?? soru.mikro_adimlar[0];
  const cokluMikroAdim = soru.mikro_adimlar.length > 1;
  const sonrakiMikroAdimVar = mikroAdimIndeks < soru.mikro_adimlar.length - 1;
  const ipuclari = aktifMikroAdim.sokratik_ipuclari;
  const ipucuSayisi = ipuclari.length;
  const aktifIpucu =
    seviye > 0 && seviye <= ipucuSayisi ? (ipuclari[seviye - 1] ?? null) : null;
  const vurgulu =
    ipucuSayisi >= 1 && seviye === ipucuSayisi ? soru.kanit_cumle_no : undefined;

  const soruOkumaMetni = soruOkumaMetniOlustur(soru);

  useEffect(() => {
    if (soruOkumaMetni) {
      void onYukleMetin(soruOkumaMetni);
    }
  }, [soruOkumaMetni]);

  useEffect(() => {
    if (!odakModu) {
      sonOtomatikOkunanIdRef.current = null;
      return;
    }
    if (
      !dogru &&
      sesli &&
      soruOkumaMetni &&
      sonOtomatikOkunanIdRef.current !== soru.id
    ) {
      sonOtomatikOkunanIdRef.current = soru.id;
      void tercihliSesliOku(soruOkumaMetni);
    }
  }, [odakModu, dogru, sesli, soru.id, soruOkumaMetni]);

  useEffect(() => {
    if (aktifIpucu) {
      void onYukleMetin(aktifIpucu);
    }
  }, [aktifIpucu]);

  function kontrolEt(girdi: string) {
    if (bitti) return;
    const { sonuc, dogruYazilis: yazilis } = cevapKontrolDetay(soru, girdi);
    // Geçersiz giriş deneme sayılmaz ve oturuma yazılmaz.
    setUyari(sonuc === "gecersiz");
    if (sonuc === "gecersiz") return;
    olayEkleSimdi({ tip: "cevap_verildi", soru_id: soru.id, dogru: sonuc === "dogru" });
    if (sonuc === "dogru") {
      const temizCevap = girdi.trim();
      setDogruYazilis(yazilis ?? null);
      setDogru(true);
      onCozuldu?.({
        cevap: temizCevap,
        ...(yazilis ? { dogruYazilis: yazilis } : {}),
      });
    } else {
      setDogruYazilis(null);
      setYanlis((n) => n + 1);
    }
  }

  function gonder(olay: FormEvent) {
    olay.preventDefault();
    kontrolEt(deger);
  }

  function ipucuAc() {
    if (bitti || ipucuSayisi <= 0 || seviye >= ipucuSayisi) return;
    const yeni = (seviye + 1) as IpucuSeviyesi;
    olayEkleSimdi({ tip: "ipucu_acildi", soru_id: soru.id, seviye: yeni });
    setSeviye(yeni);
    // Son ipucunda kanıt cümlesi görünsün diye metin açılır.
    if (yeni === ipucuSayisi) setMetinAcik(true);
  }

  function mikroAdimIlerle() {
    if (!sonrakiMikroAdimVar || bitti) return;
    sesiDurdur();
    setMikroAdimIndeks((i) => i + 1);
    setSeviye(0);
  }

  function kendinKararUygula(
    karar: DefterKontrolKarari,
    kabulCevap?: string,
    kabulDogruYazilis?: string | null,
  ) {
    if (karar.tip === "tamam") {
      olayEkleSimdi({ tip: "kendin_isaretledi", soru_id: soru.id });
      olayEkleSimdi({ tip: "cevap_verildi", soru_id: soru.id, dogru: true });
      setDogru(true);
      setDefterTesvik(karar.tesvik || null);
      onCozuldu?.({
        cevap: (kabulCevap ?? "").trim(),
        ...(kabulDogruYazilis ? { dogruYazilis: kabulDogruYazilis } : {}),
      });
      return;
    }

    if (karar.tip === "yanlis") {
      olayEkleSimdi({ tip: "cevap_verildi", soru_id: soru.id, dogru: false });
      const yeniYanlis = yanlis + 1;
      setYanlis(yeniYanlis);
      if (yeniYanlis < EN_FAZLA_YANLIS) {
        setDefterBalonMesaj(karar.mesaj);
        setDefterBalonAltMesaj(karar.altMesaj);
      }
      return;
    }

    if (karar.tip === "okunamadi") {
      setDefterBalonMesaj(karar.mesaj);
      setDefterBalonAltMesaj(null);
      return;
    }

    setDefterHata(karar.mesaj);
  }

  async function handleKendinCevapGonder(olay: FormEvent) {
    olay.preventDefault();
    if (bitti || defterYukleniyor) return;

    const temiz = deger.trim();
    if (temiz.length === 0) {
      setUyari(true);
      return;
    }

    setUyari(false);
    setDefterBalonMesaj(null);
    setDefterBalonAltMesaj(null);
    setDefterHata(null);

    if (yerelKendinCevapKontrol(soru, temiz) === "dogru") {
      const detay = cevapKontrolDetay({ ...soru, kontrol: "otomatik" }, temiz);
      setDogruYazilis(detay.dogruYazilis ?? null);
      defterAbortRef.current?.abort();
      kendinKararUygula({ tip: "tamam", tesvik: "" }, temiz, detay.dogruYazilis);
      return;
    }

    defterAbortRef.current?.abort();
    const controller = new AbortController();
    defterAbortRef.current = controller;

    setDefterBeklemeMetni(CEVAP_BEKLEME_MESAJ);
    setDefterYukleniyor(true);

    const karar = await kendinCevapKontrolEt({
      soru,
      cevap: temiz,
      signal: controller.signal,
    });

    if (controller.signal.aborted) return;
    setDefterYukleniyor(false);
    kendinKararUygula(karar, temiz);
  }

  async function handleDefterDosyaSec(dosya: File) {
    if (bitti) return;

    defterAbortRef.current?.abort();
    const controller = new AbortController();
    defterAbortRef.current = controller;

    setUyari(false);
    setDefterBeklemeMetni(DEFTER_BEKLEME_MESAJ);
    setDefterYukleniyor(true);
    setDefterBalonMesaj(null);
    setDefterBalonAltMesaj(null);
    setDefterHata(null);

    const karar = await kendinDefterKontrolEt({
      soru,
      dosya,
      signal: controller.signal,
    });

    if (controller.signal.aborted) return;
    setDefterYukleniyor(false);
    kendinKararUygula(karar, deger.trim());
  }

  function handleDefterKameraHata(mesaj: string) {
    if (bitti) return;
    setDefterYukleniyor(false);
    setDefterBalonMesaj(null);
    setDefterBalonAltMesaj(null);
    setDefterHata(mesaj);
  }

  function kendimYaptim() {
    defterAbortRef.current?.abort();
    sesiDurdur();
    if (!kilitli) {
      olayEkleSimdi({ tip: "kendin_isaretledi", soru_id: soru.id });
      onCozuldu?.({ cevap: deger.trim() });
    }
    onSonraki({ cozuldu: !kilitli });
  }

  function sonrakiSoru() {
    sesiDurdur();
    onSonraki({ cozuldu: dogru });
  }

  function odakEtkilesimdeSesiDurdur(event: SyntheticEvent) {
    if (!odakModu) return;
    const hedef = event.target as HTMLElement | null;
    if (hedef?.closest?.("[data-sesli-oku-btn]")) return;
    sesiDurdur();
  }

  const simdiMetni =
    yanlis > 0
      ? "Şimdi: bir daha bak, istersen yardım iste."
      : cevapOdaklandi
        ? "Şimdi: defterinde çöz, cevabı yaz."
        : "Şimdi: soruyu oku.";
  const ortaUzunSoru = soru.govde.length >= ORTA_UZUN_SORU_ESIGI;
  const uzunSoru = soru.govde.length >= UZUN_SORU_ESIGI;
  const cevapBilinmiyor =
    dogru && Boolean(cozulduMu) && cozulenCevap === undefined;
  const durumMesajiVar =
    dogru ||
    kilitli ||
    uyari ||
    (yanlis > 0 && soru.kontrol !== "kendin_isaretle");

  return (
    <div
      onPointerDownCapture={odakEtkilesimdeSesiDurdur}
      onKeyDownCapture={odakEtkilesimdeSesiDurdur}
      className={[
        "mx-auto flex min-h-0 w-full max-w-[820px] min-w-0 flex-1 flex-col gap-3 pb-2 sm:gap-4",
        metin && metinAcik ? "overflow-y-auto" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Card
        data-testid="soru-karti"
        className="flex max-h-full min-h-0 w-full min-w-0 shrink-0 flex-col overflow-x-hidden overflow-y-auto !rounded-[28px] !px-4 !py-3.5 sm:!rounded-[36px] sm:!px-8 sm:!py-5 [@media(max-height:800px)]:!py-3.5 [@media(max-height:700px)]:!py-3"
      >
        <TasmaSolmasi
          uzunSoru={uzunSoru}
          sifirlamaAnahtari={`${soru.id}-${odakModu ? "odak" : "normal"}`}
        >
          {odakModu ? (
            !bitti ? (
              <p
                data-testid="simdi-satiri"
                className="font-arayuz text-[15px] font-extrabold text-yesil-koyu sm:text-[18px] [@media(max-height:760px)]:text-[16px]"
              >
                {simdiMetni}
              </p>
            ) : null
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              <Chip renk="lila">{`${dersEtiketi(ders)} · Soru ${soru.no}`}</Chip>
            </div>
          )}

          <h1
            className={
              odakModu
                ? ortaUzunSoru
                  ? "mt-2 max-w-[30ch] break-words font-baslik text-[clamp(1.5rem,4.4vh,2.55rem)] font-extrabold leading-[1.45] sm:mt-3 [@media(max-height:700px)]:mt-1.5 [@media(max-height:700px)]:text-[clamp(1.3rem,3.75vh,1.85rem)] [@media(max-height:700px)]:leading-[1.35]"
                  : "mt-2 max-w-[30ch] break-words font-baslik text-[clamp(1.75rem,5.2vh,3rem)] font-extrabold leading-[1.45] sm:mt-3 [@media(max-height:700px)]:mt-1.5 [@media(max-height:700px)]:text-[clamp(1.5rem,4.4vh,2.2rem)] [@media(max-height:700px)]:leading-[1.35]"
                : ortaUzunSoru
                  ? "mt-2 break-words font-baslik text-[clamp(1.35rem,4.25vh,2.35rem)] font-extrabold leading-[1.25] sm:mt-3 [@media(max-height:700px)]:mt-1.5 [@media(max-height:700px)]:text-[clamp(1.2rem,3.6vh,1.7rem)]"
                  : "mt-2 break-words font-baslik text-[clamp(1.6rem,5vh,2.75rem)] font-extrabold leading-[1.25] sm:mt-3 [@media(max-height:700px)]:mt-1.5 [@media(max-height:700px)]:text-[clamp(1.4rem,4.2vh,2rem)]"
            }
          >
            {soru.govde}
          </h1>

          <SoruGorseli
            soru={soru}
            demoModu={demoModu}
            className="mt-2.5 sm:mt-3 [@media(max-height:760px)]:mt-2"
          />
        </TasmaSolmasi>

        <div className="mt-3 shrink-0 sm:mt-4 [@media(max-height:760px)]:mt-2.5">
        {soru.kontrol === "kendin_isaretle" ? (
          <div className="flex flex-col items-start gap-2.5 sm:gap-3 [@media(max-height:760px)]:gap-2">
            {!odakModu ? (
              <p className="text-[16px] font-bold sm:text-[19px] [@media(max-height:760px)]:text-[16px]">{DEFTER_YONERGE_METNI}</p>
            ) : null}
            <form
              onSubmit={handleKendinCevapGonder}
              onFocus={() => setCevapOdaklandi(true)}
              className="flex w-full flex-wrap items-center gap-2.5 sm:gap-3.5"
            >
              <AnswerBox
                value={deger}
                onChange={(v) => {
                  setDeger(v);
                  setUyari(false);
                }}
                aria-label="Cevabın"
                inputMode={soru.cevap_turu === "sayi" ? "numeric" : "text"}
                placeholder="Yaz"
                disabled={bitti || defterYukleniyor}
                maxLength={200}
                className="!h-[76px] w-full max-w-[420px] !text-[28px] [@media(max-height:700px)]:!h-[60px] [@media(max-height:700px)]:!text-[22px]"
              />
              <Button
                type="submit"
                boyut="kisa-ekran"
                ikon="/ikon/onay.svg"
                disabled={bitti || defterYukleniyor}
                className="max-w-full"
              >
                Kontrol et
              </Button>
            </form>
          </div>
        ) : soru.cevap_turu === "secenek" ? (
          <div
            onFocus={() => setCevapOdaklandi(true)}
            className="flex flex-col gap-2 sm:gap-2.5 [@media(max-height:760px)]:gap-1.5"
          >
            {soru.secenekler?.map((secenek) => (
              <button
                key={secenek.harf}
                type="button"
                disabled={bitti}
                aria-pressed={secilen === secenek.harf}
                onClick={() => {
                  setCevapOdaklandi(true);
                  setSecilen(secenek.harf);
                  kontrolEt(secenek.harf);
                }}
                className={[
                  "flex min-h-[46px] w-full min-w-0 cursor-pointer items-center gap-3 rounded-[18px] border-[3px] bg-zemin px-3 py-1.5 text-left text-[17px] font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed sm:min-h-[56px] sm:gap-3.5 sm:rounded-[20px] sm:px-4 sm:py-2 sm:text-[21px] [@media(max-height:760px)]:min-h-[44px] [@media(max-height:760px)]:py-1.5 [@media(max-height:760px)]:text-[17px]",
                  secilen === secenek.harf ? "border-lila" : "border-cizgi",
                ].join(" ")}
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lila font-baslik text-[17px] text-metin-ters sm:h-10 sm:w-10 sm:text-[20px] [@media(max-height:760px)]:h-8 [@media(max-height:760px)]:w-8 [@media(max-height:760px)]:text-[16px]">
                  {secenek.harf}
                </span>
                <span className="min-w-0 break-words">{secenek.metin}</span>
              </button>
            ))}
          </div>
        ) : (
          <form
            onSubmit={gonder}
            onFocus={() => setCevapOdaklandi(true)}
            className="flex flex-wrap items-center gap-2.5 sm:gap-3.5"
          >
            <AnswerBox
              value={deger}
              onChange={(v) => {
                setDeger(v);
                setUyari(false);
              }}
              aria-label="Cevabın"
              inputMode={soru.cevap_turu === "sayi" ? "numeric" : "text"}
              placeholder="Yaz"
              disabled={bitti}
              className="!h-[76px] w-full max-w-[420px] !text-[28px] [@media(max-height:700px)]:!h-[60px] [@media(max-height:700px)]:!text-[22px]"
            />
            <Button
              type="submit"
              boyut="kisa-ekran"
              ikon="/ikon/onay.svg"
              disabled={bitti}
              className="max-w-full"
            >
              Kontrol et
            </Button>
          </form>
        )}

        <div
          role="status"
          className={
            durumMesajiVar
              ? "mt-2.5 text-[18px] font-extrabold sm:mt-3.5 sm:text-[22px] [@media(max-height:760px)]:mt-2 [@media(max-height:760px)]:text-[18px]"
              : "sr-only"
          }
        >
          {dogru ? (
            odakModu ? (
              <div className="flex flex-col items-start gap-2">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-yesil font-baslik text-[26px] font-extrabold text-metin-ters"
                  >
                    ✓
                  </span>
                  <p>
                    {cevapBilinmiyor
                      ? "Bu soruyu çözdün."
                      : defterTesvik || "Harika, doğru yaptın."}
                  </p>
                </div>
                {dogruYazilis ? (
                  <p className="font-okuma text-[20px] font-bold text-metin-ana sm:text-[22px]">
                    {`Doğru yazılışı: ${dogruYazilis}`}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col items-start gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <p>
                    {cevapBilinmiyor
                      ? "Bu soruyu çözdün."
                      : soru.kontrol === "kendin_isaretle"
                        ? "Harika!"
                        : "Harika! Doğru yaptın."}
                  </p>
                  <StarBurst />
                </div>
                {defterTesvik ? (
                  <p className="font-okuma text-[20px] font-bold text-metin-ana sm:text-[22px]">
                    {defterTesvik}
                  </p>
                ) : null}
                {dogruYazilis ? (
                  <p className="font-okuma text-[20px] font-bold text-metin-ana sm:text-[22px]">
                    {`Doğru yazılışı: ${dogruYazilis}`}
                  </p>
                ) : null}
              </div>
            )
          ) : kilitli ? (
            <p>{DEFTER_VELI_MESAJ}</p>
          ) : uyari ? (
            <p>{BOS_CEVAP_MESAJ}</p>
          ) : yanlis > 0 && soru.kontrol !== "kendin_isaretle" ? (
            <p>Bir daha bakalım.</p>
          ) : null}
        </div>

        {soru.kontrol === "kendin_isaretle" && !bitti ? (
          <>
            <AdimBalonu
              mesaj={defterHata ?? defterBalonMesaj}
              altMesaj={defterHata ? null : defterBalonAltMesaj}
              yukleniyor={defterYukleniyor}
              yukleniyorMetni={defterBeklemeMetni}
              onSesliOku={sesli ? seslendir : null}
            />
            {defterHata ? (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={kendimYaptim}
                  className={KUCUK_IKINCIL_BTN}
                >
                  {DEFTER_VELI_BUTON_METNI}
                </button>
              </div>
            ) : null}
          </>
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
              aria-controls={yardimPanelId}
              disabled={bitti && !yardimAcik}
              onClick={() => setYardimAcik((a) => !a)}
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

            {sesli ? (
              <button
                type="button"
                data-sesli-oku-btn="true"
                aria-label={okunan === soruOkumaMetni.trim() ? "Dinleniyor…" : "Sesli Oku"}
                title="Sesli Oku"
                aria-pressed={okunan === soruOkumaMetni.trim()}
                onClick={() => seslendir(soruOkumaMetni)}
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

            {metin ? (
              <button
                type="button"
                aria-expanded={metinAcik}
                onClick={() => setMetinAcik((a) => !a)}
                className={`${KUCUK_IKINCIL_BTN} min-h-[56px]`}
              >
                {metinAcik ? "Metni kapat" : "Metne bak"}
              </button>
            ) : null}

            {soru.kontrol === "kendin_isaretle" ? (
              <DefterKamera
                onDosyaSec={handleDefterDosyaSec}
                onHata={handleDefterKameraHata}
                yukleniyor={defterYukleniyor}
                disabled={bitti}
                etiket={DEFTER_BUTON_METNI}
                boyut="kompakt"
                varyant="ikincil"
              />
            ) : null}
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t-2 border-cizgi/70 pt-3 sm:mt-4 sm:gap-3 sm:pt-3.5 [@media(max-height:760px)]:mt-2.5 [@media(max-height:760px)]:pt-2.5">
            <button
              ref={yardimBtnRef}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={yardimAcik}
              aria-controls={yardimPanelId}
              disabled={bitti && !yardimAcik}
              onClick={() => setYardimAcik((a) => !a)}
              className="inline-flex min-h-[48px] max-w-full cursor-pointer items-center justify-center gap-2.5 rounded-[20px] border-2 border-cizgi bg-kart px-4 py-2 font-arayuz text-[16px] font-extrabold text-yesil-koyu shadow-[0_4px_0_var(--cizgi)] active:enabled:translate-y-0.5 active:enabled:shadow-[0_2px_0_var(--cizgi)] hover:bg-yesil-acik/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Image
                src="/maskot/kaplumbaga-mutlu.svg"
                alt=""
                width={28}
                height={22}
                unoptimized
                aria-hidden="true"
                className="h-6 w-7 shrink-0 object-contain"
              />
              <span>Yardım iste</span>
            </button>

            {metin ? (
              <button
                type="button"
                aria-expanded={metinAcik}
                onClick={() => setMetinAcik((a) => !a)}
                className={KUCUK_IKINCIL_BTN}
              >
                {metinAcik ? "Metni kapat" : "Metne bak"}
              </button>
            ) : null}

            {sesli ? (
              <button
                type="button"
                data-sesli-oku-btn="true"
                aria-pressed={okunan === soruOkumaMetni.trim()}
                onClick={() => seslendir(soruOkumaMetni)}
                className={KUCUK_IKINCIL_BTN}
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
                  {okunan === soruOkumaMetni.trim() ? "Dinleniyor…" : "Sesli Oku"}
                </span>
              </button>
            ) : null}

            {soru.kontrol === "kendin_isaretle" ? (
              <DefterKamera
                onDosyaSec={handleDefterDosyaSec}
                onHata={handleDefterKameraHata}
                yukleniyor={defterYukleniyor}
                disabled={bitti}
                etiket={DEFTER_BUTON_METNI}
                boyut="kompakt"
                varyant="ikincil"
              />
            ) : null}
          </div>
        )}
        {bitti ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-5 sm:gap-4 [@media(max-height:800px)]:mt-3">
            {soru.kontrol === "kendin_isaretle" && kilitli ? (
              <Button
                varyant="ikincil"
                ikon="/ikon/ok.svg"
                onClick={kendimYaptim}
                className="max-w-full min-h-[56px] text-[20px] sm:min-h-[72px] sm:text-[26px] [@media(max-height:800px)]:min-h-[56px] [@media(max-height:800px)]:text-[22px]"
              >
                {DEFTER_VELI_BUTON_METNI}
              </Button>
            ) : (
              <Button
                ikon="/ikon/ok.svg"
                onClick={sonrakiSoru}
                className="max-w-full min-h-[56px] text-[20px] sm:min-h-[72px] sm:text-[26px] [@media(max-height:800px)]:min-h-[56px] [@media(max-height:800px)]:text-[22px]"
              >
                {sonSoruMu ? "Bitir" : "Sonraki soru"}
              </Button>
            )}
          </div>
        ) : null}
        </div>
      </Card>

      {metin && metinAcik ? (
        <Card className="w-full min-w-0 shrink-0 !px-5 !py-6">
          <OkumaPaneli metin={metin} vurgulu={vurgulu} />
        </Card>
      ) : null}

      <YardimPaneli
        acik={yardimAcik}
        onKapat={() => setYardimAcik(false)}
        tetikleyiciRef={yardimBtnRef}
        id={yardimPanelId}
      >
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-arayuz text-[16px] font-extrabold text-metin-ikincil">
              {cokluMikroAdim
                ? `Küçük adım ${mikroAdimIndeks + 1} / ${soru.mikro_adimlar.length}`
                : "Küçük adım"}
            </span>
          </div>

          <StickyNote>
            <p className="break-words font-okuma text-[20px] leading-[1.45] sm:text-[22px]">
              {aktifMikroAdim.yonerge}
            </p>
          </StickyNote>

          {!bitti && sonrakiMikroAdimVar ? (
            <div className="mt-3">
              <button
                type="button"
                onClick={mikroAdimIlerle}
                className="min-h-[44px] max-w-full cursor-pointer rounded-[16px] border-2 border-cizgi bg-zemin px-4 py-2.5 text-left font-arayuz text-[16px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
              >
                Bu adımı yaptım, sıradaki küçük adım
              </button>
            </div>
          ) : null}
        </div>

        {ipucuSayisi > 0 ? (
          <div className="flex flex-col items-start gap-4 border-t-2 border-cizgi/70 pt-5">
            {seviye < ipucuSayisi ? (
              <Button
                varyant="ipucu"
                ikon="/ikon/ampul.svg"
                onClick={ipucuAc}
                disabled={bitti}
                className="!min-h-[56px] max-w-full !rounded-[24px] !pl-3 !pr-6 !text-[20px] sm:!text-[22px]"
              >
                İpucu al
              </Button>
            ) : null}

            {aktifIpucu ? (
              <div data-testid="ipucu-alani" className="w-full min-w-0">
                <IpucuBalonu
                  seviye={seviye}
                  toplam={ipucuSayisi}
                  className="!p-5 sm:!p-6"
                >
                  <p className="break-words font-okuma text-[20px] font-extrabold leading-snug sm:text-[22px]">
                    {aktifIpucu}
                  </p>
                  {sesli ? (
                    <div className="mt-4">
                      <button
                        type="button"
                        data-sesli-oku-btn="true"
                        aria-pressed={okunan === aktifIpucu.trim()}
                        onClick={() => seslendir(aktifIpucu)}
                        className={odakModu ? `${KUCUK_IKINCIL_BTN} min-h-[56px]` : KUCUK_IKINCIL_BTN}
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
                          {okunan === aktifIpucu.trim()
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

      </YardimPaneli>
    </div>
  );
}
