import Image from "next/image";

export interface TimerProps {
  kalanSn: number;
  toplamSn: number;
  className?: string;
}

function sureyiBicimle(saniye: number): string {
  const guvenli = Math.max(0, Math.floor(saniye));
  const dakika = Math.floor(guvenli / 60);
  const kalan = guvenli % 60;
  return `${dakika}:${String(kalan).padStart(2, "0")}`;
}

export function Timer({ kalanSn, toplamSn, className = "" }: TimerProps) {
  const gecersiz =
    !Number.isFinite(kalanSn) ||
    !Number.isFinite(toplamSn) ||
    toplamSn <= 0 ||
    kalanSn <= 0;

  const guvenliKalan = gecersiz ? 0 : kalanSn;
  const oran = gecersiz ? 0 : Math.max(0, Math.min(1, guvenliKalan / toplamSn));
  const yuzde = Math.round(oran * 100);
  const bicimliSure = sureyiBicimle(guvenliKalan);

  return (
    <div
      role="timer"
      aria-label={`Kalan süre ${bicimliSure}`}
      className={[
        "inline-flex items-center gap-3.5 rounded-[28px] border-2 border-cizgi bg-kart px-4 py-2",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Image
        src="/sayac/dondurma.svg"
        alt=""
        width={28}
        height={38}
        unoptimized
        aria-hidden="true"
        className="h-[38px] w-7 shrink-0 object-contain"
      />
      <div className="flex flex-col gap-1.5">
        <span className="font-arayuz text-[13px] font-bold leading-none text-metin-ikincil">
          Kalan süre
        </span>
        <div
          className="h-3 w-[150px] overflow-hidden rounded-full bg-mercan-acik"
          aria-hidden="true"
        >
          <div
            data-testid="timer-bar"
            className="h-full rounded-full bg-mercan transition-[width] duration-300 ease-linear"
            style={{ width: `${yuzde}%` }}
          />
        </div>
      </div>
      <span className="font-baslik text-[26px] font-extrabold leading-none text-metin-ana tabular-nums">
        {bicimliSure}
      </span>
    </div>
  );
}
