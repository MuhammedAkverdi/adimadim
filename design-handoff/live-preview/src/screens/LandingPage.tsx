import React from 'react';
import {
  ArrowRight,
  Camera,
  Layers,
  PenTool,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { TurtleMascot } from '../components/TurtleMascot';
import { TactileButton } from '../components/TactileButton';
import type { StudyMode } from '../types';

export interface LandingPageProps {
  mode: StudyMode;
  onToggleMode: () => void;
  onTryNow: () => void;
  onOpenPricing: () => void;
  onOpenParent: () => void;
}

const STEPS = [
  {
    icon: Camera,
    title: 'Adım 1 · Fotoğrafını çek',
    desc: 'Ödev sayfasını yükle; fotoğraf cihazda işlenir, sunucuda saklanmaz.',
    bg: 'var(--accent-sky-soft)',
    color: 'var(--accent-sky)',
  },
  {
    icon: Layers,
    title: 'Adım 2 · Tek kartlara bölünsün',
    desc: 'Karmaşık sayfa yerine tek seferde tek görev ve sakin okuma akışı.',
    bg: 'var(--accent-lavender-soft)',
    color: 'var(--accent-lavender)',
  },
  {
    icon: PenTool,
    title: 'Adım 3 · Kâğıt-kalemle kendi çözsün',
    desc: 'Cevabı vermeyen 3 kademeli ipuçlarıyla çocuk kendi yolunu bulur.',
    bg: 'var(--brand-primary-soft)',
    color: 'var(--brand-primary-dark)',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  mode,
  onToggleMode,
  onTryNow,
  onOpenPricing,
  onOpenParent,
}) => {
  const isFocus = mode === 'focus';

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col justify-between px-4 sm:px-6 lg:px-10 py-3.5 max-w-6xl mx-auto">
      {/* Compact Top Bar */}
      <header className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <TurtleMascot mood="happy" size="sm" />
          <div className="leading-tight">
            <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
              AdımAdım
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenPricing}
            className="clay-btn px-3 py-1.5 rounded-full text-sm font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[var(--bg-surface)] border-2 border-[var(--border-soft)]"
          >
            Fiyatlar
          </button>
          <button
            type="button"
            onClick={onOpenParent}
            className="clay-btn px-3 py-1.5 rounded-full text-sm font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[var(--bg-surface)] border-2 border-[var(--border-soft)]"
          >
            Veli Paneli
          </button>
          <button
            type="button"
            onClick={onToggleMode}
            aria-label="Çalışma modunu değiştir"
            className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-extrabold border-2"
            style={{
              backgroundColor: isFocus
                ? 'var(--accent-lavender-soft)'
                : 'var(--accent-yellow-soft)',
              borderColor: isFocus
                ? 'var(--accent-lavender)'
                : 'var(--accent-yellow)',
              color: 'var(--ink-primary)',
            }}
          >
            {isFocus ? (
              <>
                <Sun className="w-4 h-4 text-[var(--accent-lavender)]" />
                <span>Standart Mod</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[var(--accent-yellow-dark)]" />
                <span>Odak Modu</span>
              </>
            )}
          </button>
        </nav>
      </header>

      {/* Main Hero 2-Column Grid */}
      <main className="flex-1 min-h-0 flex flex-col justify-center gap-4 py-2">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-5 items-center">
          {/* Left Hero Copy */}
          <div className="space-y-3.5">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs sm:text-sm font-extrabold border-2"
              style={{
                backgroundColor: 'var(--brand-primary-soft)',
                borderColor: 'var(--border-soft)',
                color: 'var(--brand-primary-dark)',
              }}
            >
              <span>2–4. sınıf · Matematik · Türkçe · Fen · Sosyal</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold leading-[1.08] tracking-tight text-[var(--ink-primary)]">
              Ödev zamanı artık daha sakin.
            </h1>

            <p className="font-body text-sm sm:text-base lg:text-[1.02rem] leading-relaxed text-[var(--ink-secondary)] max-w-xl">
              AdımAdım, uzun ödev sayfalarını tek seferde bir karta bölerek
              çocuğunun dikkatini korumasını destekler ve cevabı vermeden
              kâğıt-kalemle çözmesine eşlik eder.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <TactileButton
                variant="primary"
                size="lg"
                onClick={onTryNow}
                icon={<ArrowRight className="w-5 h-5" />}
              >
                Hemen dene
              </TactileButton>
              <TactileButton
                variant="secondary"
                size="md"
                onClick={onOpenPricing}
              >
                Fiyatlar
              </TactileButton>
            </div>
          </div>

          {/* Right Tactile Mascot Showcase */}
          <div className="clay-card focus-spotlight p-5 sm:p-6 flex flex-col items-center text-center gap-2.5">
            <div className="animate-float-gentle">
              <TurtleMascot mood="happy" size="xl" />
            </div>
            <div
              className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-extrabold"
              style={{
                backgroundColor: 'var(--accent-yellow-soft)',
                color: 'var(--accent-yellow-dark)',
              }}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Cevap Kalkanı Aktif</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--ink-primary)]">
              Cevabı vermez, düşündürür
            </h2>
            <p className="font-body text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)] max-w-xs">
              3 kademeli Sokratik ipuçları, Defterimi Göster ve Adım&apos;a Anlat
              ile çocuk kendi yolunu bulur.
            </p>
          </div>
        </div>

        {/* Bottom 3 Compact Step Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="clay-card-soft px-4 py-3 flex items-start gap-3"
              >
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: step.bg, color: step.color }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--ink-primary)] leading-snug">
                    {step.title}
                  </h3>
                  <p className="font-body text-xs text-[var(--ink-secondary)] leading-snug mt-0.5">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
      </main>

      {/* Compact Trust Strip */}
      <footer className="shrink-0 pt-1">
        <div className="rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-soft)] px-4 py-2 text-center text-[11px] sm:text-xs font-bold text-[var(--ink-secondary)]">
          %12,4 DEHB yaygınlığı (Ercan vd., 2022) · Cevap Kalkanı: 0 sızıntı ·
          Fotoğraf sunucuda saklanmaz · Tıbbi teşhis koymaz
        </div>
      </footer>
    </div>
  );
};
