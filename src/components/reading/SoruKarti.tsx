"use client";

import { useState, type FormEvent } from "react";
import {
  AnswerBox,
  Button,
  Card,
  Chip,
  Mascot,
  SpeechBubble,
  StarBurst,
} from "@/components/ui";
import { cevapKontrol } from "@/lib/check";
import { olayEkleSimdi } from "@/lib/session/oturum";
import type { IpucuSeviyesi, OkumaMetni, Soru } from "@/lib/types";
import { OkumaPaneli } from "./OkumaPaneli";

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
  const [metinAcik, setMetinAcik] = useState(false);

  const kilitli = !dogru && yanlis >= EN_FAZLA_YANLIS;
  const bitti = dogru || kilitli;
  const ipuclari = soru.mikro_adimlar[0].sokratik_ipuclari;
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

  function kendimYaptim() {
    olayEkleSimdi({ tip: "kendin_isaretledi", soru_id: soru.id });
    onSonraki();
  }

  return (
    <div className="grid w-full items-start gap-8 lg:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-8">
        <Card data-testid="soru-karti">
          <Chip renk="lila">{`Türkçe · Soru ${soru.no}`}</Chip>
          <h1 className="mt-5 font-baslik text-[40px] font-extrabold leading-tight">
            {soru.govde}
          </h1>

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
                    "flex min-h-[84px] cursor-pointer items-center gap-5 rounded-[24px] border-[3px] bg-zemin px-4 text-left text-[30px] font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 disabled:cursor-not-allowed",
                    secilen === secenek.harf ? "border-lila" : "border-cizgi",
                  ].join(" ")}
                >
                  <span className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-lila font-baslik text-[24px] text-metin-ters">
                    {secenek.harf}
                  </span>
                  <span>{secenek.metin}</span>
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

          <div role="status" className="mt-6 text-[26px] font-extrabold">
            {dogru ? (
              <p>
                Harika! Doğru yaptın.
                <StarBurst />
              </p>
            ) : kilitli ? (
              <p>Bu soruya velinle birlikte bakın.</p>
            ) : uyari ? (
              <p>Cevabı kutuya yazar mısın?</p>
            ) : yanlis > 0 ? (
              <p>Bir daha bakalım.</p>
            ) : null}
          </div>
        </Card>

        <div className="flex flex-wrap items-center gap-5">
          {!bitti ? (
            <Button varyant="ipucu" ikon="/ikon/ampul.svg" onClick={ipucuAc} disabled={seviye >= 3}>
              İpucu al
            </Button>
          ) : null}
          {metin ? (
            <Button varyant="ikincil" aria-expanded={metinAcik} onClick={() => setMetinAcik((a) => !a)}>
              {metinAcik ? "Metni kapat" : "Metne bak"}
            </Button>
          ) : null}
          {bitti ? (
            <Button ikon="/ikon/ok.svg" onClick={onSonraki}>
              {sonSoruMu ? "Bitir" : "Sonraki soru"}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col items-center gap-6">
        {seviye > 0 ? (
          <div data-testid="ipucu-alani" className="w-full">
            <SpeechBubble seviye={seviye}>
              <p className="text-[24px] font-extrabold leading-snug">{ipuclari[seviye - 1]}</p>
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
