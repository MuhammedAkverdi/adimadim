import React, { useEffect, useRef, useState } from 'react';
import { Lock, Sparkles, Sun, X } from 'lucide-react';
import type { StudyMode } from '../types';
import { MeltingIceCream } from './MeltingIceCream';
import { SteppingStones } from './SteppingStones';
import { TactileButton } from './TactileButton';
import { TurtleMascot } from './TurtleMascot';

export interface TopBarProps {
  mode: StudyMode;
  onToggleMode: () => void;
  currentTask: number;
  totalTasks?: number;
  progressLabel?: string;
  showProgress?: boolean;
  showTimer?: boolean;
  timerProgress?: number;
  onBreakClick?: () => void;
  onOpenParent: () => void;
  onGoHome?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  onToggleMode,
  currentTask,
  totalTasks = 4,
  progressLabel,
  showProgress = false,
  showTimer = false,
  timerProgress = 75,
  onBreakClick,
  onOpenParent,
  onGoHome,
}) => {
  const [isParentGateOpen, setIsParentGateOpen] = useState(false);
  const [answerInput, setAnswerInput] = useState('');
  const [gateError, setGateError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isFocus = mode === 'focus';

  const openParentGate = () => {
    setAnswerInput('');
    setGateError('');
    setIsParentGateOpen(true);
  };

  const closeParentGate = () => {
    setIsParentGateOpen(false);
    setAnswerInput('');
    setGateError('');
  };

  useEffect(() => {
    if (!isParentGateOpen) return;

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeParentGate();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isParentGateOpen]);

  const handleVerifySubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (answerInput.trim() === '42') {
      closeParentGate();
      onOpenParent();
      return;
    }
    setGateError('Yanıt 42 olmalı. Tekrar dene veya demo bağlantısını kullan.');
  };

  const handleQuickDemoBypass = () => {
    closeParentGate();
    onOpenParent();
  };

  return (
    <>
      <header className="relative z-20 w-full shrink-0 px-3 pt-2.5 pb-1 sm:px-5 sm:pt-3">
        <div className="mx-auto flex max-w-6xl flex-wrap md:flex-nowrap items-center justify-between gap-2">
          {/* Left: Clickable AdımAdım Logo */}
          <button
            type="button"
            onClick={onGoHome}
            disabled={!onGoHome}
            aria-label={onGoHome ? 'AdımAdım ana sayfasına dön' : 'AdımAdım'}
            className={`clay-btn inline-flex shrink-0 items-center gap-2 rounded-2xl border-2 px-2.5 py-1 ${
              onGoHome ? 'cursor-pointer' : 'cursor-default'
            }`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-soft)',
              boxShadow: '0 4px 0 var(--border-soft)',
            }}
          >
            <TurtleMascot mood={isFocus ? 'encouraging' : 'happy'} size="sm" />
            <div className="flex flex-col items-start leading-none">
              <span
                className="font-display text-lg font-extrabold tracking-tight"
                style={{ color: 'var(--ink-primary)' }}
              >
                Adım<span style={{ color: 'var(--brand-primary)' }}>Adım</span>
              </span>
              <span
                className="hidden xl:block font-body text-[11px] font-bold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Minik Adımlar, Büyük Başarılar
              </span>
            </div>
          </button>

          {/* Center: Garden Stepping-Stone Progress */}
          {showProgress && (
            <div className="order-3 flex w-full justify-center md:order-2 md:w-auto md:shrink-0">
              <SteppingStones
                currentTask={currentTask}
                totalTasks={totalTasks}
                label={progressLabel}
              />
            </div>
          )}

          {/* Right: Mode Toggle + Ice-Cream Timer + Parent Gate */}
          <div className="order-2 flex shrink-0 items-center gap-2 md:order-3">
            {showTimer && (
              <MeltingIceCream
                progressPercent={timerProgress}
                mode={mode}
                onBreakClick={onBreakClick}
              />
            )}

            <button
              type="button"
              onClick={onToggleMode}
              aria-pressed={isFocus}
              title={
                isFocus
                  ? 'DEHB Odak Modu açık — Standart Moda geçmek için tıkla'
                  : 'Standart Mod açık — Dikkat dağıtıcıları azaltan Odak Moduna geç'
              }
              className="clay-btn font-display inline-flex min-h-[42px] items-center gap-2 rounded-2xl border-2 px-3.5 py-1.5 text-xs sm:text-sm font-bold"
              style={
                isFocus
                  ? {
                      backgroundColor: 'var(--accent-lavender-soft)',
                      borderColor: 'var(--accent-lavender)',
                      color: 'var(--ink-primary)',
                      boxShadow: '0 4px 0 var(--accent-lavender)',
                    }
                  : {
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--ink-primary)',
                      boxShadow: '0 4px 0 var(--border-soft)',
                    }
              }
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full"
                style={{
                  backgroundColor: isFocus
                    ? 'var(--accent-lavender)'
                    : 'var(--accent-yellow-soft)',
                  color: isFocus ? '#FFFFFF' : 'var(--accent-yellow-dark)',
                }}
              >
                {isFocus ? (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
              <span>{isFocus ? 'Odak Modu' : 'Standart Mod'}</span>
              {isFocus && (
                <span
                  className="hidden sm:inline-block rounded-full px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                  style={{ backgroundColor: 'var(--accent-lavender)' }}
                >
                  Açık
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openParentGate}
              aria-label="Veli paneline geç"
              title="Veli Paneli (yetişkin kilidi)"
              className="clay-btn font-display inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-xs sm:text-sm font-bold"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-secondary)',
                boxShadow: '0 4px 0 var(--border-soft)',
              }}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Veli</span>
            </button>
          </div>
        </div>
      </header>

      {/* Child-Proof Adult Gate Modal */}
      {isParentGateOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(43, 42, 76, 0.36)', backdropFilter: 'blur(4px)' }}
          onClick={closeParentGate}
          role="dialog"
          aria-modal="true"
          aria-labelledby="parent-gate-title"
        >
          <div
            className="clay-card animate-pop-in relative w-full max-w-sm p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeParentGate}
              aria-label="Kapat"
              className="clay-btn absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border-2"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-soft)',
                color: 'var(--ink-secondary)',
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="mb-4 flex items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2"
                style={{
                  backgroundColor: 'var(--accent-lavender-soft)',
                  borderColor: 'var(--accent-lavender)',
                  color: 'var(--accent-lavender)',
                }}
              >
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="parent-gate-title"
                  className="font-display text-lg font-extrabold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  Veli Doğrulaması
                </h2>
                <p
                  className="font-body text-xs font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Çocukların yanlışlıkla çıkmasını önler
                </p>
              </div>
            </div>

            <form onSubmit={handleVerifySubmit} className="space-y-4">
              <div
                className="clay-card-soft p-4 text-center"
              >
                <p
                  className="font-body text-sm font-bold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Devam etmek için işlemi yanıtla:
                </p>
                <p
                  className="font-display mt-1 text-2xl font-extrabold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  7 × 6 = ?
                </p>
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="numeric"
                  value={answerInput}
                  onChange={(event) => {
                    setAnswerInput(event.target.value);
                    if (gateError) setGateError('');
                  }}
                  placeholder="Yanıtını yaz"
                  aria-label="7 çarpı 6 sonucu"
                  className="font-display mt-3 w-full rounded-2xl border-2 px-4 py-2.5 text-center text-lg font-bold outline-none transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: gateError ? 'var(--accent-peach)' : 'var(--border-strong)',
                    color: 'var(--ink-primary)',
                  }}
                />
                {gateError && (
                  <p
                    className="font-body mt-2 text-xs font-bold"
                    style={{ color: '#C9543D' }}
                  >
                    {gateError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <TactileButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={closeParentGate}
                  className="flex-1"
                >
                  Vazgeç
                </TactileButton>
                <TactileButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="flex-1"
                >
                  Veli Paneline Dön
                </TactileButton>
              </div>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={handleQuickDemoBypass}
                  className="font-body cursor-pointer text-xs font-bold underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-80"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Demo için hızlı geç
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
