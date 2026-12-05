import React from 'react';
import { Check, Star } from 'lucide-react';

export interface SteppingStonesProps {
  currentTask: number;
  totalTasks?: number;
  label?: string;
}

export const SteppingStones: React.FC<SteppingStonesProps> = ({
  currentTask,
  totalTasks = 4,
  label,
}) => {
  const safeTotal = Math.max(1, totalTasks);
  const steps = Array.from({ length: safeTotal }, (_, index) => index + 1);
  const displayLabel =
    label ?? `Görev ${Math.min(Math.max(currentTask, 1), safeTotal)} / ${safeTotal}`;

  return (
    <div
      className="inline-flex flex-col items-center gap-1.5"
      role="group"
      aria-label={displayLabel}
    >
      <div
        className="flex items-center gap-1.5 sm:gap-2 rounded-full border-2 px-3 py-1.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-soft)',
          boxShadow: '0 4px 0 var(--border-soft)',
        }}
      >
        {steps.map((step, idx) => {
          const isCompleted = step < currentTask;
          const isActive = step === currentTask;

          return (
            <React.Fragment key={step}>
              <div
                className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border-2 transition-all duration-300"
                style={
                  isCompleted
                    ? {
                        backgroundColor: 'var(--brand-primary)',
                        borderColor: 'var(--brand-primary-dark)',
                        color: '#FFFFFF',
                        boxShadow: '0 3px 0 var(--brand-primary-dark)',
                      }
                    : isActive
                      ? {
                          backgroundColor: 'var(--accent-yellow)',
                          borderColor: 'var(--accent-yellow-dark)',
                          color: 'var(--ink-primary)',
                          boxShadow:
                            '0 3px 0 var(--accent-yellow-dark), 0 0 0 4px var(--accent-yellow-soft)',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface-soft)',
                          borderColor: 'var(--border-soft)',
                          color: 'var(--ink-secondary)',
                        }
                }
                aria-current={isActive ? 'step' : undefined}
                title={`Görev ${step}`}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                ) : isActive ? (
                  <Star
                    className="h-4 w-4 fill-current stroke-[2.2]"
                    aria-hidden="true"
                  />
                ) : (
                  <span className="font-display text-xs font-bold">{step}</span>
                )}
              </div>

              {idx < steps.length - 1 && (
                <span
                  className="flex items-center gap-1"
                  aria-hidden="true"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full transition-colors duration-300"
                    style={{
                      backgroundColor:
                        step < currentTask ? 'var(--brand-primary)' : 'var(--border-strong)',
                    }}
                  />
                  <span
                    className="hidden sm:block h-1.5 w-1.5 rounded-full transition-colors duration-300"
                    style={{
                      backgroundColor:
                        step < currentTask ? 'var(--brand-primary)' : 'var(--border-soft)',
                    }}
                  />
                </span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <span
        className="font-display text-xs font-bold tracking-wide"
        style={{ color: 'var(--ink-secondary)' }}
      >
        {displayLabel}
      </span>
    </div>
  );
};
