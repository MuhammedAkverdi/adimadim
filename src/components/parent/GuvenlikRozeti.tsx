import type { Odev } from "@/lib/types";

export interface GuvenlikRozetiProps {
  odev: Odev;
  atlananSoruSayisi?: number;
}

function toplamIpucuSayisi(odev: Odev): number {
  let toplam = 0;
  for (const soru of odev.sorular) {
    for (const adim of soru.mikro_adimlar) {
      toplam += adim.sokratik_ipuclari.length;
    }
  }
  return toplam;
}

/** Ödev hazır kartında şema ve cevap sızıntısı denetim özetini gösteren açılır rozet. */
export function GuvenlikRozeti({
  odev,
  atlananSoruSayisi = 0,
}: GuvenlikRozetiProps) {
  const soruSayisi = odev.sorular.length;
  const ipucuSayisi = toplamIpucuSayisi(odev);
  const atlanan = Math.max(0, atlananSoruSayisi);

  return (
    <details className="rounded-[18px] border-2 border-yesil/50 bg-kart/90 px-4 py-3 text-metin-ana">
      <summary className="flex cursor-pointer list-none items-center gap-2.5 font-arayuz text-[15px] font-extrabold text-yesil-koyu focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-mavi/60 [&::-webkit-details-marker]:hidden">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0 text-yesil"
        >
          <path
            d="M12 2L4 5.5V11.5C4 16.8 7.4 21.6 12 23C16.6 21.6 20 16.8 20 11.5V5.5L12 2Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 12.2L10.8 14.5L15.8 9.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>Cevap Kalkanı: ipuçları cevabı vermez</span>
      </summary>

      <ul className="mt-3 space-y-1.5 border-t border-cizgi pt-3 font-arayuz text-[14px] font-semibold text-metin-ikincil">
        <li>{soruSayisi} soru şemadan geçti</li>
        <li>{ipucuSayisi} ipucu cevap sızıntısına karşı kodla denetlendi</li>
        <li>0 sızıntı</li>
        {atlanan > 0 ? (
          <li>{atlanan} soru güvenli olmadığı için çıkarıldı</li>
        ) : null}
        <li>Fotoğraf sunucuda saklanmadı</li>
      </ul>
    </details>
  );
}
