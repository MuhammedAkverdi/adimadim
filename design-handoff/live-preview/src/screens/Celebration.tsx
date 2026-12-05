import { Award, CheckCircle2, Clock, Coffee, Home, Lightbulb } from 'lucide-react';
import { TactileButton } from '../components/TactileButton';
import { TurtleMascot } from '../components/TurtleMascot';
import type { SessionStats } from '../types';

export interface CelebrationProps {
  childName: string;
  stats: SessionStats;
  onViewParent: () => void;
  onRestart: () => void;
}

export function Celebration({
  childName,
  stats,
  onViewParent,
  onRestart,
}: CelebrationProps) {
  const summaryPills = [
    {
      label: `${stats.tasksCompleted} görev`,
      icon: <CheckCircle2 className="h-5 w-5" />,
      bg: 'bg-[var(--brand-primary-soft)] border-[var(--brand-primary)]/40 text-[var(--brand-primary-dark)]',
    },
    {
      label: `${stats.elapsedMinutes} dakika`,
      icon: <Clock className="h-5 w-5" />,
      bg: 'bg-[var(--accent-sky-soft)] border-[var(--accent-sky)]/45 text-[var(--ink-primary)]',
    },
    {
      label: `${stats.breaksTaken} mola`,
      icon: <Coffee className="h-5 w-5" />,
      bg: 'bg-[var(--accent-yellow-soft)] border-[var(--accent-yellow)]/60 text-[var(--ink-primary)]',
    },
    {
      label: `${stats.hintsUsed} ipucu`,
      icon: <Lightbulb className="h-5 w-5" />,
      bg: 'bg-[var(--accent-lavender-soft)] border-[var(--accent-lavender)]/40 text-[var(--ink-primary)]',
    },
  ];

  return (
    <section className="mx-auto w-full max-w-2xl px-2 animate-pop-in">
      <div className="clay-card focus-spotlight relative overflow-hidden px-5 py-6 sm:px-8 sm:py-7 text-center">
        {/* Decorative Storybook Stars & Ribbons (respects prefers-reduced-motion) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 130"
          className="pointer-events-none absolute top-0 left-0 w-full h-32 opacity-90"
        >
          <g className="animate-confetti">
            <path
              d="M58 26 L63 38 L76 39 L66 47 L69 60 L58 53 L47 60 L50 47 L40 39 L53 38 Z"
              fill="var(--accent-yellow)"
            />
            <path
              d="M535 28 L540 39 L552 40 L543 48 L546 60 L535 53 L524 60 L527 48 L518 40 L530 39 Z"
              fill="var(--accent-yellow)"
            />
            <path
              d="M122 68 Q135 50 148 68"
              fill="none"
              stroke="var(--accent-peach)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M452 72 Q466 52 480 72"
              fill="none"
              stroke="var(--accent-sky)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx="176" cy="30" r="7" fill="var(--brand-primary)" />
            <circle cx="424" cy="34" r="7" fill="var(--accent-lavender)" />
            <rect
              x="92"
              y="22"
              width="12"
              height="12"
              rx="3"
              transform="rotate(20 98 28)"
              fill="var(--accent-sky)"
            />
            <rect
              x="492"
              y="18"
              width="12"
              height="12"
              rx="3"
              transform="rotate(-18 498 24)"
              fill="var(--accent-peach)"
            />
          </g>
        </svg>

        <div className="relative flex justify-center mt-1">
          <TurtleMascot mood="excited" size="lg" />
        </div>

        <h1 className="font-display mt-3 text-3xl sm:text-4xl font-extrabold text-[var(--ink-primary)] leading-tight">
          Harika iş çıkardın, {childName}!
        </h1>

        <p className="font-body mt-2 text-base sm:text-lg font-bold text-[var(--ink-secondary)]">
          {stats.tasksCompleted} görevi kendi başına bitirdin. Cevapları sen
          buldun!
        </p>

        {/* 4 Pastel Summary Pills */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {summaryPills.map((pill) => (
            <div
              key={pill.label}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl border-2 px-3 py-3 font-body font-extrabold ${pill.bg}`}
            >
              {pill.icon}
              <span className="font-display text-lg font-extrabold">
                {pill.label}
              </span>
            </div>
          ))}
        </div>

        <p className="font-body mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[var(--bg-surface-soft)] border border-[var(--border-soft)] px-4 py-1.5 text-xs sm:text-sm font-bold text-[var(--ink-secondary)]">
          <Award className="h-4 w-4 text-[var(--brand-primary)]" />
          Akşam özetin annene/babana gönderildi.
        </p>

        <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
          <TactileButton
            variant="primary"
            size="lg"
            onClick={onViewParent}
            className="w-full sm:w-auto min-w-[250px]"
          >
            Bitir ve Veli Özetini Gör
          </TactileButton>

          <TactileButton
            variant="secondary"
            size="md"
            onClick={onRestart}
            icon={<Home className="h-4 w-4" />}
            className="w-full sm:w-auto"
          >
            Başa Dön
          </TactileButton>
        </div>
      </div>
    </section>
  );
}

export default Celebration;
