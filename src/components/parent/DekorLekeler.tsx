export interface DekorLekelerProps {
  className?: string;
}

/**
 * Tasarım sözleşmesi §3 Dekor: köşelerde büyük, soluk yuvarlak lekeler (açık token'lar).
 */
export function DekorLekeler({ className = "" }: DekorLekelerProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        "pointer-events-none fixed inset-0 -z-10 overflow-hidden",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-yesil-acik/70" />
      <div className="absolute -right-28 top-12 h-96 w-96 rounded-full bg-sari-acik/70" />
      <div className="absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-mavi-acik/60" />
      <div className="absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-lila-acik/65" />
    </div>
  );
}
