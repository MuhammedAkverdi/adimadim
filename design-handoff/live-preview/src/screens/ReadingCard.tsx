import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Volume2 } from 'lucide-react';
import { TactileButton } from '../components/TactileButton';
import { TurtleMascot } from '../components/TurtleMascot';
import type { ReadingPassage, StudyMode } from '../types';
import { speakTurkish, stopSpeaking } from '../utils/speech';

export interface ReadingCardProps {
  passage: ReadingPassage;
  mode: StudyMode;
  onComplete: () => void;
}

export function ReadingCard({ passage, mode, onComplete }: ReadingCardProps) {
  const [idx, setIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    setIdx(0);
    stopSpeaking();
    setIsSpeaking(false);
  }, [passage.id]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const totalSentences = passage.sentences.length;
  const isLastSentence = idx === totalSentences - 1;
  const currentSentence = passage.sentences[idx];

  const handleListenSentence = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakTurkish(currentSentence, () => setIsSpeaking(false));
  };

  const handleNext = () => {
    stopSpeaking();
    setIsSpeaking(false);
    if (isLastSentence) {
      onComplete();
    } else {
      setIdx((prev) => prev + 1);
    }
  };

  const isFocus = mode === 'focus';

  const remainingCount = totalSentences - 1 - idx;

  return (
    <section className="mx-auto w-full max-w-4xl px-2 animate-pop-in">
      <div className="clay-card focus-spotlight relative p-5 sm:p-7">
        {/* Quietly resting mascot at the corner while child reads */}
        <div
          className="hidden sm:block absolute top-6 right-7 opacity-90 pointer-events-none"
          aria-hidden="true"
        >
          <TurtleMascot mood="happy" size="sm" />
        </div>

        <div className="flex flex-wrap items-center gap-3 pr-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)]/35 px-4 py-1.5 font-body text-sm font-extrabold text-[var(--ink-primary)]">
            <BookOpen className="h-4 w-4" />
            {passage.badge}
          </span>

          <span className="inline-flex items-center rounded-full bg-[var(--bg-surface-soft)] border border-[var(--border-soft)] px-3.5 py-1.5 font-body text-sm font-extrabold text-[var(--ink-secondary)]">
            Cümle {idx + 1} / {totalSentences}
          </span>
        </div>

        <h2 className="font-display mt-3.5 text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)]">
          {passage.title}
        </h2>

        {/* Compact Focus Window Sentence Reader (fits cleanly in 100dvh) */}
        <div className="mt-4 space-y-2.5 font-reader text-lg sm:text-xl leading-[1.6]">
          {passage.sentences.map((sentence, sentenceIdx) => {
            if (sentenceIdx < idx - 1) return null;

            if (sentenceIdx === idx - 1) {
              return (
                <p
                  key={sentenceIdx}
                  className={`px-4 py-1.5 text-base sm:text-lg text-[var(--ink-secondary)] transition-opacity ${
                    mode === 'focus' ? 'opacity-50' : 'opacity-65'
                  }`}
                >
                  {sentence}
                </p>
              );
            }

            if (sentenceIdx === idx) {
              return (
                <div
                  key={sentenceIdx}
                  className={`rounded-2xl border-2 px-5 py-3.5 transition-all ${
                    isFocus
                      ? 'reading-ruler border-[var(--accent-lavender)]/45'
                      : 'border-[var(--accent-yellow)] bg-[var(--accent-yellow-soft)] shadow-xs'
                  }`}
                >
                  {isFocus && (
                    <div className="mb-1.5 flex items-center gap-2">
                      <span className="inline-flex items-center rounded-full bg-[var(--accent-lavender-soft)] px-2.5 py-0.5 font-body text-xs font-extrabold text-[var(--accent-lavender)]">
                        Okuma Cetveli
                      </span>
                      {isSpeaking && (
                        <span className="font-body text-xs font-bold text-[var(--brand-primary-dark)]">
                          Sesli okunuyor...
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-semibold text-[var(--ink-primary)]">
                      {sentence}
                    </p>
                    <button
                      type="button"
                      onClick={handleListenSentence}
                      aria-label="Bu cümleyi sesli dinle"
                      aria-pressed={isSpeaking}
                      className={`clay-btn mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 transition-colors ${
                        isSpeaking
                          ? 'border-[var(--accent-lavender)] bg-[var(--accent-lavender)] text-white'
                          : 'border-[var(--accent-yellow-dark)]/40 bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                      }`}
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              );
            }

            if (sentenceIdx > idx + 2) return null;

            // Calm frosted placeholder bar for upcoming sentence (at most 2 shown)
            return (
              <div
                key={sentenceIdx}
                aria-hidden="true"
                className="rounded-2xl border border-[var(--border-soft)]/70 bg-[var(--bg-surface-soft)]/75 px-5 py-3"
              >
                <div
                  className="h-3.5 rounded-full bg-[var(--border-soft)]"
                  style={{ width: `${72 + ((sentenceIdx * 11) % 22)}%` }}
                />
              </div>
            );
          })}
        </div>

        {!isLastSentence && (
          <p className="font-body mt-3 text-xs sm:text-sm font-bold text-[var(--ink-secondary)] text-center">
            Sıradaki {remainingCount} cümle, sen hazır olunca açılır.
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <TactileButton
            variant="audio"
            size="md"
            onClick={handleListenSentence}
            icon={<Volume2 className="h-5 w-5" />}
            aria-pressed={isSpeaking}
          >
            {isSpeaking ? 'Durdur' : 'Tekrar dinle'}
          </TactileButton>

          <TactileButton
            variant="primary"
            size="lg"
            onClick={handleNext}
            icon={<ArrowRight className="h-5 w-5" />}
            className="min-w-[200px]"
          >
            {isLastSentence ? 'Soruya geç' : 'Sonraki cümle'}
          </TactileButton>
        </div>
      </div>
    </section>
  );
}

export default ReadingCard;
