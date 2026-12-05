import type { Metadata } from "next";
import { Suspense } from "react";
import { VeliGirisFormu } from "@/components/giris/VeliGirisFormu";
import { DekorLekeler } from "@/components/parent";

export const metadata: Metadata = {
  title: "Veli Girişi — AdımAdım",
  description: "AdımAdım veli paneline geçmek için demo veli kilidi giriş ekranı.",
};

export default function GirisSayfasi() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-6 py-10">
      <DekorLekeler />
      <main className="relative z-10 flex w-full justify-center">
        <Suspense
          fallback={
            <div className="w-full max-w-[480px] rounded-[32px] border-[3px] border-cizgi bg-kart px-7 py-10 text-center font-arayuz text-[18px] font-bold text-metin-ikincil shadow-[0_12px_32px_rgba(43,42,76,0.08)]">
              Hazırlanıyor…
            </div>
          }
        >
          <VeliGirisFormu />
        </Suspense>
      </main>
    </div>
  );
}
