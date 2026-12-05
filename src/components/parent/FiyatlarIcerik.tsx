"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Button, Card, Chip, Mascot, OdakToggle, TopBar } from "@/components/ui";
import {
  PLAN_BILGILERI,
  planAboneOl,
  planOku,
  type PlanTuru,
} from "@/lib/plan";
import { DekorLekeler } from "./DekorLekeler";

function ozellikMetni(ozellik: string): string {
  return ozellik.replace(
    "Matematik ve Türkçe",
    "Matematik, Türkçe, Fen ve Sosyal",
  );
}

export interface FiyatlarIcerikProps {
  varsayilanPlan?: PlanTuru;
}

export function FiyatlarIcerik({
  varsayilanPlan = "ucretsiz",
}: FiyatlarIcerikProps) {
  const mevcutPlan = useSyncExternalStore(
    planAboneOl,
    () => planOku().tur,
    () => varsayilanPlan,
  );
  const [onayBekleyenPlan, setOnayBekleyenPlan] = useState<PlanTuru | null>(
    null,
  );
  const [simulasyonDurumu, setSimulasyonDurumu] = useState<{
    mesaj: string;
    hedef: string;
  } | null>(null);

  function handlePlanSec(tur: PlanTuru) {
    setSimulasyonDurumu(null);
    if (tur === "ucretsiz") {
      setOnayBekleyenPlan(null);
      window.location.assign("/veli?plan_sec=ucretsiz");
      return;
    }
    setOnayBekleyenPlan(tur);
  }

  function handleSimulasyonuOnayla() {
    if (!onayBekleyenPlan) return;
    const hedef = `/veli?plan_sec=${onayBekleyenPlan}`;
    setOnayBekleyenPlan(null);
    setSimulasyonDurumu({
      mesaj: "Demo: ödeme simüle edildi",
      hedef,
    });
    window.location.assign(hedef);
  }

  const bekleyenBilgi = onayBekleyenPlan
    ? PLAN_BILGILERI.find((p) => p.tur === onayBekleyenPlan) ?? null
    : null;

  return (
    <div className="relative flex min-h-screen flex-col">
      <DekorLekeler />

      <TopBar>
        <nav
          aria-label="Site gezintisi"
          className="flex flex-wrap items-center gap-3"
        >
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[18px] px-3 py-2 font-arayuz text-[16px] font-bold text-metin-ikincil hover:text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Ana sayfa
          </Link>
          <Link
            href="/veli"
            prefetch={false}
            className="inline-flex min-h-[44px] items-center rounded-[18px] bg-yesil-acik px-4 py-2 font-arayuz text-[16px] font-extrabold text-yesil-koyu focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Veli paneli
          </Link>
          <OdakToggle />
        </nav>
      </TopBar>

      <main className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-10 px-6 pb-16 pt-6">
        <section className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-3">
            <Chip renk="sari">Demo sürüm — gerçek ödeme alınmaz</Chip>
            <h1 className="font-baslik text-[42px] font-extrabold leading-tight text-metin-ana sm:text-[54px]">
              Ailen için sade ve şeffaf planlar
            </h1>
            <p className="text-[19px] leading-relaxed text-metin-ikincil">
              Günde 3 ödevle ücretsiz başla; her akşam sakin ödev rutini için
              istediğin zaman Aile planına geç.
            </p>
          </div>
          <Mascot hal="mutlu" boyut={148} className="shrink-0" />
        </section>

        {simulasyonDurumu ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-4 rounded-[26px] border-2 border-yesil bg-yesil-acik px-6 py-4"
          >
            <p className="font-baslik text-[22px] font-extrabold text-yesil-koyu">
              {simulasyonDurumu.mesaj}
            </p>
            <Link
              href={simulasyonDurumu.hedef}
              prefetch={false}
              className="inline-flex min-h-[44px] items-center font-arayuz text-[16px] font-extrabold text-yesil-koyu underline"
            >
              Veli paneline git
            </Link>
          </div>
        ) : null}

        {bekleyenBilgi ? (
          <Card
            role="region"
            aria-label="Demo ödeme simülasyonu"
            className="border-yesil bg-yesil-acik/45 px-7 py-7"
          >
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="space-y-2">
                <Chip renk="yesil">Ödeme simülasyonu</Chip>
                <h2 className="font-baslik text-[28px] font-extrabold text-metin-ana">
                  {bekleyenBilgi.ad} ({bekleyenBilgi.fiyatEtiketi})
                </h2>
                <p className="text-[16px] text-metin-ikincil">
                  Demo sürümde kart bilgisi istenmez ve gerçek ücret alınmaz.
                  Onayladığında seçtiğin plan bu cihazda hemen aktif olur.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 md:shrink-0">
                <Button
                  varyant="ana"
                  ikon="/ikon/onay.svg"
                  onClick={handleSimulasyonuOnayla}
                >
                  Demo: ödemeyi simüle et
                </Button>
                <button
                  type="button"
                  onClick={() => setOnayBekleyenPlan(null)}
                  className="inline-flex min-h-[56px] cursor-pointer items-center justify-center rounded-[24px] border-2 border-cizgi bg-kart px-5 font-arayuz text-[16px] font-bold text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
                >
                  Vazgeç
                </button>
              </div>
            </div>
          </Card>
        ) : null}

        <section
          aria-label="Abonelik planları"
          className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3"
        >
          {PLAN_BILGILERI.map((plan) => {
            const aktif = mevcutPlan === plan.tur;
            const vurgulu = plan.tur === "aile_aylik";
            return (
              <Card
                key={plan.tur}
                className={[
                  "flex flex-col justify-between gap-6",
                  vurgulu ? "border-yesil" : "",
                ].join(" ")}
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-baslik text-[30px] font-extrabold text-metin-ana">
                      {plan.ad}
                    </h2>
                    {plan.rozet ? (
                      <Chip renk={vurgulu ? "yesil" : "sari"}>{plan.rozet}</Chip>
                    ) : null}
                  </div>

                  <p className="font-baslik text-[38px] font-extrabold leading-none text-yesil-koyu">
                    {plan.fiyatEtiketi}
                  </p>
                  <p className="text-[16px] text-metin-ikincil">
                    {plan.aciklama}
                  </p>

                  <ul className="space-y-2.5 pt-2">
                    {plan.ozellikler.map((ozellik) => (
                      <li
                        key={ozellik}
                        className="flex items-start gap-2.5 text-[16px] font-semibold text-metin-ana"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-1 inline-block h-3 w-3 shrink-0 rounded-full bg-yesil"
                        />
                        <span>{ozellikMetni(ozellik)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2">
                  <Button
                    varyant={vurgulu ? "ana" : "ikincil"}
                    onClick={() => handlePlanSec(plan.tur)}
                    className="w-full"
                    aria-label={`${plan.ad} planını seç`}
                  >
                    {aktif ? "Seçili plan" : "Planı seç"}
                  </Button>
                </div>
              </Card>
            );
          })}
        </section>

        <p className="text-center text-[15px] font-semibold text-metin-ikincil">
          Demo sürüm — gerçek ödeme alınmaz. Fotoğraf sunucuda saklanmaz; çalışma
          verisi yalnız bu cihazda tutulur.
        </p>
      </main>
    </div>
  );
}
