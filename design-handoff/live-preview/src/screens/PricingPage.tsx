import React, { useState } from 'react';
import { Check, CheckCircle2, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { TurtleMascot } from '../components/TurtleMascot';
import { TactileButton } from '../components/TactileButton';
import { PRICING_PLANS } from '../data/demoHomework';
import type { PricingPlan, StudyMode } from '../types';

export interface PricingPageProps {
  mode: StudyMode;
  onToggleMode: () => void;
  onGoHome: () => void;
  onOpenParent: () => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({
  mode,
  onToggleMode,
  onGoHome,
  onOpenParent,
}) => {
  const [selectedPlan, setSelectedPlan] =
    useState<PricingPlan['id']>('ucretsiz');
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const isFocus = mode === 'focus';

  const handleSelectPlan = (plan: PricingPlan) => {
    setSelectedPlan(plan.id);
    setDemoNotice(
      `${plan.name} planı demo olarak aktif edildi — kart bilgisi alınmaz.`
    );
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col justify-between px-4 sm:px-6 lg:px-10 py-3.5 max-w-6xl mx-auto">
      {/* Compact Top Bar */}
      <header className="flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none"
        >
          <TurtleMascot mood="happy" size="sm" />
          <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            AdımAdım
          </span>
        </button>

        <nav className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onGoHome}
            className="clay-btn px-3 py-1.5 rounded-full text-sm font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[var(--bg-surface)] border-2 border-[var(--border-soft)]"
          >
            Ana sayfa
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

      {/* Main Content */}
      <main className="flex-1 min-h-0 flex flex-col justify-center gap-3.5 py-2">
        {/* Header */}
        <div className="text-center space-y-1.5">
          <div
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold border-2"
            style={{
              backgroundColor: 'var(--accent-yellow-soft)',
              borderColor: 'var(--border-soft)',
              color: 'var(--accent-yellow-dark)',
            }}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Demo sürüm — gerçek ödeme alınmaz</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--ink-primary)] leading-tight">
            Ailen için sade ve şeffaf planlar
          </h1>
          <p className="font-body text-xs sm:text-sm text-[var(--ink-secondary)] max-w-xl mx-auto">
            Evde sakin ödev rutini için ihtiyacına uygun planı seç; tüm planlarda
            Cevap Kalkanı ve cihazda gizlilik standarttır.
          </p>
        </div>

        {/* Interactive Demo Notice Banner */}
        {demoNotice && (
          <div
            className="animate-pop-in rounded-2xl border-2 px-4 py-2 flex flex-wrap items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--brand-primary-soft)',
              borderColor: 'var(--brand-primary)',
            }}
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[var(--brand-primary-dark)]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{demoNotice}</span>
            </div>
            <TactileButton
              variant="primary"
              size="sm"
              onClick={onOpenParent}
            >
              Veli paneline git
            </TactileButton>
          </div>
        )}

        {/* 3 Compact Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {PRICING_PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            const isHighlighted = Boolean(plan.highlighted);

            return (
              <div
                key={plan.id}
                className={`clay-card focus-spotlight p-4 sm:p-5 flex flex-col justify-between gap-3 ${
                  isHighlighted ? '!border-[var(--brand-primary)]' : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--ink-primary)]">
                      {plan.name}
                    </h2>
                    {plan.badge && (
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold"
                        style={{
                          backgroundColor: isHighlighted
                            ? 'var(--brand-primary)'
                            : 'var(--accent-lavender-soft)',
                          color: isHighlighted
                            ? '#FFFFFF'
                            : 'var(--accent-lavender)',
                        }}
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)] leading-none">
                      {plan.priceLabel}
                    </div>
                    <p className="font-body text-xs text-[var(--ink-secondary)] mt-1">
                      {plan.description}
                    </p>
                  </div>

                  <ul className="space-y-1.5 pt-1">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-xs sm:text-[13px] font-semibold text-[var(--ink-primary)] leading-snug"
                      >
                        <span
                          className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                          style={{
                            backgroundColor: 'var(--brand-primary-soft)',
                            color: 'var(--brand-primary-dark)',
                          }}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <TactileButton
                  variant={isHighlighted || isSelected ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => handleSelectPlan(plan)}
                  className="w-full justify-center"
                >
                  {isSelected ? 'Aktif (Demo)' : `${plan.name} planını seç`}
                </TactileButton>
              </div>
            );
          })}
        </div>
      </main>

      {/* Privacy Footer */}
      <footer className="shrink-0 pt-1">
        <div className="rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-soft)] px-4 py-2 text-center text-[11px] sm:text-xs font-bold text-[var(--ink-secondary)]">
          Demo sürüm — gerçek ödeme alınmaz. Fotoğraf sunucuda saklanmaz;
          çalışma verisi yalnız bu cihazda tutulur.
        </div>
      </footer>
    </div>
  );
};
