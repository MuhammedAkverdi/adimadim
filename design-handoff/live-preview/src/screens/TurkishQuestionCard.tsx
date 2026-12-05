import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Volume2,
} from 'lucide-react';
import { TactileButton } from '../components/TactileButton';
import { TurtleMascot } from '../components/TurtleMascot';
import type { StudyMode, TurkishOption, TurkishQuestion } from '../types';
import { speakTurkish, stopSpeaking } from '../utils/speech';

export interface TurkishQuestionCardProps {
  question: TurkishQuestion;
  mode: StudyMode;
  onHintUsed: () => void;
  onComplete: () => void;
}

export function TurkishQuestionCard({
  question,
  mode,
  onHintUsed,
  onComplete,
}: TurkishQuestionCardProps) {
  const [selectedKey, setSelectedKey] = useState<TurkishOption['key'] | null>(
    null,
  );
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [hintOpen, setHintOpen] = useState(false);
  const [hintStep, setHintStep] = useState<1 | 2 | 3>(1);
  const [reportedSteps, setReportedSteps] = useState<number[]>([]);
  const [speakingTarget, setSpeakingTarget] = useState<'question' | 'hint' | null>(
    null,
  );

  useEffect(() => {
    setSelectedKey(null);
    setStatus('idle');
    setHintOpen(false);
    setHintStep(1);
    setReportedSteps([]);
    stopSpeaking();
    setSpeakingTarget(null);
  }, [question.id]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const recordHintStep = (step: number) => {
    if (!reportedSteps.includes(step)) {
      setReportedSteps((prev) => [...prev, step]);
      onHintUsed();
    }
  };

  const handleOpenHint = () => {
    if (!hintOpen) {
      setHintOpen(true);
      recordHintStep(hintStep);
    }
  };

  const handleNextHint = () => {
    if (hintStep < 3) {
      const next = (hintStep + 1) as 1 | 2 | 3;
      setHintStep(next);
      recordHintStep(next);
    }
  };

  const handleSpeakQuestion = () => {
    if (speakingTarget === 'question') {
      stopSpeaking();
      setSpeakingTarget(null);
      return;
    }
    setSpeakingTarget('question');
    const optionsSpeech = question.options
      .map((opt) => `${opt.key} şıkkı: ${opt.text}`)
      .join('. ');
    speakTurkish(`${question.question} ${optionsSpeech}.`, () =>
      setSpeakingTarget(null),
    );
  };

  const handleSpeakHint = () => {
    if (speakingTarget === 'hint') {
      stopSpeaking();
      setSpeakingTarget(null);
      return;
    }
    setSpeakingTarget('hint');
    speakTurkish(question.hints[hintStep - 1], () => setSpeakingTarget(null));
  };

  const handleSelectOption = (key: TurkishOption['key']) => {
    if (status === 'correct') return;
    setSelectedKey(key);
    if (status === 'wrong') setStatus('idle');
  };

  const handleCheck = () => {
    if (!selectedKey) return;
    if (selectedKey === question.correctKey) {
      setStatus('correct');
      stopSpeaking();
      setSpeakingTarget(null);
    } else {
      setStatus('wrong');
    }
  };

  return (
    <section
      className={`mx-auto w-full px-2 animate-pop-in ${
        hintOpen
          ? 'max-w-5xl grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-5 items-start'
          : 'max-w-2xl'
      }`}
    >
      {/* Question Card */}
      <div className="clay-card focus-spotlight p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-full bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)]/35 px-4 py-1.5 font-body text-sm font-extrabold text-[var(--ink-primary)]">
            {question.badge}
          </span>

          <TactileButton
            variant="audio"
            size="sm"
            onClick={handleSpeakQuestion}
            icon={<Volume2 className="h-4 w-4" />}
            aria-pressed={speakingTarget === 'question'}
          >
            {speakingTarget === 'question' ? 'Durdur' : 'Sesli Oku'}
          </TactileButton>
        </div>

        <h2 className="font-display mt-3.5 text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)] leading-snug">
          {question.question}
        </h2>

        {/* Chunky A / B / C Option Cards */}
        <div
          className={`mt-4 flex flex-col ${mode === 'focus' ? 'gap-3' : 'gap-2.5'}`}
          role="radiogroup"
          aria-label="Cevap seçenekleri"
        >
          {question.options.map((option) => {
            const isSelected = selectedKey === option.key;
            const isCorrectChoice =
              status === 'correct' && option.key === question.correctKey;
            const isWrongChoice = status === 'wrong' && isSelected;

            let cardStyle =
              'border-[var(--border-soft)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-soft)] shadow-[0_5px_0_var(--border-soft)]';
            let pillStyle =
              'bg-[var(--bg-surface-soft)] text-[var(--ink-primary)] border-[var(--border-strong)]';

            if (isCorrectChoice) {
              cardStyle =
                'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] shadow-[0_5px_0_var(--brand-primary)]';
              pillStyle =
                'bg-[var(--brand-primary)] text-white border-[var(--brand-primary-dark)]';
            } else if (isWrongChoice) {
              cardStyle =
                'border-[var(--accent-peach)] bg-[var(--accent-peach-soft)] shadow-[0_5px_0_var(--accent-peach)]';
              pillStyle =
                'bg-[var(--accent-peach)] text-white border-[var(--accent-peach)]';
            } else if (isSelected) {
              cardStyle =
                'border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)] shadow-[0_5px_0_var(--accent-lavender)]';
              pillStyle =
                'bg-[var(--accent-lavender)] text-white border-[var(--accent-lavender)]';
            }

            return (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={status === 'correct'}
                onClick={() => handleSelectOption(option.key)}
                className={`clay-btn flex min-h-[60px] w-full items-center gap-3.5 rounded-2xl border-3 px-4 py-3 text-left transition-colors ${cardStyle}`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 font-display text-lg font-extrabold ${pillStyle}`}
                >
                  {option.key}
                </span>
                <span className="font-reader text-lg sm:text-xl font-semibold text-[var(--ink-primary)]">
                  {option.text}
                </span>
              </button>
            );
          })}
        </div>

        {/* Action Bar */}
        {status !== 'correct' && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <TactileButton
              variant="hint"
              size="md"
              onClick={handleOpenHint}
              icon={<Lightbulb className="h-5 w-5" />}
            >
              {hintOpen ? 'İpucu Açık' : 'İpucu iste'}
            </TactileButton>

            <TactileButton
              variant="primary"
              size="lg"
              disabled={!selectedKey}
              onClick={handleCheck}
              className="flex-1 sm:flex-none min-w-[210px]"
            >
              Cevabı kontrol et
            </TactileButton>
          </div>
        )}

        {/* Warm Amber Encouragement (No Red X) */}
        {status === 'wrong' && (
          <div
            role="status"
            className="mt-5 flex flex-col sm:flex-row items-center gap-4 rounded-2xl border-2 border-[var(--accent-peach)] bg-[var(--accent-peach-soft)] px-5 py-4 animate-pop-in"
          >
            <TurtleMascot mood="encouraging" size="sm" />
            <p className="flex-1 font-body text-base font-bold text-[var(--ink-primary)] text-center sm:text-left">
              {question.warmErrorMessage}
            </p>
            {!hintOpen && (
              <TactileButton
                variant="hint"
                size="sm"
                onClick={handleOpenHint}
                icon={<Lightbulb className="h-4 w-4" />}
              >
                İpucu iste
              </TactileButton>
            )}
          </div>
        )}

        {/* Mint Celebration on Correct Choice */}
        {status === 'correct' && (
          <div
            role="status"
            className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border-2 border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] px-5 py-4 animate-pop-in"
          >
            <div className="flex items-center gap-3">
              <TurtleMascot mood="excited" size="sm" />
              <div>
                <p className="font-display text-xl font-extrabold text-[var(--brand-primary-dark)] flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  Harika! Doğru buldun.
                </p>
                <p className="font-body text-sm font-bold text-[var(--ink-primary)]">
                  Kanıt cümlesi: {question.evidenceSentence}
                </p>
              </div>
            </div>

            <TactileButton
              variant="primary"
              size="lg"
              onClick={() => {
                stopSpeaking();
                onComplete();
              }}
              icon={<ArrowRight className="h-5 w-5" />}
            >
              Devam et
            </TactileButton>
          </div>
        )}
      </div>

      {/* Progressive Non-Spoiling Hint Panel (Hidden by Default) */}
      {hintOpen && (
        <aside
          aria-label="Adım Türkçe İpucu Paneli"
          className="clay-card-soft p-6 animate-pop-in border-[var(--accent-yellow)] bg-[var(--accent-yellow-soft)]/60"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <TurtleMascot mood="thinking" size="md" />
              <div>
                <p className="font-display text-xl font-extrabold text-[var(--ink-primary)]">
                  Adım’dan İpucu
                </p>
                <p className="font-body text-sm font-bold text-[var(--ink-secondary)]">
                  İpucu {hintStep} / 3
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5" aria-hidden="true">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`h-3 w-3 rounded-full transition-colors ${
                    step <= hintStep
                      ? 'bg-[var(--accent-yellow-dark)]'
                      : 'bg-[var(--border-strong)]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border-2 border-[var(--accent-yellow)] bg-[var(--bg-surface)] p-4">
            <p className="font-reader text-lg font-semibold text-[var(--ink-primary)] leading-relaxed">
              {question.hints[hintStep - 1]}
            </p>
          </div>

          <div className="mt-4">
            <TactileButton
              variant="audio"
              size="sm"
              onClick={handleSpeakHint}
              icon={<Volume2 className="h-4 w-4" />}
              aria-pressed={speakingTarget === 'hint'}
            >
              {speakingTarget === 'hint' ? 'Durdur' : 'İpucunu Sesli Oku'}
            </TactileButton>
          </div>

          <div className="mt-5 flex flex-col sm:flex-row lg:flex-col gap-2.5">
            <TactileButton
              variant="secondary"
              size="md"
              onClick={() => {
                setHintOpen(false);
                stopSpeaking();
                setSpeakingTarget(null);
              }}
              className="w-full"
            >
              Anladım, deniyorum
            </TactileButton>

            {hintStep < 3 && (
              <TactileButton
                variant="hint"
                size="md"
                onClick={handleNextHint}
                icon={<Lightbulb className="h-4 w-4" />}
                className="w-full"
              >
                Bir ipucu daha
              </TactileButton>
            )}
          </div>
        </aside>
      )}
    </section>
  );
}

export default TurkishQuestionCard;
