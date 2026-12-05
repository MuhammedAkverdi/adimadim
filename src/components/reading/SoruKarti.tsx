"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AnswerBox,
  Button,
  Card,
  Chip,
  Mascot,
  SpeechBubble,
  StarBurst,
  StickyNote,
} from "@/components/ui";
import { cevapKontrol } from "@/lib/check";
import { olayEkleSimdi } from "@/lib/session/oturum";
import type { IpucuSeviyesi, OkumaMetni, Soru } from "@/lib/types";
import { OkumaPaneli } from "./OkumaPaneli";
import { sesiDurdur, seslendir, useSesliOkumaVar } from "./sesliOku";

const EN_FAZLA_YANLIS = 3;

export interface SoruKartiProps {
  soru: Soru;
  metin?: OkumaMetni;
  sonSoruMu: boolean;
  onSonraki: () => void;
}

export function SoruKarti({ soru, metin, sonSoruMu, onSonraki }: SoruKartiProps) {
  const [deger, setDeger] = useState("");
  const [secilen, setSecilen] = useState<string | null>(null);
  const [yanlis, setYanlis] = useState(0);
  const [dogru, setDogru] = useState(false);
  const [uyari, setUyari] = useState(false);
  const [seviye, setSeviye] = useState<0 | IpucuSeviyesi>(0);
  const [mikroAdimIndeks, setMikroAdimIndeks] = useState(0);
  const [metinAcik, setMetinAcik] = useState(false);
  const sesli = useSesliOkumaVar();

  useEffect(() => {
    return () => {
      sesiDurdur();
    };
  }, []);

  const kilitli = !dogru && yanlis >= EN_FAZLA_YANLIS;
  const bitti = dogru || kilitli;
  const aktifMikroAdim = soru.mikro_adimlar[mikroAdimIndeks] ?? soru.mikro_adimlar[0];
  const cokluMikroAdim = soru.mikro_adimlar.length > 1;
  const sonrakiMikroAdimVar = mikroAdimIndeks < soru.mikro_adimlar.length - 1;
  const ipuclari = aktifMikroAdim.sokratik_ipuclari;
  const vurgulu = seviye === 3 ? soru.kanit_cumle_no : undefined;

  function kontrolEt(girdi: string) {
    if (bitti) return;
    const sonuc = cevapKontrol(soru, girdi);
    // Geçersiz giriş deneme sayılmaz ve oturuma yazılmaz.
    setUyari(sonuc === "gecersiz");
    if (sonuc === "gecersiz") return;
    olayEkleSimdi({ tip: "cevap_verildi", soru_id: soru.id, dogru: sonuc === "dogru" });
    if (sonuc === "dogru") setDogru(true);
    else setYanlis((n) => n + 1);
  }

  function gonder(olay: FormEvent) {
    olay.preventDefault();
    kontrolEt(deger);
  }

  function ipucuAc() {
    if (seviye >= 3) return;
    const yeni = (seviye + 1) as IpucuSeviyesi;
    olayEkleSimdi({ tip: "ipucu_acildi", soru_id: soru.id, seviye: yeni });
    setSeviye(yeni);
    // 3. ipucunda kanıt cümlesi görünsün diye metin açılır.
    if (yeni === 3) setMetinAcik(true);
  }

  function mikroAdimIlerle() {
    if (!sonrakiMikroAdimVar || bitti) return;
    sesiDurdur();
    setMikroAdimIndeks((i) => i + 1);
    setSeviye(0);
  }

  function kendimYaptim() {
    sesiDurdur();
    olayEkleSimdi({ tip: "kendin_isaretledi", soru_id: soru.id });
    onSonraki();
  }

  function sonrakiSoru() {
    sesiDurdur();
    onSonraki();
  }

  return (
    <div className="grid w-full min-w-0 items-start gap-8 lg:grid-cols-[3fr_2fr]">
      <div className="flex min-w-0 flex-col gap-8">
        <Card data-testid="soru-karti" className="w-full min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Chip renk="lila">{`Türkçe · Soru ${soru.no}`}</Chip>
            {cokluMikroAdim ? (
              <span className="font-arayuz text-[16px] font-bold text-metin-ikincil">
                {`Küçük adım ${mikroAdimIndeks + 1} / ${soru.mikro_adimlar.length}`}
              </span>
            ) : null}
          </div>
          <h1 className="mt-5 break-words font-baslik text-[28px] font-extrabold leading-tight sm:text-[40px]">
            {soru.govde}
          </h1>

          <div className="mt-5">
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
                  className="min-h-[44px] cursor-pointer rounded-[16px] border-2 border-cizgi bg-zemin px-4 py-2.5 text-left font-arayuz text-[16px] font-extrabold text-yesil-koyu hover:bg-yesil-acik/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                >
                  Bu adımı yaptım, sıradaki küçük adım
                </button>
              </div>
            ) : null}
          </div>

          {soru.kontrol === "kendin_isaretle" ? (
            <div className="mt-7 flex flex-col items-start gap-5">
              <p className="text-[24px] font-bold">Cevabını defterine yaz.</p>
              <Button ikon="/ikon/onay.svg" onClick={kendimYaptim}>
                Defterime yazdım
              </Button>
            </div>
          ) : soru.cevap_turu === "secenek" ? (
            <div className="mt-7 flex flex-col gap-5">
              {soru.secenekler?.map((secenek) => (
                <button
                  key={secenek.harf}
                  type="button"
                  disabled={bitti}
                  aria-pressed={secilen === secenek.harf}
                  onClick={() => {
                    setSecilen(secenek.harf);
                    kontrolEt(secenek.harf);
                  }}
                  className={[
                    "flex min-h-[84px] w-full min-w-0 cursor-pointer items-center gap-4 rounded-[24px] border-[3px] bg-zemin px-4 py-3 text-left text-[22px] font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed sm:gap-5 sm:text-[30px]",
                    secilen === secenek.harf ? "border-lila" : "border-cizgi",
                  ].join(" ")}
                >
                  <span className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-lila font-baslik text-[24px] text-metin-ters">
                    {secenek.harf}
                  </span>
                  <span className="min-w-0 break-words">{secenek.metin}</span>
                </button>
              ))}
            </div>
          ) : (
            <form onSubmit={gonder} className="mt-7 flex flex-wrap items-center gap-5">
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
              <Button type="submit" ikon="/ikon/onay.svg" disabled={bitti}>
                Kontrol et
              </Button>
            </form>
          )}

          <div role="status" className="mt-6 text-[24px] font-extrabold sm:text-[26px]">
            {dogru ? (
              <div className="flex flex-wrap items-center gap-3">
                <p>Harika! Doğru yaptın.</p>
                <StarBurst />
              </div>
            ) : kilitli ? (
              <p>Bu soruya velinle birlikte bakın.</p>
            ) : uyari ? (
              <p>Cevabı kutuya yazar mısın?</p>
            ) : yanlis > 0 ? (
              <p>Bir daha bakalım.</p>
            ) : null}
          </div>
        </Card>

        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          {sesli ? (
            <Button
              varyant="ikincil"
              ikon="/ikon/hoparlor.svg"
              onClick={() => seslendir(soru.govde)}
              className="max-w-full"
            >
              Sesli Oku
            </Button>
          ) : null}
          {!bitti ? (
            <Button
              varyant="ipucu"
              ikon="/ikon/ampul.svg"
              onClick={ipucuAc}
              disabled={seviye >= 3}
              className="max-w-full"
            >
              İpucu al
            </Button>
          ) : null}
          {metin ? (
            <Button
              varyant="ikincil"
              aria-expanded={metinAcik}
              onClick={() => setMetinAcik((a) => !a)}
              className="max-w-full"
            >
              {metinAcik ? "Metni kapat" : "Metne bak"}
            </Button>
          ) : null}
          {bitti ? (
            <Button ikon="/ikon/ok.svg" onClick={sonrakiSoru} className="max-w-full">
              {sonSoruMu ? "Bitir" : "Sonraki soru"}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex min-w-0 flex-col items-center gap-6">
        {seviye > 0 ? (
          <div data-testid="ipucu-alani" className="w-full min-w-0">
            <SpeechBubble seviye={seviye}>
              <p className="break-words font-okuma text-[22px] font-extrabold leading-snug sm:text-[24px]">
                {ipuclari[seviye - 1]}
              </p>
              {sesli ? (
                <div className="mt-4">
                  <Button
                    varyant="ikincil"
                    ikon="/ikon/hoparlor.svg"
                    onClick={() => seslendir(ipuclari[seviye - 1])}
                    className="max-w-full"
                  >
                    İpucunu sesli oku
                  </Button>
                </div>
              ) : null}
            </SpeechBubble>
          </div>
        ) : null}
        <Mascot hal={dogru ? "sevincli" : seviye > 0 ? "dusunen" : "mutlu"} />
        {metin && metinAcik ? (
          <Card className="w-full !px-5 !py-6">
            <OkumaPaneli metin={metin} vurgulu={vurgulu} />
          </Card>
        ) : null}
      </div>
    </div>
  );
}
