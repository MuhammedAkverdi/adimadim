import { Button, Card, Mascot } from "@/components/ui";

export interface BeklemeKartiProps {
  onVazgec: () => void;
}

/** Fotoğraf işlenirken gösterilen sakin, hareketsiz bekleme kartı. */
export function BeklemeKarti({ onVazgec }: BeklemeKartiProps) {
  return (
    <Card className="mx-auto flex w-full max-w-[720px] flex-col items-center gap-6 text-center">
      <Mascot hal="dusunen" boyut={230} />
      <p role="status" className="font-baslik text-[32px] font-extrabold leading-tight text-metin-ana">
        Ödevini küçük kartlara bölüyorum… (yaklaşık 20 saniye)
      </p>
      <Button varyant="ikincil" onClick={onVazgec}>
        Vazgeç
      </Button>
    </Card>
  );
}
