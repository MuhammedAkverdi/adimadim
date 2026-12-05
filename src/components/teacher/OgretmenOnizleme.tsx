"use client";

import Link from "next/link";
import { useState } from "react";
import { DekorLekeler } from "@/components/parent";
import { Button, Card, Chip, Mascot, OdakToggle, TopBar } from "@/components/ui";
import { ORNEK_SINIF, type OrnekSinifVerisi } from "./ornekSinif";

export interface OgretmenOnizlemeProps {
  veri?: OrnekSinifVerisi;
}

type HucreTipi = "kendi" | "ipucu" | "veli";

function hucreYogunlukSinifi(tip: HucreTipi, yuzde: number): string {
  if (tip === "kendi") {
    if (yuzde >= 75) return "bg-yesil/35 text-metin-ana";
    if (yuzde >= 50) return "bg-yesil-acik text-metin-ana";
    return "bg-yesil-acik/45 text-metin-ana";
  }
  if (tip === "ipucu") {
    if (yuzde >= 40) return "bg-sari/55 text-metin-ana";
    if (yuzde >= 20) return "bg-sari-acik text-metin-ana";
    return "bg-sari-acik/45 text-metin-ana";
  }
  if (yuzde >= 15) return "bg-mercan/35 text-metin-ana";
  if (yuzde >= 10) return "bg-mercan-acik text-metin-ana";
  return "bg-mercan-acik/45 text-metin-ana";
}

function sinifBaglantisiUret(paylasimYolu: string): string {
  if (
    typeof window !== "undefined" &&
    window.location &&
    window.location.origin &&
    window.location.origin !== "null"
  ) {
    return `${window.location.origin}${paylasimYolu}`;
  }
  return paylasimYolu;
}

export function OgretmenOnizleme({
  veri = ORNEK_SINIF,
}: OgretmenOnizlemeProps) {
  const [paylasimBaglantisi, setPaylasimBaglantisi] = useState<string | null>(
    null,
  );
  const [kopyalamaDurumu, setKopyalamaDurumu] = useState<string | null>(null);

  async function handleSinifBaglantisiOlustur() {
    const baglanti = sinifBaglantisiUret(veri.paylasimYolu);
    setPaylasimBaglantisi(baglanti);

    const pano =
      typeof navigator !== "undefined" ? navigator.clipboard : undefined;

    if (!pano || typeof pano.writeText !== "function") {
      setKopyalamaDurumu(
        "Tarayıcın otomatik kopyalamayı desteklemiyor; sınıf bağlantısını aşağıdan kopyalayabilirsin.",
      );
      return;
    }

    try {
      await pano.writeText(baglanti);
      setKopyalamaDurumu("Sınıf bağlantısı kopyalandı.");
    } catch {
      setKopyalamaDurumu(
        "Bağlantı otomatik kopyalanamadı; aşağıdan elle kopyalayabilirsin.",
      );
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <DekorLekeler />

      <TopBar>
        <nav
          aria-label="Öğretmen önizleme gezintisi"
          className="flex flex-wrap items-center gap-3"
        >
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[18px] px-3 py-2 font-arayuz text-[16px] font-bold text-metin-ikincil hover:text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Ana sayfa
          </Link>
          <Link
            href="/fiyatlar"
            className="inline-flex min-h-[44px] items-center rounded-[18px] px-3 py-2 font-arayuz text-[16px] font-bold text-metin-ikincil hover:text-metin-ana focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Fiyatlar
          </Link>
          <Link
            href="/veli"
            className="inline-flex min-h-[44px] items-center rounded-[18px] bg-yesil-acik px-4 py-2 font-arayuz text-[16px] font-extrabold text-yesil-koyu focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60"
          >
            Veli paneli
          </Link>
          <OdakToggle />
        </nav>
      </TopBar>

      <main className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-8 px-6 pb-16 pt-6">
        <section className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Chip renk="lila">Önizleme</Chip>
              <Chip renk="sari">Örnek veri — gerçek hesap veya sunucu yok</Chip>
            </div>
            <h1 className="font-baslik text-[40px] font-extrabold leading-tight text-metin-ana sm:text-[52px]">
              Sınıf: {veri.sinifAdi}
            </h1>
            <p className="text-[18px] leading-relaxed text-metin-ikincil">
              Öğretmen ödev sayfasını bir kez yükler, velilerle tek bir sınıf
              bağlantısı paylaşır. Aşağıdaki tablo yalnızca{" "}
              <strong className="font-extrabold text-metin-ana">
                örnek veri
              </strong>{" "}
              içerir ve sınıfın hangi sorularda daha çok ipucuna ihtiyaç
              duyduğunu anonim özet olarak gösterir.
            </p>
          </div>
          <Mascot hal="mutlu" boyut={140} className="shrink-0" />
        </section>

        <Card className="space-y-6 px-5 py-7 sm:px-10 sm:py-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-baslik text-[28px] font-extrabold text-metin-ana sm:text-[32px]">
                Anonim sınıf zorlanma haritası
              </h2>
              <p className="text-[16px] text-metin-ikincil">
                {veri.odevBasligi} · {veri.ogrenciSayisi} öğrenci (örnek veri)
              </p>
            </div>
            <Chip renk="mavi">Anonim özet</Chip>
          </div>

          <div className="overflow-x-auto rounded-[24px] border-2 border-cizgi bg-kart">
            <table className="w-full min-w-[560px] border-collapse text-left font-arayuz">
              <caption className="border-b-2 border-cizgi bg-zemin px-4 py-3 text-left text-[15px] font-bold text-metin-ikincil">
                Sınıf: {veri.sinifAdi} — Soru bazlı anonim zorlanma dağılımı
                (örnek veri, yüzdeler metin olarak gösterilir)
              </caption>
              <thead>
                <tr className="border-b-2 border-cizgi bg-zemin/60 text-[15px] font-extrabold text-metin-ana">
                  <th scope="col" className="px-4 py-3.5">
                    Soru
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    Kendi çözdü
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    İpucu aldı
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    Velisiyle bakacak
                  </th>
                </tr>
              </thead>
              <tbody>
                {veri.sorular.map((satir) => (
                  <tr
                    key={satir.soruNo}
                    className="border-b border-cizgi last:border-b-0"
                  >
                    <th
                      scope="row"
                      className="px-4 py-3.5 font-arayuz text-[16px] font-bold text-metin-ana"
                    >
                      <span className="font-baslik text-[18px] font-extrabold text-yesil-koyu">
                        {satir.soruNo}. soru
                      </span>
                      <span className="block text-[14px] font-semibold text-metin-ikincil">
                        {satir.konu}
                      </span>
                    </th>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={[
                          "inline-flex min-w-[76px] items-center justify-center rounded-[16px] px-3 py-2 text-[16px] font-extrabold",
                          hucreYogunlukSinifi("kendi", satir.kendiCozduYuzde),
                        ].join(" ")}
                      >
                        %{satir.kendiCozduYuzde}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={[
                          "inline-flex min-w-[76px] items-center justify-center rounded-[16px] px-3 py-2 text-[16px] font-extrabold",
                          hucreYogunlukSinifi("ipucu", satir.ipucuAldiYuzde),
                        ].join(" ")}
                      >
                        %{satir.ipucuAldiYuzde}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={[
                          "inline-flex min-w-[76px] items-center justify-center rounded-[16px] px-3 py-2 text-[16px] font-extrabold",
                          hucreYogunlukSinifi(
                            "veli",
                            satir.velisiyleBakacakYuzde,
                          ),
                        ].join(" ")}
                      >
                        %{satir.velisiyleBakacakYuzde}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            role="note"
            className="rounded-[24px] border-2 border-sari bg-sari-acik px-5 py-4"
          >
            <p className="font-baslik text-[20px] font-extrabold text-metin-ana">
              {veri.oneriMetni}
            </p>
          </div>
        </Card>

        <Card className="flex flex-col gap-5 px-6 py-7 sm:px-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <h2 className="font-baslik text-[26px] font-extrabold text-metin-ana">
                Sınıfla ödev bağlantısı paylaş
              </h2>
              <p className="text-[16px] text-metin-ikincil">
                Veliler bu bağlantıyla doğrudan Veli paneline geçer ve ücretsiz
                Aile denemesiyle çocuğunun çalışmasını başlatır.
              </p>
            </div>
            <Button
              varyant="ana"
              onClick={handleSinifBaglantisiOlustur}
              className="shrink-0"
            >
              Sınıf bağlantısı oluştur
            </Button>
          </div>

          {kopyalamaDurumu || paylasimBaglantisi ? (
            <div
              role="status"
              aria-live="polite"
              className="space-y-2 rounded-[22px] border-2 border-yesil bg-yesil-acik/60 px-5 py-4"
            >
              {kopyalamaDurumu ? (
                <p className="font-arayuz text-[16px] font-extrabold text-yesil-koyu">
                  {kopyalamaDurumu}
                </p>
              ) : null}
              {paylasimBaglantisi ? (
                <p className="break-all font-arayuz text-[16px] font-bold text-metin-ana">
                  <span className="sr-only">Sınıf bağlantısı: </span>
                  <code>{paylasimBaglantisi}</code>
                </p>
              ) : null}
            </div>
          ) : null}
        </Card>

        <p className="text-center text-[15px] font-semibold text-metin-ikincil">
          Önizleme ekranı — gösterilen sınıf dağılımı örnek veridir. Fotoğraflar
          sunucuda saklanmaz; çalışma verisi cihazda tutulur.
        </p>
      </main>
    </div>
  );
}
