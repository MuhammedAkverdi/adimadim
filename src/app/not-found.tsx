import { BaglantiButonu } from "@/components/child/BaglantiButonu";
import { Mascot, TopBar } from "@/components/ui";

export default function BulunamadiSayfasi() {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col items-center justify-center gap-7 px-6 py-10 text-center">
        <Mascot hal="dusunen" boyut={280} />
        <h1 className="font-baslik text-[48px] font-extrabold leading-tight text-metin-ana">
          Bu sayfa kaybolmuş
        </h1>
        <p className="text-[24px] font-bold text-metin-ikincil">
          Sorun değil, birlikte geri dönelim.
        </p>
        <BaglantiButonu href="/" ikon="/ikon/ok.svg">
          Ana sayfaya dön
        </BaglantiButonu>
      </main>
    </div>
  );
}
