import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Eye, Sparkles, Sun } from 'lucide-react';
import { FitViewport } from './components/FitViewport';
import { StoryBackdrop } from './components/StoryBackdrop';
import { TopBar } from './components/TopBar';
import {
  CHILD_PROFILE,
  DEFAULT_FOCUS_BLOCKS,
  DEFAULT_SESSION_STATS,
  DEMO_EXTRACTED_HOMEWORK,
  DEMO_PARENT_INSIGHT,
  DEMO_RECENT_SESSIONS,
  MATH_PROBLEM_1,
  MATH_PROBLEM_2,
  READING_PASSAGE,
  TURKISH_QUESTION,
} from './data/demoHomework';
import { Celebration } from './screens/Celebration';
import { ChildWelcome } from './screens/ChildWelcome';
import { HandoffScreen } from './screens/HandoffScreen';
import { LandingPage } from './screens/LandingPage';
import { MathCard } from './screens/MathCard';
import { MovementBreak } from './screens/MovementBreak';
import { ParentPanel } from './screens/ParentPanel';
import { ParentSummaryPage } from './screens/ParentSummaryPage';
import { PricingPage } from './screens/PricingPage';
import { ReadingCard } from './screens/ReadingCard';
import { TurkishQuestionCard } from './screens/TurkishQuestionCard';
import type { ScreenId, SessionStats, StudyMode } from './types';

interface DockItem {
  id: string;
  label: string;
  screen: ScreenId;
  hintDemo?: boolean;
}

const DOCK_ITEMS: DockItem[] = [
  { id: 'landing', label: 'Tanıtım', screen: 'landing' },
  { id: 'pricing', label: 'Fiyatlar', screen: 'pricing' },
  { id: 'parent', label: 'Veli Paneli', screen: 'parent' },
  { id: 'summary', label: 'Veli Özeti', screen: 'summary' },
  { id: 'handoff', label: 'Teslim', screen: 'handoff' },
  { id: 'welcome', label: 'Karşılama', screen: 'welcome' },
  { id: 'math1', label: 'Matematik', screen: 'math1', hintDemo: false },
  { id: 'math1-hint', label: 'Matematik + İpucu', screen: 'math1', hintDemo: true },
  { id: 'reading', label: 'Türkçe Okuma', screen: 'reading' },
  { id: 'break', label: 'Hareket Molası', screen: 'break' },
  { id: 'turkish_q', label: 'Türkçe Soru', screen: 'turkish_q' },
  { id: 'math2', label: 'Matematik 2', screen: 'math2', hintDemo: false },
  { id: 'celebration', label: 'Kutlama', screen: 'celebration' },
];

const TASK_NUMBER_BY_SCREEN: Record<ScreenId, number> = {
  landing: 1,
  pricing: 1,
  parent: 1,
  summary: 4,
  handoff: 1,
  welcome: 1,
  math1: 1,
  reading: 2,
  break: 2,
  turkish_q: 3,
  math2: 4,
  celebration: 4,
};

const TIMER_BY_SCREEN: Partial<Record<ScreenId, number>> = {
  math1: 82,
  reading: 46,
  turkish_q: 60,
  math2: 34,
};

export function App() {
  const [mode, setMode] = useState<StudyMode>('standard');
  const [screen, setScreen] = useState<ScreenId>('landing');
  const [showMathHintDemo, setShowMathHintDemo] = useState(false);
  const [mathKeySeed, setMathKeySeed] = useState(0);

  const [sessionStats, setSessionStats] = useState<SessionStats>(DEFAULT_SESSION_STATS);
  const [liveHints, setLiveHints] = useState(0);
  const [liveBreaks, setLiveBreaks] = useState(0);
  const [liveCompleted, setLiveCompleted] = useState(0);
  const [sessionStartMs, setSessionStartMs] = useState<number>(() => Date.now());
  const [hasCompletedSession, setHasCompletedSession] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(true);

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);

  const toggleMode = () => {
    setMode((prev) => (prev === 'focus' ? 'standard' : 'focus'));
  };

  const resetLiveSession = (targetScreen: ScreenId) => {
    setLiveHints(0);
    setLiveBreaks(0);
    setLiveCompleted(0);
    setSessionStartMs(Date.now());
    setShowMathHintDemo(false);
    setMathKeySeed((s) => s + 1);
    setScreen(targetScreen);
  };

  const handleHintUsed = () => {
    setLiveHints((h) => h + 1);
  };

  const handleFinishAllTasks = () => {
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - sessionStartMs) / 60000)
    );
    setSessionStats({
      tasksCompleted: 4,
      totalTasks: 4,
      hintsUsed: Math.max(liveHints, 1),
      breaksTaken: liveBreaks > 0 ? liveBreaks : mode === 'focus' ? 1 : 0,
      elapsedMinutes: Math.max(elapsed, 4),
      hadMathNoteSuccess: true,
    });
    setHasCompletedSession(true);
    setScreen('celebration');
  };

  const handleDockJump = (item: DockItem) => {
    setShowMathHintDemo(Boolean(item.hintDemo));
    if (item.screen === 'math1' || item.screen === 'math2') {
      setMathKeySeed((s) => s + 1);
    }
    setScreen(item.screen);
  };

  const isChildTopBarVisible =
    screen !== 'landing' &&
    screen !== 'pricing' &&
    screen !== 'parent' &&
    screen !== 'summary' &&
    screen !== 'handoff';

  const isActiveTaskScreen =
    screen === 'math1' ||
    screen === 'reading' ||
    screen === 'turkish_q' ||
    screen === 'math2';

  const backdropVariant =
    screen === 'break'
      ? 'sky'
      : screen === 'celebration'
        ? 'celebration'
        : 'meadow';

  const currentTask = TASK_NUMBER_BY_SCREEN[screen];
  const timerProgress = TIMER_BY_SCREEN[screen] ?? 72;

  const progressLabel =
    screen === 'celebration'
      ? 'Hepsi tamam!'
      : screen === 'break'
        ? '2 görev bitti!'
        : `Görev ${currentTask} / 4`;

  const activeStatsForCelebration: SessionStats = hasCompletedSession
    ? sessionStats
    : {
        tasksCompleted: Math.max(liveCompleted, 4),
        totalTasks: 4,
        hintsUsed: liveHints > 0 ? liveHints : 2,
        breaksTaken: liveBreaks > 0 ? liveBreaks : 1,
        elapsedMinutes: 14,
        hadMathNoteSuccess: true,
      };

  const activeDockLabel =
    DOCK_ITEMS.find(
      (i) => i.screen === screen && Boolean(i.hintDemo) === showMathHintDemo
    )?.label ?? screen;

  return (
    <div
      data-mode={mode}
      className="relative h-[100dvh] w-screen overflow-hidden flex flex-col bg-[var(--bg-page)] text-[var(--ink-primary)]"
    >
      <StoryBackdrop mode={mode} variant={backdropVariant} />

      <div className="relative z-10 flex h-full min-h-0 flex-col">
        {isChildTopBarVisible && (
          <TopBar
            mode={mode}
            onToggleMode={toggleMode}
            currentTask={currentTask}
            totalTasks={4}
            progressLabel={progressLabel}
            showProgress={screen !== 'welcome'}
            showTimer={mode === 'focus' && isActiveTaskScreen}
            timerProgress={timerProgress}
            onBreakClick={() => setScreen('break')}
            onOpenParent={() => setScreen('parent')}
            onGoHome={() => setScreen('landing')}
          />
        )}

        <main className="flex-1 min-h-0 w-full flex overflow-hidden">
          <FitViewport>
            {screen === 'landing' && (
              <LandingPage
                mode={mode}
                onToggleMode={toggleMode}
                onTryNow={() => setScreen('parent')}
                onOpenPricing={() => setScreen('pricing')}
                onOpenParent={() => setScreen('parent')}
              />
            )}

            {screen === 'pricing' && (
              <PricingPage
                mode={mode}
                onToggleMode={toggleMode}
                onGoHome={() => setScreen('landing')}
                onOpenParent={() => setScreen('parent')}
              />
            )}

            {screen === 'parent' && (
              <ParentPanel
                mode={mode}
                onChangeMode={setMode}
                homework={DEMO_EXTRACTED_HOMEWORK}
                sessionStats={sessionStats}
                focusBlocks={DEFAULT_FOCUS_BLOCKS}
                hasCompletedSession={hasCompletedSession}
                onStartHomework={() => setScreen('handoff')}
                onJumpToChild={() => resetLiveSession('welcome')}
                onOpenPricing={() => setScreen('pricing')}
                onOpenSummary={() => setScreen('summary')}
              />
            )}

            {screen === 'summary' && (
              <ParentSummaryPage
                mode={mode}
                onToggleMode={toggleMode}
                childName={CHILD_PROFILE.name}
                stats={activeStatsForCelebration}
                focusBlocks={DEFAULT_FOCUS_BLOCKS}
                insight={DEMO_PARENT_INSIGHT}
                recentSessions={DEMO_RECENT_SESSIONS}
                onOpenParent={() => setScreen('parent')}
                onOpenChild={() => resetLiveSession('welcome')}
              />
            )}

            {screen === 'handoff' && (
              <HandoffScreen
                childName={CHILD_PROFILE.name}
                totalTasks={DEMO_EXTRACTED_HOMEWORK.tasks.length}
                mode={mode}
                onHandToChild={() => resetLiveSession('welcome')}
                onBackToParent={() => setScreen('parent')}
              />
            )}

            {screen === 'welcome' && (
              <ChildWelcome
                childName={CHILD_PROFILE.name}
                totalTasks={4}
                mode={mode}
                onStart={() => {
                  setShowMathHintDemo(false);
                  setMathKeySeed((s) => s + 1);
                  setScreen('math1');
                }}
              />
            )}

            {screen === 'math1' && (
              <MathCard
                key={`math1-${mathKeySeed}-${showMathHintDemo ? 'hint' : 'clean'}`}
                problem={MATH_PROBLEM_1}
                mode={mode}
                initialShowHint={showMathHintDemo}
                onHintUsed={handleHintUsed}
                onComplete={() => {
                  setLiveCompleted((c) => Math.max(c, 1));
                  setScreen('reading');
                }}
              />
            )}

            {screen === 'reading' && (
              <ReadingCard
                passage={READING_PASSAGE}
                mode={mode}
                onComplete={() => {
                  setLiveCompleted((c) => Math.max(c, 2));
                  setScreen(mode === 'focus' ? 'break' : 'turkish_q');
                }}
              />
            )}

            {screen === 'break' && (
              <MovementBreak
                mode={mode}
                onComplete={() => {
                  setLiveBreaks((b) => b + 1);
                  setScreen('turkish_q');
                }}
              />
            )}

            {screen === 'turkish_q' && (
              <TurkishQuestionCard
                question={TURKISH_QUESTION}
                mode={mode}
                onHintUsed={handleHintUsed}
                onComplete={() => {
                  setLiveCompleted((c) => Math.max(c, 3));
                  setShowMathHintDemo(false);
                  setMathKeySeed((s) => s + 1);
                  setScreen('math2');
                }}
              />
            )}

            {screen === 'math2' && (
              <MathCard
                key={`math2-${mathKeySeed}`}
                problem={MATH_PROBLEM_2}
                mode={mode}
                initialShowHint={false}
                onHintUsed={handleHintUsed}
                onComplete={() => {
                  setLiveCompleted(4);
                  handleFinishAllTasks();
                }}
              />
            )}

            {screen === 'celebration' && (
              <Celebration
                childName={CHILD_PROFILE.name}
                stats={activeStatsForCelebration}
                onViewParent={() => setScreen('summary')}
                onRestart={() => resetLiveSession('welcome')}
              />
            )}
          </FitViewport>
        </main>
      </div>

      {/* Collapsible Designer & Jury Live Preview Switcher */}
      <div
        className={`fixed bottom-3 z-40 max-w-[96vw] ${
          dockCollapsed ? 'right-4' : 'left-1/2 -translate-x-1/2'
        }`}
      >
        {dockCollapsed ? (
          <button
            type="button"
            onClick={() => setDockCollapsed(false)}
            className="clay-btn flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-4 py-2 text-xs font-extrabold text-[var(--ink-primary)] shadow-lg backdrop-blur"
          >
            <Eye className="h-3.5 w-3.5 text-[var(--brand-primary-dark)]" />
            <span>Ekran Gezgini ({activeDockLabel})</span>
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-2.5 py-2 shadow-xl backdrop-blur">
            <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
              <Eye className="h-3.5 w-3.5 text-[var(--brand-primary-dark)]" />
              Önizleme
            </span>

            {DOCK_ITEMS.map((item) => {
              const isActive =
                item.screen === screen &&
                (item.screen !== 'math1' || Boolean(item.hintDemo) === showMathHintDemo);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleDockJump(item)}
                  className={`clay-btn rounded-xl px-2.5 py-1 text-xs font-bold transition-colors ${
                    isActive
                      ? 'bg-[var(--brand-primary)] text-white shadow-sm'
                      : 'bg-[var(--bg-surface-soft)] text-[var(--ink-primary)] hover:bg-[var(--accent-yellow-soft)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            <div className="mx-1 h-4 w-px bg-[var(--border-soft)]" />

            <button
              type="button"
              onClick={toggleMode}
              className="clay-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-lavender)]/40 bg-[var(--accent-lavender-soft)] px-2.5 py-1 text-xs font-extrabold text-[var(--ink-primary)]"
              title="Odak (DEHB) ve Standart mod arasında geçiş yap"
            >
              {mode === 'focus' ? (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-lavender)]" />
                  <span>Odak (DEHB)</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-[var(--accent-yellow-dark)]" />
                  <span>Standart</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDockCollapsed(true)}
              aria-label="Önizleme çubuğunu küçült"
              className="clay-btn rounded-xl p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-soft)]"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
