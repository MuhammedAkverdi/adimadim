import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Calculator, Pencil, Sparkles, Volume2 } from 'lucide-react';
import { SteppingStones } from '../components/SteppingStones';
import { TactileButton } from '../components/TactileButton';
import { TurtleMascot } from '../components/TurtleMascot';
import type { StudyMode } from '../types';
import { speakTurkish, stopSpeaking } from '../utils/speech';

export interface ChildWelcomeProps {
  childName: string;
  totalTasks: number;
  mode: StudyMode;
  onStart: () => void;
}

const TASK_PILLS = [
  { label: '1. Matematik', icon: Calculator, tone: 'bg-[var(--accent-sky-soft)] border-[var(--accent-sky)]/35' },
  { label: '2. Okuma', icon: BookOpen, tone: 'bg-[var(--accent-lavender-soft)] border-[var(--accent-lavender)]/35' },
  { label: '3. Anlama', icon: Sparkles, tone: 'bg-[var(--accent-yellow-soft)] border-[var(--accent-yellow)]/50' },
  { label: '4. Matematik', icon: Calculator, tone: 'bg-[var(--brand-primary-soft)] border-[var(--brand-primary)]/40' },
] as const;

export function ChildWelcome({
  childName,
  totalTasks,
  mode,
  onStart,
}: ChildWelcomeProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const isFocus = mode === 'focus';

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const handleListen = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakTurkish(
      `Merhaba ${childName}! Bugün ${totalTasks} küçük görev var. Adım adım, birlikte gideceğiz. Defterini ve kalemini yanına al. İşlemleri kağıtta yapacağız.`,
      () => setIsSpeaking(false),
    );
  };

  return (
    <section className="mx-auto w-full max-w-4xl px-2 animate-pop-in">
      <div className="clay-card focus-spotlight p-5 sm:p-7">
        <div className="grid grid-cols-1 md:grid-cols-[0.88fr_1.22fr] gap-5 sm:gap-6 items-center">
          {/* Left Mascot Stage */}
          <div
            className={`relative flex flex-col items-center justify-center rounded-[24px] border-2 px-4 py-5 transition-colors duration-300 ${
              isFocus
                ? 'border-[var(--border-soft)] bg-[var(--bg-surface-soft)]'
                : 'border-[var(--brand-primary)]/30 bg-gradient-to-b from-[var(--accent-sky-soft)] via-[var(--bg-surface)] to-[var(--brand-primary-soft)]'
            }`}
          >
            {/* Mascot Speech Bubble */}
            <div className="mb-2 rounded-2xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 py-1.5 shadow-xs">
              <p className="font-display text-sm sm:text-base font-extrabold text-[var(--ink-primary)]">
                {isFocus ? 'Sakin sakin, adım adım!' : 'Bugün süper gideceğiz!'}
              </p>
            </div>

            <div className={isFocus ? '' : 'animate-float-gentle'}>
              <TurtleMascot mood="happy" size="hero" className="w-[172px] h-[172px] sm:w-[196px] sm:h-[196px]" />
            </div>

            <p className="font-body mt-1 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
              Yol Arkadaşın · Adım
            </p>
          </div>

          {/* Right Action Stage */}
          <div className="text-center md:text-left">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--ink-primary)] leading-tight">
              Merhaba {childName}!
            </h1>

            <p className="font-body mt-1.5 text-base sm:text-lg font-semibold text-[var(--ink-secondary)] leading-relaxed">
              Bugün {totalTasks} küçük görev var. Adım adım, birlikte gideceğiz.
            </p>

            <div className="mt-4 flex justify-center md:justify-start">
              <SteppingStones
                currentTask={1}
                totalTasks={totalTasks}
                label="Bugünkü yolculuğun"
              />
            </div>

            {/* 4 Compact Subject Preview Pills */}
            <div className="mt-3 flex flex-wrap justify-center md:justify-start gap-1.5">
              {TASK_PILLS.map(({ label, icon: Icon, tone }) => (
                <span
                  key={label}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-body text-xs font-extrabold text-[var(--ink-primary)] ${tone}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </span>
              ))}
            </div>

            {/* Notebook Paper Reminder */}
            <div
              className={`notebook-paper mt-4 rounded-2xl border-2 px-4 py-3 pl-10 text-left shadow-sm ${
                isFocus
                  ? 'border-[var(--accent-yellow-dark)] bg-[var(--accent-yellow-soft)]/50'
                  : 'border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-yellow-soft)] text-[var(--ink-primary)] border border-[var(--accent-yellow)]">
                  <Pencil className="h-4 w-4" />
                </span>
                <p className="font-body text-sm sm:text-base font-bold text-[var(--ink-primary)] leading-snug">
                  Defterini ve kalemini yanına al. İşlemleri kağıtta yapacağız.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3">
              <TactileButton
                variant="primary"
                size="lg"
                onClick={() => {
                  stopSpeaking();
                  onStart();
                }}
                icon={<ArrowRight className="h-6 w-6" />}
                className="w-full sm:w-auto min-w-[230px]"
              >
                Hadi başlayalım!
              </TactileButton>

              <TactileButton
                variant="audio"
                size="sm"
                onClick={handleListen}
                icon={<Volume2 className="h-4 w-4" />}
                aria-pressed={isSpeaking}
              >
                {isSpeaking ? 'Durdur' : 'Sesli Dinle'}
              </TactileButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ChildWelcome;
