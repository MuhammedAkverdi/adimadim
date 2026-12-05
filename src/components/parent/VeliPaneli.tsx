"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button, Card, Chip, OdakToggle, TopBar } from "@/components/ui";
import { cocukRotasi, dersEtiketi } from "@/lib/ders";
import {
  planAboneOl,
  planEtiketi,
  planOku,
  planOzetiAnlik,
  VARSAYILAN_PLAN_OZETI,
} from "@/lib/plan";
import { parseYanitiSemasi } from "@/lib/schema";
import { SES_ORNEK_METIN, type SesTercihi } from "@/lib/ses/ayar";
import { durdur } from "@/lib/ses/istemci";
import {
  sesliOkuVeyaDurdur,
  useOkunanMetin,
  useSesHazir,
  useSesTercihi,
} from "@/lib/ses/useSes";
import type { Odev, ParseHataKodu } from "@/lib/types";
import { BeklemeKarti } from "./BeklemeKarti";
import { DekorLekeler } from "./DekorLekeler";
import {
  blobDataUrlYap,
  fotoKucult,
  ODEV_FOTO_STORAGE_KEY,
  odevFotoSil,
  odevFotoYaz,
} from "./fotoKucult";
import {
  gunlukSinirAboneOl,
  gunlukSinirMesaji,
  gunlukSinirOzetiAnlik,
  gunlukYuklemeArtir,
  gunlukYuklemeHakkiVarMi,
  VARSAYILAN_GUNLUK_OZET,
} from "./gunlukSinir";
import { PaywallKarti } from "./PaywallKarti";

export const AKTIF_ODEV_STORAGE_KEY = "adimadim.odev.aktif";
export { ODEV_FOTO_STORAGE_KEY };

const IZINLI_DOSYA_TURLERI: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function planGuncellendiAboneOl(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", onStoreChange);
  return () => window.removeEventListener("popstate", onStoreChange);
}

function planGuncellendiAnlik(): boolean {
  if (typeof window === "undefined") return false;
  return (
    new URLSearchParams(window.location.search).get("plan") === "guncellendi"
  );
}

export type DersSecimi = "otomatik";

export type VeliPaneliProps = Record<string, never>;

const SES_SECENEKLERI: readonly { deger: SesTercihi; etiket: string }[] = [
  { deger: "kadin", etiket: "Kadın sesi" },
  { deger: "erkek", etiket: "Erkek sesi" },
];

function aktifOdeviYaz(odev: Odev): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(AKTIF_ODEV_STORAGE_KEY, JSON.stringify(odev));
    }
  } catch {
    // localStorage kapalıysa çökme yok
  }
}

const FOTOGRAF_DEGIL_UYARISI =
  "Bu dosya bir fotoğraf değil. JPG, PNG veya WEBP seçer misin?";

export function VeliPaneli() {
  const router = useRouter();
  const dosyaInputId = useId();
  const dosyaInputRef = useRef<HTMLInputElement | null>(null);

  const [secilenDosya, setSecilenDosya] = useState<File | null>(null);
  const [onizlemeUrl, setOnizlemeUrl] = useState<string | null>(null);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [dosyaUyarisi, setDosyaUyarisi] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hataMesaji, setHataMesaji] = useState<string | null>(null);
  const [hataKodu, setHataKodu] = useState<ParseHataKodu | null>(null);
  const istekRef = useRef<AbortController | null>(null);
  const [hazirOdev, setHazirOdev] = useState<Odev | null>(null);
  const [paywallAcik, setPaywallAcik] = useState(false);
  const [paywallKapatildi, setPaywallKapatildi] = useState(false);
  const [planBandiKapatildi, setPlanBandiKapatildi] = useState(false);
  const [sesTercihi, sesTercihiDegistir] = useSesTercihi();
  const sesHazir = useSesHazir();
  const okunan = useOkunanMetin();
  const ornekDinleniyor = okunan === SES_ORNEK_METIN;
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
  const planGuncellendiUrl = useSyncExternalStore(
    planGuncellendiAboneOl,
    planGuncellendiAnlik,
    () => false,
  );
  const planBandiGoster = planGuncellendiUrl && !planBandiKapatildi;
  const paywallGoster =
    (paywallAcik || (gunlukOzet.doldu && gunlukOzet.tur === "ucretsiz")) &&
    !paywallKapatildi;

  // Giriş alanı ve sürükle-bırak aynı doğrulamadan geçer.
  function dosyaAl(dosya: File | null) {
    if (!dosya) return;
    if (!IZINLI_DOSYA_TURLERI.has(dosya.type.toLowerCase())) {
      setDosyaUyarisi(FOTOGRAF_DEGIL_UYARISI);
      return;
    }
    setSecilenDosya(dosya);
    // Önizleme yalnız tarayıcıda; createObjectURL yoksa ad yine görünür.
    setOnizlemeUrl(
      typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(dosya)
        : null,
    );
    setDosyaUyarisi(null);
    setHataMesaji(null);
    setHataKodu(null);
    setHazirOdev(null);
    setPaywallAcik(false);
  }

  // Önizleme adresi değişince ve sayfadan ayrılınca bırakılır.
  useEffect(() => {
    if (!onizlemeUrl) return;
    return () => URL.revokeObjectURL(onizlemeUrl);
  }, [onizlemeUrl]);

  function handleDosyaDegisimi(e: ChangeEvent<HTMLInputElement>) {
    const dosya = e.target.files?.[0] ?? null;
    // Aynı dosya yeniden seçilince de change olayı gelsin.
    e.target.value = "";
    dosyaAl(dosya);
  }

  function handleDragOver(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setSurukleniyor(true);
  }

  function handleDragLeave(e: DragEvent<HTMLLabelElement>) {
    // Alanın içindeki öğeler arasında gezinmek ayrılma sayılmaz.
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setSurukleniyor(false);
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setSurukleniyor(false);
    dosyaAl(e.dataTransfer.files?.[0] ?? null);
  }

  // Sayfadan ayrılınca bekleyen istek ve aktif sesli okuma durdurulur.
  useEffect(
    () => () => {
      istekRef.current?.abort();
      durdur();
    },
    [],
  );

  function handleVazgec() {
    istekRef.current?.abort();
    istekRef.current = null;
    setYukleniyor(false);
  }

  function handleFotografiKaldir() {
    if (yukleniyor) return;
    setSecilenDosya(null);
    setOnizlemeUrl(null);
    setDosyaUyarisi(null);
    setHataMesaji(null);
    setHataKodu(null);
    setHazirOdev(null);
    setPaywallAcik(false);
    if (dosyaInputRef.current) {
      dosyaInputRef.current.value = "";
    }
  }

  async function handleOdeviHazirla() {
    if (!secilenDosya) {
      setHataMesaji("Lütfen önce bir ödev fotoğrafı seç.");
      return;
    }

    if (!gunlukYuklemeHakkiVarMi()) {
      if (planOku().tur === "ucretsiz") {
        setPaywallKapatildi(false);
        setPaywallAcik(true);
      }
      return;
    }

    istekRef.current?.abort();
    const istek = new AbortController();
    istekRef.current = istek;

    odevFotoSil();
    setYukleniyor(true);
    setHataMesaji(null);
    setHataKodu(null);
    setHazirOdev(null);
    setPaywallAcik(false);

    try {
      const kucultulmus = await fotoKucult(secilenDosya);
      if (istek.signal.aborted) return;
      const formData = new FormData();
      formData.append("foto", kucultulmus);
      formData.append("ders", "otomatik");

      const yanit = await fetch("/api/parse", {
        method: "POST",
        body: formData,
        signal: istek.signal,
      });

      let hamVeri: unknown = null;
      try {
        hamVeri = await yanit.json();
      } catch {
        if (istek.signal.aborted) return;
        setHataMesaji(
          "Sunucudan geçerli bir yanıt alınamadı. Lütfen tekrar dene.",
        );
        return;
      }
      // Vazgeçilmiş isteğin yanıtı geç gelse de ödev yazılmaz.
      if (istek.signal.aborted) return;

      const dogrulama = parseYanitiSemasi.safeParse(hamVeri);
      if (!dogrulama.success) {
        setHataMesaji(
          "Ödev yanıtı beklenmedik bir biçimde geldi. Lütfen tekrar dene.",
        );
        return;
      }

      if (dogrulama.data.durum === "hata") {
        setHataMesaji(dogrulama.data.mesaj);
        setHataKodu(dogrulama.data.kod);
        return;
      }

      if (!gunlukYuklemeHakkiVarMi()) {
        if (planOku().tur === "ucretsiz") {
          setPaywallKapatildi(false);
          setPaywallAcik(true);
        }
        return;
      }

      const fotoDataUrl = await blobDataUrlYap(kucultulmus);
      if (istek.signal.aborted) return;

      aktifOdeviYaz(dogrulama.data.odev);
      gunlukYuklemeArtir();
      if (fotoDataUrl !== null) {
        odevFotoYaz(fotoDataUrl);
      }
      setHazirOdev(dogrulama.data.odev);
    } catch {
      if (istek.signal.aborted) return;
      setHataMesaji(
        "Ödev gönderilirken bağlantı hatası oluştu. İnternetini kontrol edip tekrar dene.",
      );
      setHataKodu("ag");
    } finally {
      // Yerine yeni istek açıldıysa onun bekleme ekranına dokunma.
      if (istekRef.current === istek) setYukleniyor(false);
    }
  }

  function handleOrnekleDevam() {
    router.push(`${cocukRotasi("matematik")}?demo=1`);
  }

  function handleCocugaVer() {
    if (!hazirOdev) return;
    router.push(cocukRotasi(hazirOdev.ders));
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <DekorLekeler />

      <TopBar>
        <Chip renk="yesil">Veli paneli</Chip>
        <nav aria-label="Veli gezintisi" className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[18px] px-3 py-2 font-arayuz text-[16px] font-bold text-metin-ikincil hover:text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Ana sayfa
          </Link>
          <Link
            href="/fiyatlar"
            className="inline-flex min-h-[44px] items-center rounded-[18px] bg-sari-acik px-4 py-2 font-arayuz text-[16px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            {planEtiketi(planOzeti.tur)}
          </Link>
        </nav>
      </TopBar>

      <main className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-8 px-6 pb-14 pt-4">
        <div className="space-y-2">
          <h1 className="font-baslik text-[38px] font-extrabold leading-tight text-metin-ana sm:text-[48px]">
            İyi akşamlar! Bu akşam ne çalışıyoruz?
          </h1>
          <p className="text-[18px] text-metin-ikincil">
            Ödev sayfasının fotoğrafını yükle, tek kartlara bölelim; çocuğun
            kâğıt-kalemle sakin bir şekilde çözsün.
          </p>
        </div>

        {planBandiGoster ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border-2 border-yesil bg-yesil-acik px-6 py-4"
          >
            <p className="font-baslik text-[20px] font-extrabold text-yesil-koyu">
              Aile planı etkin (demo)
            </p>
            <button
              type="button"
              onClick={() => setPlanBandiKapatildi(true)}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[18px] px-4 font-arayuz text-[15px] font-bold text-yesil-koyu hover:bg-kart/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
            >
              Tamam
            </button>
          </div>
        ) : null}

        {paywallGoster ? (
          <PaywallKarti
            onKapat={() => {
              setPaywallAcik(false);
              setPaywallKapatildi(true);
            }}
          />
        ) : null}

        {yukleniyor ? <BeklemeKarti onVazgec={handleVazgec} /> : null}

        <div
          className={
            yukleniyor ? "hidden" : "grid grid-cols-1 gap-8 lg:grid-cols-12"
          }
        >
          {/* Sol kolon: fotoğraf yükleme + çalışma modu */}
          <Card className="flex flex-col gap-7 lg:col-span-7">
            <section aria-labelledby="foto-baslik" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="foto-baslik"
                  className="font-baslik text-[28px] font-extrabold text-metin-ana"
                >
                  1. Ödevin fotoğrafı
                </h2>
                <Chip renk="mavi">2–4. sınıf</Chip>
              </div>

              {/* Yükleme alanı */}
              <div className="space-y-3">
                <label
                  htmlFor={dosyaInputId}
                  onDragEnter={handleDragOver}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  data-surukleniyor={surukleniyor}
                  className={[
                    "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[30px] border-[3px] px-6 py-8 text-center focus-within:ring-4 focus-within:ring-mavi/60",
                    surukleniyor
                      ? "border-solid border-yesil-koyu bg-mavi-acik"
                      : "border-dashed border-yesil bg-yesil-acik hover:bg-yesil-acik/80",
                  ].join(" ")}
                >
                  {onizlemeUrl ? (
                    <Image
                      src={onizlemeUrl}
                      alt="Seçilen fotoğrafın önizlemesi"
                      width={160}
                      height={160}
                      unoptimized
                      className="h-40 w-40 rounded-[22px] border-2 border-cizgi bg-kart object-contain"
                    />
                  ) : (
                    <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-kart shadow-sm">
                      <Image
                        src="/ikon/kamera.svg"
                        alt=""
                        width={32}
                        height={32}
                        unoptimized
                        aria-hidden="true"
                      />
                    </span>
                  )}
                  <span className="break-all font-baslik text-[22px] font-bold text-metin-ana">
                    {secilenDosya
                      ? `Seçilen fotoğraf: ${secilenDosya.name}`
                      : "Ödev sayfasının fotoğrafını çek, seç ya da buraya bırak"}
                  </span>
                  {secilenDosya ? (
                    <span className="font-arayuz text-[16px] font-extrabold text-yesil-koyu">
                      Değiştir: dokun ya da yeni fotoğrafı buraya bırak
                    </span>
                  ) : null}
                  <span className="text-[15px] text-metin-ikincil">
                    Matematik, Türkçe, Fen ve Sosyal · Uzun kenar otomatik
                    küçültülür (≤ 1600 px)
                  </span>
                  <input
                    ref={dosyaInputRef}
                    id={dosyaInputId}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={handleDosyaDegisimi}
                    className="sr-only"
                  />
                </label>

                {secilenDosya ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleFotografiKaldir}
                      disabled={yukleniyor}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[18px] border-2 border-cizgi bg-kart px-4 py-2 font-arayuz text-[15px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Fotoğrafı kaldır
                    </button>
                  </div>
                ) : null}
              </div>

              {dosyaUyarisi ? (
                <p
                  role="alert"
                  className="rounded-[22px] border-2 border-mercan bg-mercan-acik px-5 py-3 text-[16px] font-bold text-metin-ana"
                >
                  {dosyaUyarisi}
                </p>
              ) : null}

              <p className="text-[14px] font-semibold text-metin-ikincil">
                Fotoğraf yalnız bu cihazda tutulur; sunucuda saklanmaz.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Button
                  varyant="ana"
                  ikon="/ikon/ok.svg"
                  onClick={handleOdeviHazirla}
                  disabled={yukleniyor || !secilenDosya || gunlukOzet.doldu}
                >
                  Ödevi hazırla
                </Button>
                <p className="text-[14px] font-semibold text-metin-ikincil">
                  Bugün kalan: {gunlukOzet.kalan} ödev
                </p>
              </div>

              {gunlukOzet.doldu ? (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border-2 border-cizgi bg-zemin px-5 py-3 text-[15px] font-bold text-metin-ana"
                >
                  <p>{gunlukSinirMesaji(gunlukOzet.tur)}</p>
                  {gunlukOzet.tur === "ucretsiz" ? (
                    <Link
                      href="/fiyatlar"
                      className="inline-flex min-h-[44px] items-center font-arayuz text-[15px] font-extrabold text-yesil-koyu underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                    >
                      Planları incele
                    </Link>
                  ) : null}
                </div>
              ) : null}

              {hataMesaji ? (
                <div
                  role="alert"
                  className="rounded-[22px] border-2 border-mercan bg-mercan-acik px-5 py-4 text-[16px] font-bold text-metin-ana"
                >
                  <p>
                    {hataKodu === "kota"
                      ? "Şu an çok yoğunuz. Biraz sonra tekrar dene ya da örnek ödevle devam et."
                      : hataMesaji}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <Button
                      varyant="ikincil"
                      onClick={handleOdeviHazirla}
                      disabled={yukleniyor || gunlukOzet.doldu}
                    >
                      Tekrar dene
                    </Button>
                    {hataKodu === "ag" ? (
                      <Button varyant="ikincil" onClick={handleOrnekleDevam}>
                        İnternet sorunu mu var? Örnek ödevle devam et
                      </Button>
                    ) : null}
                    {hataKodu === "kota" ? (
                      <Button varyant="ikincil" onClick={handleOrnekleDevam}>
                        Örnek ödevle devam et
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {hazirOdev ? (
                <div
                  role="status"
                  className="flex flex-col gap-4 rounded-[26px] border-2 border-yesil bg-yesil-acik/70 px-6 py-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <p className="font-baslik text-[22px] font-extrabold text-yesil-koyu">
                        Ödev hazır: {hazirOdev.baslik}
                      </p>
                      <p className="text-[15px] font-semibold text-metin-ana">
                        {dersEtiketi(hazirOdev.ders)} ·{" "}
                        {hazirOdev.sorular.length} soru kartı
                      </p>
                    </div>
                    <Button
                      varyant="ana"
                      ikon="/ikon/onay.svg"
                      onClick={handleCocugaVer}
                    >
                      Çocuğa ver
                    </Button>
                  </div>
                </div>
              ) : null}
            </section>

            <hr className="border-t-2 border-cizgi" />

            <section aria-labelledby="mod-baslik" className="space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2
                      id="mod-baslik"
                      className="font-baslik text-[28px] font-extrabold text-metin-ana"
                    >
                      2. Çalışma modu
                    </h2>
                    <p className="text-[16px] text-metin-ikincil">
                      Daha sakin renkler ve hareketsiz ekran
                    </p>
                  </div>
                  <OdakToggle />
                </div>
                <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-metin-ikincil">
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
              </div>

              <div className="space-y-3 border-t-2 border-cizgi/70 pt-4">
                <div>
                  <h3 className="font-baslik text-[22px] font-extrabold text-metin-ana">
                    Adım&apos;ın sesi
                  </h3>
                  <p className="text-[15px] text-metin-ikincil">
                    Soruları ve ipuçlarını okuyacak sesi seçebilirsin.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="radiogroup"
                    aria-label="Adım'ın sesi"
                    className="inline-flex flex-wrap gap-2 rounded-[22px] border-2 border-cizgi bg-zemin p-1.5"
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
                            "inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[18px] px-4 font-arayuz text-[16px] font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60",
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
                      className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[20px] border-2 border-cizgi bg-kart px-4 py-2 font-arayuz text-[16px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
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
                      <span>{ornekDinleniyor ? "Dinleniyor…" : "Dinle"}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </section>
          </Card>

          {/* Sağ kolon: plan durumu + demo örnekleri + son oturum özeti */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-baslik text-[26px] font-extrabold text-metin-ana">
                  Plan durumu
                </h2>
                <Chip renk={planOzeti.tur === "ucretsiz" ? "sari" : "yesil"}>
                  {planEtiketi(planOzeti.tur)}
                </Chip>
              </div>

              <div className="space-y-2">
                <p className="font-baslik text-[22px] font-bold text-metin-ana">
                  Bugün {gunlukOzet.kullanilan}/{gunlukOzet.limit} ödev
                </p>
                <p className="text-[15px] text-metin-ikincil">
                  {gunlukOzet.tur === "ucretsiz"
                    ? `Kalan günlük hak: ${gunlukOzet.kalan} ödev. Günde 50 ödeve kadar kullanım için Aile planına geçebilirsin.`
                    : "Aile planıyla günde 50 ödeve kadar ödev hazırlayabilirsin."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/fiyatlar"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-[20px] border-2 border-cizgi bg-zemin px-5 font-arayuz text-[16px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                >
                  Planları incele
                </Link>
              </div>
            </Card>

            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-baslik text-[26px] font-extrabold text-metin-ana">
                  Örnek ödevle dene
                </h2>
                <Chip renk="lila">İnternetsiz demo</Chip>
              </div>
              <p className="text-[15px] text-metin-ikincil">
                Fotoğraf yüklemeden çocuk ekranını hemen görmek için hazır
                örneklerden birini aç.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Link
                  href="/cocuk/matematik?demo=1"
                  className="inline-flex min-h-[54px] items-center justify-center rounded-[22px] bg-mavi-acik px-5 font-baslik text-[20px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                >
                  Matematik örneği
                </Link>
                <Link
                  href="/cocuk/turkce?demo=1"
                  className="inline-flex min-h-[54px] items-center justify-center rounded-[22px] bg-lila-acik px-5 font-baslik text-[20px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lila/60"
                >
                  Türkçe örneği
                </Link>
                <Link
                  href="/cocuk/fen?demo=1"
                  className="inline-flex min-h-[54px] items-center justify-center rounded-[22px] bg-yesil-acik px-5 font-baslik text-[20px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-yesil/60"
                >
                  Fen örneği
                </Link>
                <Link
                  href="/cocuk/sosyal?demo=1"
                  className="inline-flex min-h-[54px] items-center justify-center rounded-[22px] bg-sari-acik px-5 font-baslik text-[20px] font-extrabold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sari/60"
                >
                  Sosyal örneği
                </Link>
              </div>
            </Card>

            <Card className="space-y-4">
              <h2 className="font-baslik text-[26px] font-extrabold text-metin-ana">
                Akşam özeti
              </h2>
              <p className="text-[15px] leading-relaxed text-metin-ikincil">
                Tamamlanan çalışma oturumlarının 3 satırlık özetini ve yarın
                için küçük çalışma önerilerini incele.
              </p>
              <Link
                href="/ozet"
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-[22px] border-[3px] border-cizgi bg-kart px-6 font-baslik text-[20px] font-extrabold text-yesil-koyu shadow-[0_5px_0_var(--cizgi)] transition-transform duration-100 active:translate-y-1 active:shadow-[0_2px_0_var(--cizgi)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
              >
                Son oturum özeti
              </Link>
              <p className="text-[13px] text-metin-ikincil">
                AdımAdım tıbbi teşhis koymaz; çocuğun çalışma alışkanlıklarını
                destekler.
              </p>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
