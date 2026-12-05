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
import {
  SoruGorseli,
  soruOkumaMetniOlustur,
} from "@/components/child/SoruGorseli";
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

export interface SoruKartiProps {
  soru: Soru;
  ders?: Ders;
  metin?: OkumaMetni;
  demoModu?: boolean;
  sonSoruMu: boolean;
  onSonraki: () => void;
}

export function SoruKarti({
  soru,
  ders = "turkce",
  metin,
  demoModu,
  sonSoruMu,
  onSonraki,
}: SoruKartiProps) {
  const [deger, setDeger] = useState("");
  const [secilen, setSecilen] = useState<string | null>(null);
  const [yanlis, setYanlis] = useState(0);
  const [dogru, setDogru] = useState(false);
  const [dogruYazilis, setDogruYazilis] = useState<string | null>(null);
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
    if (sesli && soruOkumaMetni && sonOtomatikOkunanIdRef.current !== soru.id) {
      sonOtomatikOkunanIdRef.current = soru.id;
      void tercihliSesliOku(soruOkumaMetni);
    }
  }, [odakModu, sesli, soru.id, soruOkumaMetni]);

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
      setDogruYazilis(yazilis ?? null);
      setDogru(true);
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

  function kendinKararUygula(karar: DefterKontrolKarari) {
    if (karar.tip === "tamam") {
      olayEkleSimdi({ tip: "kendin_isaretledi", soru_id: soru.id });
      olayEkleSimdi({ tip: "cevap_verildi", soru_id: soru.id, dogru: true });
      setDogru(true);
      setDefterTesvik(karar.tesvik || null);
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
      kendinKararUygula({ tip: "tamam", tesvik: "" });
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
    kendinKararUygula(karar);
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
    kendinKararUygula(karar);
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
    olayEkleSimdi({ tip: "kendin_isaretledi", soru_id: soru.id });
    onSonraki();
  }

  function sonrakiSoru() {
    sesiDurdur();
    onSonraki();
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

  return (
    <div
      onPointerDownCapture={odakEtkilesimdeSesiDurdur}
      onKeyDownCapture={odakEtkilesimdeSesiDurdur}
      className="mx-auto flex w-full max-w-[820px] min-w-0 flex-col gap-6"
    >
      <Card data-testid="soru-karti" className="w-full min-w-0 !px-5 !py-6 sm:!px-12 sm:!py-10">
        {odakModu ? (
          !bitti ? (
            <p
              data-testid="simdi-satiri"
              className="font-arayuz text-[20px] font-extrabold text-yesil-koyu"
            >
              {simdiMetni}
            </p>
          ) : null
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Chip renk="lila">{`${dersEtiketi(ders)} · Soru ${soru.no}`}</Chip>
          </div>
        )}

        <h1
          className={
            odakModu
              ? "mt-5 max-w-[30ch] break-words font-baslik text-[32px] font-extrabold leading-[1.7] sm:text-[46px]"
              : "mt-5 break-words font-baslik text-[26px] font-extrabold leading-tight sm:text-[38px]"
          }
        >
          {soru.govde}
        </h1>

        <SoruGorseli soru={soru} demoModu={demoModu} className="mt-5" />

        {soru.kontrol === "kendin_isaretle" ? (
          <div className="mt-7 flex flex-col items-start gap-4">
            {!odakModu ? (
              <p className="text-[22px] font-bold sm:text-[24px]">{DEFTER_YONERGE_METNI}</p>
            ) : null}
            <form
              onSubmit={handleKendinCevapGonder}
              onFocus={() => setCevapOdaklandi(true)}
              className="flex w-full flex-wrap items-center gap-4 sm:gap-5"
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
                className="w-full max-w-[420px]"
              />
              <Button
                type="submit"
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
            className="mt-7 flex flex-col gap-4 sm:gap-5"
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
                  "flex min-h-[68px] w-full min-w-0 cursor-pointer items-center gap-4 rounded-[24px] border-[3px] bg-zemin px-4 py-3 text-left text-[20px] font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed sm:min-h-[84px] sm:gap-5 sm:text-[28px]",
                  secilen === secenek.harf ? "border-lila" : "border-cizgi",
                ].join(" ")}
              >
                <span className="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-lila font-baslik text-[22px] text-metin-ters sm:h-[52px] sm:w-[52px] sm:text-[24px]">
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
            className="mt-7 flex flex-wrap items-center gap-4 sm:gap-5"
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
              className="w-full max-w-[420px]"
            />
            <Button type="submit" ikon="/ikon/onay.svg" disabled={bitti} className="max-w-full">
              Kontrol et
            </Button>
          </form>
        )}

        <div role="status" className="mt-6 text-[22px] font-extrabold sm:text-[26px]">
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
                  <p>{defterTesvik || "Harika, doğru yaptın."}</p>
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
                    {soru.kontrol === "kendin_isaretle"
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
          <div className="mt-6 flex flex-nowrap items-center gap-3 border-t-2 border-cizgi/70 pt-5">
            <button
              type="button"
              aria-label="Yardım iste"
              title="Yardım iste"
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
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t-2 border-cizgi/70 pt-5">
            <button
              type="button"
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
      </Card>

      {bitti ? (
        <div className="flex flex-wrap items-center gap-4">
          {soru.kontrol === "kendin_isaretle" && kilitli ? (
            <Button
              varyant="ikincil"
              ikon="/ikon/ok.svg"
              onClick={kendimYaptim}
              className="max-w-full"
            >
              {DEFTER_VELI_BUTON_METNI}
            </Button>
          ) : (
            <Button ikon="/ikon/ok.svg" onClick={sonrakiSoru} className="max-w-full">
              {sonSoruMu ? "Bitir" : "Sonraki soru"}
            </Button>
          )}
        </div>
      ) : null}

      {yardimAcik ? (
        <section id={yardimPanelId} aria-label="Yardım bölümü" data-testid="yardim-bolumu">
          <Card className="w-full min-w-0 !px-5 !py-6 sm:!px-10 sm:!py-8">
            <div className="flex flex-col gap-5">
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
                        className="!p-5 sm:!p-8"
                      >
                        <p className="break-words font-okuma text-[20px] font-extrabold leading-snug sm:text-[24px]">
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

              <div className="flex justify-end border-t-2 border-cizgi/70 pt-4">
                <button
                  type="button"
                  onClick={() => setYardimAcik(false)}
                  className={odakModu ? `${KUCUK_IKINCIL_BTN} min-h-[56px]` : KUCUK_IKINCIL_BTN}
                >
                  Kapat
                </button>
              </div>
            </div>
          </Card>
        </section>
      ) : null}

      {metin && metinAcik ? (
        <Card className="w-full min-w-0 !px-5 !py-6">
          <OkumaPaneli metin={metin} vurgulu={vurgulu} />
        </Card>
      ) : null}
    </div>
  );
}
