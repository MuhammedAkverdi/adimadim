import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Delete,
  Lightbulb,
  Mic,
  Pencil,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { TactileButton } from '../components/TactileButton';
import { FruitIcon, TurtleMascot } from '../components/TurtleMascot';
import {
  DEMO_NOTEBOOK_CHECK,
  DEMO_TELL_ADIM_RESPONSE,
} from '../data/demoHomework';
import type { MathProblem, StudyMode } from '../types';
import { speakTurkish, stopSpeaking } from '../utils/speech';

export interface MathCardProps {
  problem: MathProblem;
  mode: StudyMode;
  initialShowHint?: boolean;
  onHintUsed: () => void;
  onComplete: () => void;
}

type SidePanelMode = 'none' | 'hint' | 'notebook' | 'tell';

interface SpeechRecognitionResultLike {
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const DEMO_SPEECH_PHRASE = "14 ile 9'u toplarken önce 10 ekledim";

const PAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export function MathCard({
  problem,
  mode,
  initialShowHint = false,
  onHintUsed,
  onComplete,
}: MathCardProps) {
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');
  const [errorCount, setErrorCount] = useState(0);
  const [sidePanel, setSidePanel] = useState<SidePanelMode>(
    initialShowHint ? 'hint' : 'none',
  );
  const [hintStep, setHintStep] = useState<1 | 2 | 3>(1);
  const [reportedSteps, setReportedSteps] = useState<number[]>(
    initialShowHint ? [1] : [],
  );
  const [speakingTarget, setSpeakingTarget] = useState<
    'question' | 'hint' | 'notebook' | 'tell' | null
  >(null);

  // Defterimi göster state
  const [notebookStatus, setNotebookStatus] = useState<
    'idle' | 'checking' | 'done'
  >('idle');
  const [notebookLabel, setNotebookLabel] = useState<string | null>(null);
  const notebookInputRef = useRef<HTMLInputElement>(null);
  const notebookTimerRef = useRef<number | null>(null);

  // Adım'a anlat state
  const [tellText, setTellText] = useState('');
  const [tellSubmitted, setTellSubmitted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAnswer('');
    setStatus('idle');
    setErrorCount(0);
    setSidePanel(initialShowHint ? 'hint' : 'none');
    setHintStep(1);
    setReportedSteps(initialShowHint ? [1] : []);
    setNotebookStatus('idle');
    setNotebookLabel(null);
    setTellText('');
    setTellSubmitted(false);
    setIsListening(false);
    if (notebookTimerRef.current !== null) {
      window.clearTimeout(notebookTimerRef.current);
      notebookTimerRef.current = null;
    }
    recognitionRef.current?.stop();
    stopSpeaking();
    setSpeakingTarget(null);
  }, [problem.id, initialShowHint]);

  useEffect(() => {
    return () => {
      if (notebookTimerRef.current !== null) {
        window.clearTimeout(notebookTimerRef.current);
      }
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  const closeSidePanel = () => {
    setSidePanel('none');
    stopSpeaking();
    setSpeakingTarget(null);
    inputRef.current?.focus();
  };

  const recordHintStep = (step: number) => {
    if (!reportedSteps.includes(step)) {
      setReportedSteps((prev) => [...prev, step]);
      onHintUsed();
    }
  };

  const handleOpenHint = () => {
    if (sidePanel !== 'hint') {
      setSidePanel('hint');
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
    speakTurkish(
      `${problem.title} ${problem.instruction} ${problem.notebookTip}`,
      () => setSpeakingTarget(null),
    );
  };

  const handleSpeakHint = () => {
    if (speakingTarget === 'hint') {
      stopSpeaking();
      setSpeakingTarget(null);
      return;
    }
    setSpeakingTarget('hint');
    speakTurkish(problem.hints[hintStep - 1], () => setSpeakingTarget(null));
  };

  const handleSpeakNotebook = () => {
    if (speakingTarget === 'notebook') {
      stopSpeaking();
      setSpeakingTarget(null);
      return;
    }
    setSpeakingTarget('notebook');
    speakTurkish(DEMO_NOTEBOOK_CHECK.socraticQuestion, () =>
      setSpeakingTarget(null),
    );
  };

  const handleSpeakTellResponse = () => {
    if (speakingTarget === 'tell') {
      stopSpeaking();
      setSpeakingTarget(null);
      return;
    }
    setSpeakingTarget('tell');
    speakTurkish(DEMO_TELL_ADIM_RESPONSE, () => setSpeakingTarget(null));
  };

  const triggerNotebookCheck = (label: string) => {
    if (notebookTimerRef.current !== null) {
      window.clearTimeout(notebookTimerRef.current);
    }
    setNotebookLabel(label);
    setNotebookStatus('checking');
    notebookTimerRef.current = window.setTimeout(() => {
      setNotebookStatus('done');
      notebookTimerRef.current = null;
    }, 700);
  };

  const handleNotebookFileChange = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    triggerNotebookCheck(file.name);
  };

  const handleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const RecognitionCtor =
      win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setTellText(DEMO_SPEECH_PHRASE);
      setTellSubmitted(false);
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = 'tr-TR';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript?.trim();
        setTellText(transcript || DEMO_SPEECH_PHRASE);
        setTellSubmitted(false);
      };
      recognition.onerror = () => {
        setIsListening(false);
        setTellText((prev) => prev || DEMO_SPEECH_PHRASE);
      };
      recognition.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setTellText(DEMO_SPEECH_PHRASE);
    }
  };

  const handleTellSubmit = () => {
    if (!tellText.trim()) return;
    setTellSubmitted(true);
  };

  const appendDigit = (digit: string) => {
    if (status === 'correct') return;
    if (answer.length >= 3) return;
    setAnswer((prev) => (prev === '0' ? digit : `${prev}${digit}`));
    if (status === 'wrong') setStatus('idle');
  };

  const handleBackspace = () => {
    if (status === 'correct') return;
    setAnswer((prev) => prev.slice(0, -1));
    if (status === 'wrong') setStatus('idle');
  };

  const handleClear = () => {
    if (status === 'correct') return;
    setAnswer('');
    if (status === 'wrong') setStatus('idle');
  };

  const handleCheck = () => {
    const trimmed = answer.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    const parsed = Number(trimmed);
    if (parsed === problem.correctAnswer) {
      setStatus('correct');
      stopSpeaking();
      setSpeakingTarget(null);
    } else {
      setStatus('wrong');
      setErrorCount((c) => c + 1);
    }
  };

  const warmError =
    problem.warmErrorMessages[
      Math.max(0, errorCount - 1) % problem.warmErrorMessages.length
    ];

  return (
    <section
      className={`mx-auto w-full px-2 animate-pop-in ${
        sidePanel !== 'none'
          ? 'max-w-6xl grid grid-cols-1 lg:grid-cols-[1.45fr_0.85fr] gap-5 items-start'
          : 'max-w-5xl'
      }`}
    >
      {/* Question Card: Horizontal 2-column desktop layout so Problem + Numpad fit in 100dvh */}
      <div className="clay-card focus-spotlight p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="inline-flex items-center rounded-full bg-[var(--accent-sky-soft)] border border-[var(--accent-sky)]/40 px-3.5 py-1 font-body text-xs sm:text-sm font-extrabold text-[var(--ink-primary)]">
            {problem.badge}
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

        <div className="mt-4 grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-5 items-start">
          {/* Left: Problem + Visual Fruit Equation + Notebook Tip + Feedback */}
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)] leading-tight">
              {problem.title}
            </h2>
            <p className="font-body mt-1.5 text-base sm:text-lg font-semibold text-[var(--ink-secondary)] leading-snug">
              {problem.instruction}
            </p>

            {/* Visual Math Equation Row */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 rounded-2xl bg-[var(--bg-surface-soft)] border-2 border-[var(--border-soft)] px-3 py-3.5">
              <div className="flex flex-col items-center rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-soft)] px-4 py-2 min-w-[88px] shadow-xs">
                <FruitIcon type={problem.leftGroup.icon} size={32} />
                <span className="font-display mt-0.5 text-2xl font-extrabold text-[var(--ink-primary)]">
                  {problem.leftGroup.count}
                </span>
                <span className="font-body text-[11px] font-bold uppercase tracking-wide text-[var(--ink-secondary)]">
                  {problem.leftGroup.label}
                </span>
              </div>

              <span
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-yellow-soft)] border-2 border-[var(--accent-yellow)] font-display text-2xl font-extrabold text-[var(--ink-primary)]"
                aria-label={problem.operator === '+' ? 'artı' : 'eksi'}
              >
                {problem.operator === '+' ? '+' : '–'}
              </span>

              <div className="flex flex-col items-center rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-soft)] px-4 py-2 min-w-[88px] shadow-xs">
                <FruitIcon type={problem.rightGroup.icon} size={32} />
                <span className="font-display mt-0.5 text-2xl font-extrabold text-[var(--ink-primary)]">
                  {problem.rightGroup.count}
                </span>
                <span className="font-body text-[11px] font-bold uppercase tracking-wide text-[var(--ink-secondary)]">
                  {problem.rightGroup.label}
                </span>
              </div>

              <span className="font-display text-2xl font-extrabold text-[var(--ink-secondary)]">
                =
              </span>

              <div
                className={`flex h-16 min-w-[66px] items-center justify-center rounded-2xl border-3 px-3 font-display text-3xl font-extrabold transition-colors ${
                  status === 'correct'
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)]'
                    : 'border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                }`}
              >
                {answer || '?'}
              </div>
            </div>

            {/* Notebook Reminder Ribbon */}
            <div
              className={`mt-4 flex items-center gap-2.5 rounded-2xl border-2 px-3.5 py-2.5 ${
                mode === 'focus'
                  ? 'border-[var(--accent-yellow-dark)] bg-[var(--accent-yellow-soft)] shadow-xs'
                  : 'border-[var(--accent-yellow)]/70 bg-[var(--accent-yellow-soft)]/70'
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--accent-yellow)]">
                <Pencil className="h-4 w-4" />
              </span>
              <p className="font-body text-xs sm:text-sm font-bold text-[var(--ink-primary)] leading-snug">
                {problem.notebookTip}
              </p>
            </div>

            {/* Warm Error Feedback (no harsh red X) */}
            {status === 'wrong' && (
              <div
                role="status"
                className="mt-3.5 flex items-center gap-3 rounded-2xl border-2 border-[var(--accent-peach)] bg-[var(--accent-peach-soft)] px-4 py-3 animate-pop-in"
              >
                <TurtleMascot mood="encouraging" size="sm" />
                <p className="flex-1 font-body text-sm font-bold text-[var(--ink-primary)]">
                  {warmError}
                </p>
                {sidePanel !== 'hint' && (
                  <TactileButton
                    variant="hint"
                    size="sm"
                    onClick={handleOpenHint}
                    icon={<Lightbulb className="h-4 w-4" />}
                  >
                    İpucu Al
                  </TactileButton>
                )}
              </div>
            )}

            {/* Celebration Banner on Correct Answer */}
            {status === 'correct' && (
              <div
                role="status"
                className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] px-4 py-3 animate-pop-in"
              >
                <div className="flex items-center gap-2.5">
                  <TurtleMascot mood="excited" size="sm" />
                  <div>
                    <p className="font-display text-lg font-extrabold text-[var(--brand-primary-dark)] flex items-center gap-1.5">
                      <CheckCircle2 className="h-5 w-5 shrink-0" />
                      Harika! Defterindeki cevap doğru!
                    </p>
                    <p className="font-body text-xs font-bold text-[var(--ink-primary)]">
                      Adım adım harika bir çözüm yaptın.
                    </p>
                  </div>
                </div>

                <TactileButton
                  variant="primary"
                  size="md"
                  onClick={() => {
                    stopSpeaking();
                    onComplete();
                  }}
                  icon={<ArrowRight className="h-5 w-5" />}
                >
                  Sıradaki Göreve Geç
                </TactileButton>
              </div>
            )}
          </div>

          {/* Right: Answer Input + Compact Tactile Number Pad + Actions */}
          <div className="rounded-3xl border-2 border-[var(--border-soft)] bg-[var(--bg-notebook)] p-4">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor={`math-answer-${problem.id}`}
                className="font-body text-sm sm:text-base font-extrabold text-[var(--ink-primary)]"
              >
                Defterindeki sayı:
              </label>

              <input
                ref={inputRef}
                id={`math-answer-${problem.id}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={3}
                value={answer}
                disabled={status === 'correct'}
                placeholder="?"
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 3);
                  setAnswer(digits);
                  if (status === 'wrong') setStatus('idle');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCheck();
                  }
                }}
                className="h-12 w-28 rounded-2xl border-3 border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-center font-display text-2xl font-extrabold text-[var(--ink-primary)] focus:border-solid focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            {/* Tactile 0-9 Number Pad */}
            <div
              className="mt-3 grid grid-cols-3 gap-2"
              role="group"
              aria-label="Sayı tuş takımı"
            >
              {PAD_DIGITS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={status === 'correct'}
                  onClick={() => appendDigit(digit)}
                  className="clay-btn h-11 rounded-xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface)] font-display text-xl font-extrabold text-[var(--ink-primary)] shadow-[0_3px_0_var(--border-soft)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                disabled={status === 'correct' || !answer}
                onClick={handleClear}
                className="clay-btn flex h-11 items-center justify-center gap-1 rounded-xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface-soft)] font-body text-xs sm:text-sm font-extrabold text-[var(--ink-secondary)] shadow-[0_3px_0_var(--border-soft)] disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Temizle
              </button>

              <button
                type="button"
                disabled={status === 'correct'}
                onClick={() => appendDigit('0')}
                className="clay-btn h-11 rounded-xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface)] font-display text-xl font-extrabold text-[var(--ink-primary)] shadow-[0_3px_0_var(--border-soft)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
              >
                0
              </button>

              <button
                type="button"
                disabled={status === 'correct' || !answer}
                onClick={handleBackspace}
                aria-label="Sil"
                className="clay-btn flex h-11 items-center justify-center gap-1 rounded-xl border-2 border-[var(--border-soft)] bg-[var(--accent-peach-soft)] font-body text-xs sm:text-sm font-extrabold text-[var(--ink-primary)] shadow-[0_3px_0_var(--border-soft)] disabled:opacity-45"
              >
                <Delete className="h-3.5 w-3.5" />
                Sil
              </button>
            </div>

            {status !== 'correct' && (
              <div className="mt-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <TactileButton
                    variant="hint"
                    size="sm"
                    onClick={handleOpenHint}
                    icon={<Lightbulb className="h-4 w-4" />}
                  >
                    {sidePanel === 'hint' ? 'İpucu Açık' : 'İpucu iste'}
                  </TactileButton>

                  <TactileButton
                    variant="primary"
                    size="md"
                    onClick={handleCheck}
                    disabled={!answer}
                    className="flex-1 min-w-[140px]"
                  >
                    Kontrol et
                  </TactileButton>
                </div>

                {/* Compact 2-button helper strip */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSidePanel((prev) =>
                        prev === 'notebook' ? 'none' : 'notebook',
                      )
                    }
                    className={`clay-btn flex items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-2 font-body text-xs font-extrabold transition-colors cursor-pointer ${
                      sidePanel === 'notebook'
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)]'
                        : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface-soft)]'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5 shrink-0" />
                    <span>Defterimi göster</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSidePanel((prev) =>
                        prev === 'tell' ? 'none' : 'tell',
                      )
                    }
                    className={`clay-btn flex items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-2 font-body text-xs font-extrabold transition-colors cursor-pointer ${
                      sidePanel === 'tell'
                        ? 'border-[var(--accent-yellow-dark)] bg-[var(--accent-yellow-soft)] text-[var(--ink-primary)]'
                        : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface-soft)]'
                    }`}
                  >
                    <Mic className="h-3.5 w-3.5 shrink-0" />
                    <span>Adım’a anlat</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Side-by-Side Context-Preserving Hint Panel */}
      {sidePanel === 'hint' && (
        <aside
          aria-label="Adım İpucu Paneli"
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
            <p className="font-body text-lg font-bold text-[var(--ink-primary)] leading-relaxed">
              {problem.hints[hintStep - 1]}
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
              onClick={closeSidePanel}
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

      {/* Side-by-Side Defterimi Göster Panel */}
      {sidePanel === 'notebook' && (
        <aside
          aria-label="Defterimi Göster Paneli"
          className="clay-card-soft p-5 animate-pop-in border-[var(--brand-primary)]/45 bg-[var(--brand-primary-soft)]/35 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <TurtleMascot mood="thinking" size="sm" />
              <div>
                <p className="font-display text-lg font-extrabold text-[var(--ink-primary)]">
                  Defterimi göster
                </p>
                <p className="font-body text-xs font-bold text-[var(--ink-secondary)]">
                  Adım adım el yazını kontrol edelim
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeSidePanel}
              aria-label="Paneli kapat"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <input
            ref={notebookInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => handleNotebookFileChange(e.target.files?.[0])}
          />

          <div className="flex flex-col gap-2">
            <TactileButton
              variant="secondary"
              size="sm"
              onClick={() => notebookInputRef.current?.click()}
              icon={<Upload className="h-4 w-4" />}
              className="w-full"
            >
              Defter fotoğrafı seç
            </TactileButton>

            <TactileButton
              variant="hint"
              size="sm"
              onClick={() =>
                triggerNotebookCheck(DEMO_NOTEBOOK_CHECK.sampleLabel)
              }
              icon={<Sparkles className="h-4 w-4" />}
              className="w-full"
            >
              Örnek Defterle Dene
            </TactileButton>
          </div>

          {notebookStatus === 'checking' && (
            <div className="rounded-2xl border-2 border-[var(--accent-lavender)]/35 bg-[var(--bg-surface)] p-3.5 flex items-center gap-3 animate-pop-in">
              <div className="h-6 w-6 rounded-full border-[3px] border-[var(--accent-lavender)] border-t-transparent animate-spin shrink-0" />
              <div className="min-w-0">
                <p className="font-body text-sm font-extrabold text-[var(--ink-primary)]">
                  Defterindeki adımlara bakıyorum...
                </p>
                {notebookLabel && (
                  <p className="font-body text-xs font-semibold text-[var(--ink-secondary)] truncate">
                    {notebookLabel}
                  </p>
                )}
              </div>
            </div>
          )}

          {notebookStatus === 'done' && (
            <div className="rounded-2xl border-2 border-[var(--brand-primary)]/40 bg-[var(--bg-surface)] p-4 space-y-3 animate-pop-in">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary-soft)] px-2.5 py-0.5 font-body text-[11px] font-extrabold text-[var(--brand-primary-dark)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {DEMO_NOTEBOOK_CHECK.badge}
              </span>

              <p className="font-body text-sm sm:text-base font-bold text-[var(--ink-primary)] leading-relaxed">
                {DEMO_NOTEBOOK_CHECK.socraticQuestion}
              </p>

              <TactileButton
                variant="audio"
                size="sm"
                onClick={handleSpeakNotebook}
                icon={<Volume2 className="h-4 w-4" />}
                aria-pressed={speakingTarget === 'notebook'}
              >
                {speakingTarget === 'notebook' ? 'Durdur' : 'Sesli Oku'}
              </TactileButton>
            </div>
          )}
        </aside>
      )}

      {/* Side-by-Side Adım'a Anlat Panel */}
      {sidePanel === 'tell' && (
        <aside
          aria-label="Adım’a Anlat Paneli"
          className="clay-card-soft p-5 animate-pop-in border-[var(--accent-yellow)] bg-[var(--accent-yellow-soft)]/50 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <TurtleMascot mood="happy" size="sm" />
              <div>
                <p className="font-display text-lg font-extrabold text-[var(--ink-primary)]">
                  Adım’a anlat
                </p>
                <p className="font-body text-xs font-bold text-[var(--ink-secondary)]">
                  Nasıl düşündüğünü paylaş
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeSidePanel}
              aria-label="Paneli kapat"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <textarea
            rows={2}
            value={tellText}
            onChange={(e) => {
              setTellText(e.target.value);
              if (tellSubmitted) setTellSubmitted(false);
            }}
            placeholder="Nasıl düşündüğünü yaz ya da konuş..."
            className="w-full resize-none rounded-2xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface)] p-3 font-body text-sm font-semibold text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/70 focus:border-[var(--brand-primary)] focus:outline-none"
          />

          <div className="flex items-center gap-2">
            <TactileButton
              variant="secondary"
              size="sm"
              onClick={handleVoiceInput}
              icon={<Mic className="h-4 w-4" />}
            >
              {isListening ? 'Dinliyor...' : 'Konuş'}
            </TactileButton>

            <TactileButton
              variant="primary"
              size="sm"
              onClick={handleTellSubmit}
              disabled={!tellText.trim()}
              icon={<Send className="h-4 w-4" />}
              className="flex-1"
            >
              Gönder
            </TactileButton>
          </div>

          {tellSubmitted && (
            <div className="rounded-2xl border-2 border-[var(--accent-yellow)] bg-[var(--bg-surface)] p-4 space-y-3 animate-pop-in">
              <p className="font-body text-sm sm:text-base font-bold text-[var(--ink-primary)] leading-relaxed">
                {DEMO_TELL_ADIM_RESPONSE}
              </p>

              <TactileButton
                variant="audio"
                size="sm"
                onClick={handleSpeakTellResponse}
                icon={<Volume2 className="h-4 w-4" />}
                aria-pressed={speakingTarget === 'tell'}
              >
                {speakingTarget === 'tell' ? 'Durdur' : 'Sesli Oku'}
              </TactileButton>
            </div>
          )}
        </aside>
      )}
    </section>
  );
}

export default MathCard;
