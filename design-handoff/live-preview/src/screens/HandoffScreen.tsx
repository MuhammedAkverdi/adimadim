import { ArrowLeft, Play, Sparkles } from 'lucide-react';
import { TactileButton } from '../components/TactileButton';
import { TurtleMascot } from '../components/TurtleMascot';
import type { StudyMode } from '../types';

export interface HandoffScreenProps {
  childName: string;
  totalTasks: number;
  mode: StudyMode;
  onHandToChild: () => void;
  onBackToParent: () => void;
}

export function HandoffScreen({
  childName,
  totalTasks,
  mode,
  onHandToChild,
  onBackToParent,
}: HandoffScreenProps) {
  const isFocusMode = mode === 'focus';

  return (
    <div className="w-full max-w-xl mx-auto px-2 animate-pop-in">
      <div className="clay-card focus-spotlight p-6 sm:p-8 text-center space-y-5">
        <div className="flex justify-center">
          <TurtleMascot mood="happy" size="lg" className="animate-float-gentle" />
        </div>

        <div className="space-y-3">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] leading-snug">
            Harika! Ödev {totalTasks} küçük adıma bölündü.
          </h1>

          <div className="flex justify-center">
            <span
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold border ${
                isFocusMode
                  ? 'bg-[var(--accent-lavender-soft)] text-[#5742B8] border-[var(--accent-lavender)]/35'
                  : 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)] border-[var(--brand-primary)]/25'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              {isFocusMode ? 'Odak / DEHB Modu Açık' : 'Standart Mod'}
            </span>
          </div>

          <p className="text-base sm:text-lg font-bold text-[var(--ink-secondary)] pt-1">
            Şimdi cihazı {childName}&apos;e verebilirsin.
          </p>
        </div>

        <div className="pt-2 space-y-3">
          <TactileButton
            type="button"
            variant="primary"
            size="lg"
            onClick={onHandToChild}
            icon={<Play className="w-5 h-5 fill-current" />}
            className="w-full"
          >
            {childName} Hazır, Başlayalım!
          </TactileButton>

          <div>
            <button
              type="button"
              onClick={onBackToParent}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] py-2 px-3 rounded-xl transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Veli Paneline Dön
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HandoffScreen;
