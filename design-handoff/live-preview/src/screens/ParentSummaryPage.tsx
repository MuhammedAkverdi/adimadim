import React from 'react';
import {
  Clock,
  Coffee,
  Lightbulb,
  Sparkles,
  Sun,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { TurtleMascot } from '../components/TurtleMascot';
import type {
  FocusBlock,
  ParentInsight,
  RecentSessionItem,
  SessionStats,
  StudyMode,
} from '../types';

export interface ParentSummaryPageProps {
  mode: StudyMode;
  onToggleMode: () => void;
  childName: string;
  stats: SessionStats;
  focusBlocks: FocusBlock[];
  insight: ParentInsight;
  recentSessions: RecentSessionItem[];
  onOpenParent: () => void;
  onOpenChild: () => void;
}

export const ParentSummaryPage: React.FC<ParentSummaryPageProps> = ({
  mode,
  onToggleMode,
  childName,
  stats,
  focusBlocks,
  insight,
  recentSessions,
  onOpenParent,
  onOpenChild,
}) => {
  const isFocus = mode === 'focus';
  const maxMinutes = Math.max(...focusBlocks.map((b) => b.minutes), 5);

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col justify-between px-4 sm:px-6 lg:px-10 py-3.5 max-w-6xl mx-auto">
      {/* Compact Top Bar */}
      <header className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <TurtleMascot mood="happy" size="sm" />
          <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            AdımAdım
          </span>
          <span
            className="px-2.5 py-0.5 rounded-full text-xs font-extrabold border"
            style={{
              backgroundColor: 'var(--accent-lavender-soft)',
              borderColor: 'var(--border-soft)',
              color: 'var(--accent-lavender)',
            }}
          >
            Veli Özeti
          </span>
        </div>

        <nav className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenParent}
            className="clay-btn px-3 py-1.5 rounded-full text-sm font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[var(--bg-surface)] border-2 border-[var(--border-soft)]"
          >
            Veli Paneli
          </button>
          <button
            type="button"
            onClick={onOpenChild}
            className="clay-btn px-3 py-1.5 rounded-full text-sm font-bold text-[var(--brand-primary-dark)] bg-[var(--brand-primary-soft)] border-2 border-[var(--border-soft)]"
          >
            Çocuk Ekranı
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

      {/* Main 2-Column Grid */}
      <main className="flex-1 min-h-0 flex items-center py-2">
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* Left Column: Session Summary & Focus Blocks */}
          <section className="clay-card focus-spotlight p-5 space-y-3.5 flex flex-col justify-between">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--ink-primary)] leading-tight">
                    Son çalışma
                  </h1>
                  <p className="font-body text-xs text-[var(--ink-secondary)]">
                    {childName} için akşam oturum özeti
                  </p>
                </div>
                <span
                  className="px-3 py-1 rounded-full text-xs font-extrabold"
                  style={{
                    backgroundColor: 'var(--accent-sky-soft)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  Matematik · Bugün 19:14
                </span>
              </div>

              {/* 3 Colored Summary Lines */}
              <div className="space-y-2">
                <div
                  className="rounded-2xl px-3.5 py-2.5 flex items-center gap-3"
                  style={{ backgroundColor: 'var(--brand-primary-soft)' }}
                >
                  <CheckCircle2 className="w-5 h-5 text-[var(--brand-primary-dark)] shrink-0" />
                  <span className="font-body text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                    {stats.tasksCompleted} / {stats.totalTasks} görev tamamlandı ·{' '}
                    {stats.elapsedMinutes} dakika sakin odak
                  </span>
                </div>

                <div
                  className="rounded-2xl px-3.5 py-2.5 flex items-center gap-3"
                  style={{ backgroundColor: 'var(--accent-yellow-soft)' }}
                >
                  <Lightbulb className="w-5 h-5 text-[var(--accent-yellow-dark)] shrink-0" />
                  <span className="font-body text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                    {stats.hintsUsed} Sokratik ipucu kullanıldı · Cevap Kalkanı 0
                    sızıntı
                  </span>
                </div>

                <div
                  className="rounded-2xl px-3.5 py-2.5 flex items-center gap-3"
                  style={{ backgroundColor: 'var(--accent-lavender-soft)' }}
                >
                  <Coffee className="w-5 h-5 text-[var(--accent-lavender)] shrink-0" />
                  <span className="font-body text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                    {stats.breaksTaken} nefes molası alındı · Kendi hızında
                    ilerledi
                  </span>
                </div>
              </div>
            </div>

            {/* Compact Focus Blocks Bar Chart */}
            <div className="rounded-2xl bg-[var(--bg-surface-soft)] border-2 border-[var(--border-soft)] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-[var(--ink-primary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--brand-primary-dark)]" />
                  Odak blokları (dakika)
                </span>
                <div className="flex items-center gap-3 text-[11px] font-bold text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--brand-primary)]" />
                    Odak
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-lavender)]" />
                    Mola
                  </span>
                </div>
              </div>

              <div className="h-24 flex items-end justify-between gap-2 pt-2">
                {focusBlocks.map((block, idx) => {
                  const heightPct = Math.max(
                    22,
                    Math.round((block.minutes / maxMinutes) * 100)
                  );
                  const isBreak = block.type === 'break';
                  return (
                    <div
                      key={`${block.label}-${idx}`}
                      className="flex-1 h-full flex flex-col items-center justify-end gap-1"
                    >
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className="w-full rounded-t-xl transition-all"
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: isBreak
                              ? 'var(--accent-lavender)'
                              : 'var(--brand-primary)',
                            opacity: isBreak ? 0.78 : 1,
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-extrabold text-[var(--ink-secondary)]">
                        {block.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Right Column: Adım'ın Notu + Recent Sessions */}
          <section className="clay-card focus-spotlight p-5 space-y-3.5 flex flex-col justify-between">
            {/* Adım'ın Notu AI Insight Block */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TurtleMascot size="sm" mood="happy" />
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--ink-primary)]">
                    Adım’ın Notu
                  </h2>
                </div>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold"
                  style={{
                    backgroundColor: 'var(--accent-lavender-soft)',
                    color: 'var(--accent-lavender)',
                  }}
                >
                  AI İçgörü
                </span>
              </div>

              <div className="space-y-2">
                <div className="rounded-2xl bg-[var(--brand-primary-soft)] px-3.5 py-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--brand-primary-dark)]">
                    Güçlü yan
                  </div>
                  <p className="font-body text-xs text-[var(--ink-primary)] leading-snug mt-0.5">
                    {insight.gucluYan}
                  </p>
                </div>

                <div className="rounded-2xl bg-[var(--accent-peach-soft)] px-3.5 py-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-primary)]">
                    Zorlanılan konu
                  </div>
                  <p className="font-body text-xs text-[var(--ink-primary)] leading-snug mt-0.5">
                    {insight.zorlanilanKonu}
                  </p>
                </div>

                <div className="rounded-2xl bg-[var(--accent-yellow-soft)] px-3.5 py-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-yellow-dark)]">
                    Yarın 5 dk oyun önerisi
                  </div>
                  <p className="font-body text-xs text-[var(--ink-primary)] leading-snug mt-0.5">
                    {insight.yarinOyunOnerisi}
                  </p>
                </div>
              </div>
            </div>

            {/* Compact Recent Sessions List */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--ink-primary)]">
                <BookOpen className="w-3.5 h-3.5 text-[var(--accent-sky)]" />
                <span>Son çalışmalar</span>
              </div>
              <div className="divide-y divide-[var(--border-soft)] rounded-2xl bg-[var(--bg-surface-soft)] border-2 border-[var(--border-soft)] px-3">
                {recentSessions.map((item) => (
                  <div
                    key={item.id}
                    className="py-1.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-extrabold text-[var(--ink-primary)]">
                        {item.subject}
                      </span>
                      <span className="text-[var(--ink-secondary)] truncate">
                        {item.dateLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.note && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-surface)] text-[var(--ink-secondary)]">
                          {item.note}
                        </span>
                      )}
                      <span className="font-extrabold text-[var(--brand-primary-dark)]">
                        {item.scoreLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Medical Disclaimer Footer */}
            <p className="text-[11px] font-semibold text-[var(--ink-secondary)] text-center pt-0.5">
              AdımAdım bir eğitim destek aracıdır; tıbbi teşhis koymaz, tedavi
              etmez.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};
