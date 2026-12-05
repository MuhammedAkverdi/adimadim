import { useEffect, useState } from 'react';
import { ArrowRight, Check, Pause, Play, Star, Volume2 } from 'lucide-react';
import { TactileButton } from '../components/TactileButton';
import { TurtleMascot } from '../components/TurtleMascot';
import type { StudyMode } from '../types';
import { speakTurkish, stopSpeaking } from '../utils/speech';

export interface MovementBreakProps {
  mode: StudyMode;
  onComplete: () => void;
}

const TOTAL_SECONDS = 60;
const RING_RADIUS = 50;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function MovementBreak({ mode, onComplete }: MovementBreakProps) {
  const [bubbles, setBubbles] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);
  const [isPaused, setIsPaused] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    if (isPaused || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, secondsLeft]);

  const completedCount = bubbles.filter(Boolean).length;
  const allBubblesDone = completedCount === 5;
  const progressFraction = secondsLeft / TOTAL_SECONDS;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progressFraction);

  const toggleBubble = (index: number) => {
    setBubbles((prev) => prev.map((done, i) => (i === index ? !done : done)));
  };

  const handleListen = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakTurkish(
      'Mola zamanı! Ayağa kalk, kollarını 5 kez yukarı uzat ve bir yudum su iç. Her uzatışta bir yıldız balona dokun!',
      () => setIsSpeaking(false),
    );
  };

  const formattedTime = `0:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <section className="mx-auto w-full max-w-2xl px-2 animate-pop-in">
      <div
        className={`clay-card focus-spotlight p-5 sm:p-7 text-center ${
          mode === 'focus'
            ? 'bg-[var(--accent-sky-soft)]/55'
            : 'bg-gradient-to-b from-[var(--accent-sky-soft)]/70 via-[var(--bg-surface)] to-[var(--brand-primary-soft)]/55'
        }`}
      >
        <div className="flex justify-center">
          <div className={mode === 'focus' ? '' : 'animate-float-gentle'}>
            <TurtleMascot mood="excited" size="lg" />
          </div>
        </div>

        <h2 className="font-display mt-2 text-3xl sm:text-4xl font-extrabold text-[var(--ink-primary)]">
          Mola zamanı!
        </h2>

        <p className="font-body mt-1.5 text-base sm:text-lg font-bold text-[var(--ink-secondary)] leading-snug">
          Ayağa kalk, kollarını 5 kez yukarı uzat ve bir yudum su iç.
        </p>

        <div className="mt-2.5 flex justify-center">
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

        {/* 5 Interactive Tactile Star-Bubbles */}
        <div className="mt-4 rounded-3xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="font-body text-base font-extrabold text-[var(--ink-primary)]">
              Her uzatışta bir yıldız balona dokun!
            </span>
            <span
              className={`rounded-full px-3.5 py-1 font-display text-lg font-extrabold ${
                allBubblesDone
                  ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)]'
                  : 'bg-[var(--accent-yellow-soft)] text-[var(--ink-primary)]'
              }`}
            >
              {completedCount} / 5
            </span>
          </div>

          <div
            className="flex flex-wrap items-center justify-center gap-3 sm:gap-4"
            role="group"
            aria-label="5 esneme yıldız balonu"
          >
            {bubbles.map((done, index) => (
              <button
                key={index}
                type="button"
                onClick={() => toggleBubble(index)}
                aria-pressed={done}
                aria-label={`${index + 1}. esneme yıldızı${done ? ' tamamlandı' : ''}`}
                className={`clay-btn flex h-16 w-16 sm:h-18 sm:w-18 flex-col items-center justify-center rounded-full border-3 transition-all ${
                  done
                    ? 'border-[var(--brand-primary-dark)] bg-[var(--brand-primary)] text-white shadow-[0_5px_0_var(--brand-primary-dark)] scale-105'
                    : 'border-[var(--accent-yellow-dark)]/50 bg-[var(--accent-yellow-soft)] text-[var(--ink-primary)] shadow-[0_5px_0_var(--accent-yellow)] hover:bg-[var(--accent-yellow)]/45'
                }`}
              >
                {done ? (
                  <Check className="h-7 w-7 stroke-[3]" />
                ) : (
                  <>
                    <Star className="h-5 w-5 fill-[var(--accent-yellow)] text-[var(--accent-yellow-dark)]" />
                    <span className="font-display text-sm font-extrabold leading-none mt-0.5">
                      {index + 1}
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Calm 60-second SVG Circular Progress Ring + Resume CTA */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <div className="flex items-center gap-3.5 rounded-2xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-2.5">
            <div className="relative h-22 w-22 flex items-center justify-center">
              <svg
                className="h-22 w-22 -rotate-90"
                viewBox="0 0 120 120"
                aria-hidden="true"
              >
                <circle
                  cx="60"
                  cy="60"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="var(--border-soft)"
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="var(--accent-sky)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-700 ease-linear"
                />
              </svg>
              <span className="absolute font-display text-2xl font-extrabold text-[var(--ink-primary)]">
                {formattedTime}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="clay-btn flex items-center gap-1.5 rounded-xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface-soft)] px-3 py-2 font-body text-sm font-extrabold text-[var(--ink-primary)]"
            >
              {isPaused ? (
                <>
                  <Play className="h-4 w-4" />
                  Devam
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4" />
                  Duraklat
                </>
              )}
            </button>
          </div>

          <TactileButton
            variant={allBubblesDone ? 'primary' : 'secondary'}
            size="lg"
            onClick={() => {
              stopSpeaking();
              onComplete();
            }}
            icon={<ArrowRight className="h-5 w-5" />}
            className="w-full sm:w-auto min-w-[210px]"
          >
            Hazırım, devam
          </TactileButton>
        </div>
      </div>
    </section>
  );
}

export default MovementBreak;
