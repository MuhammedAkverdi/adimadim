import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  FileImage,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { TactileButton } from '../components/TactileButton';
import { TurtleMascot } from '../components/TurtleMascot';
import { ANSWER_SHIELD_SUMMARY } from '../data/demoHomework';
import type { ExtractedHomework, FocusBlock, SessionStats, StudyMode } from '../types';

export interface ParentPanelProps {
  mode: StudyMode;
  onChangeMode: (mode: StudyMode) => void;
  homework: ExtractedHomework;
  sessionStats: SessionStats;
  focusBlocks: FocusBlock[];
  hasCompletedSession: boolean;
  onStartHomework: () => void;
  onJumpToChild: () => void;
  onOpenPricing?: () => void;
  onOpenSummary?: () => void;
}

type ExtractionStatus = 'idle' | 'scanning' | 'ready';
type SubjectFilter = 'Otomatik' | 'Matematik' | 'Türkçe' | 'Fen' | 'Sosyal';

const SUBJECT_OPTIONS: readonly SubjectFilter[] = [
  'Otomatik',
  'Matematik',
  'Türkçe',
  'Fen',
  'Sosyal',
];

export function ParentPanel({
  mode,
  onChangeMode,
  homework,
  sessionStats,
  focusBlocks,
  hasCompletedSession,
  onStartHomework,
  onJumpToChild,
  onOpenPricing,
  onOpenSummary,
}: ParentPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState<ExtractionStatus>('idle');
  const [checkedTaskIds, setCheckedTaskIds] = useState<string[]>(() =>
    homework.tasks.map((task) => task.id)
  );
  const [summaryView, setSummaryView] = useState<'populated' | 'empty'>('populated');
  const [selectedSubject, setSelectedSubject] = useState<SubjectFilter>('Otomatik');

  useEffect(() => {
    setCheckedTaskIds(homework.tasks.map((task) => task.id));
  }, [homework.tasks]);

  useEffect(() => {
    if (hasCompletedSession) {
      setSummaryView('populated');
    }
  }, [hasCompletedSession]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current !== null) {
        window.clearTimeout(scanTimerRef.current);
      }
    };
  }, []);

  const startExtraction = () => {
    if (scanTimerRef.current !== null) {
      window.clearTimeout(scanTimerRef.current);
    }
    setExtractionStatus('scanning');
    scanTimerRef.current = window.setTimeout(() => {
      setExtractionStatus('ready');
      setCheckedTaskIds(homework.tasks.map((task) => task.id));
      scanTimerRef.current = null;
    }, 900);
  };

  const handleFileSelected = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) {
      return;
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);
    setUploadedFileName(file.name);
    startExtraction();
  };

  const handleUseSampleHomework = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setUploadedFileName(homework.sourceLabel);
    startExtraction();
  };

  const handleClearUpload = () => {
    if (scanTimerRef.current !== null) {
      window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setUploadedFileName(null);
    setExtractionStatus('idle');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    handleFileSelected(file);
  };

  const toggleTaskChecked = (taskId: string) => {
    setCheckedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const maxMinutes = Math.max(...focusBlocks.map((b) => b.minutes), 5);
  let focusCounter = 0;

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-5 text-[var(--ink-primary)]">
      {/* Compact Header Bar */}
      <header className="rounded-2xl border-2 border-[var(--border-soft)] bg-[var(--bg-surface)]/95 px-4 py-2.5 shadow-xs mb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <TurtleMascot mood="happy" size="sm" />
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
                AdımAdım
              </span>
            </div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)] border border-[var(--brand-primary)]/20">
              Veli Paneli
            </span>
          </div>

          <div className="flex items-center gap-2">
            <TactileButton
              variant="secondary"
              size="sm"
              onClick={onJumpToChild}
              icon={<ArrowUpRight className="w-4 h-4" />}
            >
              Çocuk Ekranına Geç
            </TactileButton>

            <button
              type="button"
              onClick={() => onOpenPricing?.()}
              className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-yellow-soft)] text-[#8A6100] border border-[var(--accent-yellow)]/45 hover:bg-[var(--accent-yellow)]/30 transition-colors cursor-pointer"
            >
              Ücretsiz · 0/3 oturum
            </button>

            <div
              className="w-8 h-8 rounded-full bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)] border-2 border-[var(--accent-lavender)]/30 flex items-center justify-center font-display font-bold text-xs"
              title="Veli Hesabı"
            >
              AY
            </div>
          </div>
        </div>
      </header>

      {/* Greeting */}
      <section className="mb-3 animate-pop-in flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--brand-primary-dark)]">
            Akşam Çalışma Planı
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-primary)] leading-snug">
            İyi akşamlar! Bu akşam {homework.childName} için ne çalışıyoruz?
          </h1>
        </div>
      </section>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Left Column — Ödev Hazırlama */}
        <section className="bg-[var(--bg-surface)] border-2 border-[var(--border-soft)] rounded-[24px] p-4 sm:p-5 shadow-[0_6px_0_var(--border-soft),0_14px_28px_rgba(43,42,76,0.05)] space-y-3.5 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                1. Ödevin fotoğrafı
              </h2>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-yellow-soft)] text-[#8A6100] border border-[var(--accent-yellow)]/40">
                {homework.childName} · {homework.gradeLabel}
              </span>
            </div>

            {/* Compact Subject Selector Pills */}
            <div
              role="group"
              aria-label="Ders seçimi"
              className="flex flex-wrap items-center gap-1.5"
            >
              {SUBJECT_OPTIONS.map((subject) => {
                const isSelected = selectedSubject === subject;
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => setSelectedSubject(subject)}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)] border-[var(--brand-primary)]/45'
                        : 'bg-[var(--bg-surface-soft)] text-[var(--ink-secondary)] border-[var(--border-soft)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {subject}
                  </button>
                );
              })}
            </div>

            {/* Interactive Upload Zone + Sample Homework Action */}
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-2xl border-2 border-dashed p-3.5 transition-colors ${
                isDragging
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]/50'
                  : 'border-[var(--border-strong)] bg-[var(--bg-notebook)]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => handleFileSelected(event.target.files?.[0])}
              />

              {previewUrl ? (
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-28 h-28 rounded-xl overflow-hidden border-2 border-[var(--border-soft)] bg-white shrink-0">
                    <img
                      src={previewUrl}
                      alt="Yüklenen ödev önizlemesi"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--brand-primary-dark)] bg-[var(--brand-primary-soft)] px-2.5 py-1 rounded-full">
                      <FileImage className="w-3.5 h-3.5" />
                      <span className="truncate max-w-[200px]">
                        {uploadedFileName ?? 'Ödev fotoğrafı'}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--ink-secondary)]">
                      Fotoğraf yüklendi. İsterseniz başka bir sayfa seçebilir veya sıfırlayabilirsiniz.
                    </p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs font-bold text-[var(--brand-primary-dark)] hover:underline cursor-pointer"
                      >
                        Farklı fotoğraf seç
                      </button>
                      <span className="text-[var(--border-strong)]">·</span>
                      <button
                        type="button"
                        onClick={handleClearUpload}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Temizle
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)] flex items-center justify-center mx-auto">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[var(--ink-primary)]">
                      Defter veya çalışma kağıdı fotoğrafını buraya sürükleyin
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                      AdımAdım soruları okur, küçük adımlara böler.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <TactileButton
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      icon={<Upload className="w-4 h-4" />}
                    >
                      Fotoğraf Seç
                    </TactileButton>

                    <TactileButton
                      type="button"
                      variant="hint"
                      size="sm"
                      onClick={handleUseSampleHomework}
                      icon={<Sparkles className="w-4 h-4" />}
                    >
                      Örnek Ödevle Dene (Matematik + Türkçe)
                    </TactileButton>
                  </div>
                </div>
              )}
            </div>

            {/* Extraction / Verification State */}
            {extractionStatus === 'scanning' && (
              <div className="rounded-2xl border-2 border-[var(--accent-lavender)]/30 bg-[var(--accent-lavender-soft)]/70 p-4 flex items-center gap-3 animate-pop-in">
                <div className="w-8 h-8 rounded-full border-[3px] border-[var(--accent-lavender)] border-t-transparent animate-spin shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[var(--ink-primary)]">
                    Ödev sayfası okunuyor ve küçük adımlara bölünüyor...
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {uploadedFileName ?? homework.sourceLabel}
                  </p>
                </div>
              </div>
            )}

            {extractionStatus === 'ready' && (
              <div className="rounded-2xl border-2 border-[var(--brand-primary)]/30 bg-[var(--brand-primary-soft)]/35 p-3 space-y-2 animate-pop-in">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[var(--brand-primary-dark)]" />
                    <h3 className="font-display font-bold text-sm text-[var(--ink-primary)]">
                      {homework.tasks.length} Görev Çıkarıldı — Kontrol Et
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-[var(--brand-primary-dark)]">
                    {checkedTaskIds.length}/{homework.tasks.length} onaylı
                  </span>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {homework.tasks.map((task, index) => {
                    const isChecked = checkedTaskIds.includes(task.id);
                    const isMath = task.subject === 'Matematik';
                    return (
                      <li key={task.id}>
                        <label
                          className={`flex items-start gap-2 p-2 rounded-xl border transition-colors cursor-pointer ${
                            isChecked
                              ? 'bg-[var(--bg-surface)] border-[var(--border-soft)]'
                              : 'bg-[var(--bg-surface-soft)]/70 border-transparent opacity-70'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleTaskChecked(task.id)}
                            className="mt-0.5 h-3.5 w-3.5 rounded accent-[var(--brand-primary-dark)] cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                              <span
                                className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  isMath
                                    ? 'bg-[var(--accent-sky-soft)] text-[#1D6FA5]'
                                    : 'bg-[var(--accent-peach-soft)] text-[#B84A32]'
                                }`}
                              >
                                {task.subject}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[var(--ink-secondary)]">
                                <Clock className="w-2.5 h-2.5" />
                                {task.durationHint}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-[var(--ink-primary)] leading-snug line-clamp-2">
                              {index + 1}. {task.title}
                            </p>
                          </div>
                        </label>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex items-center gap-1.5 rounded-xl border border-[var(--brand-primary)]/30 bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--brand-primary-dark)]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{ANSWER_SHIELD_SUMMARY}</span>
                </div>
              </div>
            )}

            {/* Study Mode Selector */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                  2. Çalışma modu
                </h2>
                <span className="text-xs font-bold text-[var(--ink-secondary)]">
                  {mode === 'focus' ? 'DEHB dostu yumuşak görünüm' : 'Klasik renkli görünüm'}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Çalışma modu seçimi"
                className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[var(--bg-surface-soft)] border-2 border-[var(--border-soft)]"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'standard'}
                  onClick={() => onChangeMode('standard')}
                  className={`py-2.5 px-3 rounded-xl font-display font-bold text-sm sm:text-base transition-all cursor-pointer ${
                    mode === 'standard'
                      ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)] border-2 border-[var(--brand-primary)]/40 shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border-2 border-transparent'
                  }`}
                >
                  Standart
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'focus'}
                  onClick={() => onChangeMode('focus')}
                  className={`py-2.5 px-3 rounded-xl font-display font-bold text-sm sm:text-base transition-all cursor-pointer ${
                    mode === 'focus'
                      ? 'bg-[var(--accent-lavender-soft)] text-[#5742B8] border-2 border-[var(--accent-lavender)]/45 shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border-2 border-transparent'
                  }`}
                >
                  Odak / DEHB
                </button>
              </div>

              <div
                className={`rounded-2xl p-3.5 border text-sm leading-relaxed ${
                  mode === 'focus'
                    ? 'bg-[var(--accent-lavender-soft)]/55 border-[var(--accent-lavender)]/30 text-[var(--ink-primary)]'
                    : 'bg-[var(--bg-surface-soft)]/60 border-[var(--border-soft)] text-[var(--ink-secondary)]'
                }`}
              >
                {mode === 'focus'
                  ? 'Odak modunda ekran renkleri yumuşar, eriyen dondurma sayacı açılır, ara sonucu kağıda yaz hatırlatıcısı görünür ve her 2 görevde 60 sn hareket molası verilir.'
                  : 'Standart modda sıcak ve canlı renklerle tek adımlı görev kartları sunulur; dilerseniz istediğiniz an Odak / DEHB moduna geçebilirsiniz.'}
              </div>
            </div>

            {/* Primary CTA */}
            <div className="pt-1 space-y-2">
              <TactileButton
                type="button"
                variant="primary"
                size="lg"
                onClick={onStartHomework}
                icon={<ArrowRight className="w-5 h-5" />}
                className="w-full"
              >
                Ödevi Başlat
              </TactileButton>
              {extractionStatus === 'idle' && (
                <p className="text-xs text-center text-[var(--ink-secondary)]">
                  Fotoğraf yüklemeden de hazır örnek ödev ({homework.tasks.length} adım) ile hemen başlatabilirsiniz.
                </p>
              )}
            </div>
          </section>

          {/* Right Column — Akşam Özeti */}
          <section className="bg-[var(--bg-surface)] border-2 border-[var(--border-soft)] rounded-[24px] p-4 sm:p-5 shadow-[0_6px_0_var(--border-soft),0_14px_28px_rgba(43,42,76,0.05)] space-y-3.5 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                  Akşam özeti
                </h2>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    hasCompletedSession
                      ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)]'
                      : 'bg-[var(--bg-surface-soft)] text-[var(--ink-secondary)] border border-[var(--border-soft)]'
                  }`}
                >
                  {hasCompletedSession ? 'Az önce · Canlı' : 'Salı · 19:14'}
                </span>
              </div>

              {/* Populated vs Empty toggle pill */}
              <div className="inline-flex items-center p-1 rounded-full bg-[var(--bg-surface-soft)] border border-[var(--border-soft)]">
                <button
                  type="button"
                  onClick={() => setSummaryView('populated')}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    summaryView === 'populated'
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Örnek Özet
                </button>
                <button
                  type="button"
                  onClick={() => setSummaryView('empty')}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    summaryView === 'empty'
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Boş Durum
                </button>
              </div>
            </div>

            {summaryView === 'empty' ? (
              <div className="rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-notebook)] p-7 text-center space-y-3">
                <div className="flex justify-center">
                  <TurtleMascot mood="thinking" size="md" />
                </div>
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  Henüz tamamlanmış akşam oturumu yok
                </h3>
                <p className="text-sm text-[var(--ink-secondary)] max-w-sm mx-auto leading-relaxed">
                  {homework.childName} bugünkü ödevini tamamladığında, çalışma süresi, ipucu kullanımı ve odak blokları burada sade bir özet olarak görünecek.
                </p>
                <div className="pt-1">
                  <TactileButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setSummaryView('populated')}
                  >
                    Örnek Özeti Göster
                  </TactileButton>
                </div>
              </div>
            ) : (
              <>
                {/* 3 Warm Insight Cards */}
                <div className="space-y-2">
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-[var(--brand-primary-soft)]/50 border border-[var(--brand-primary)]/20">
                    <div className="w-8 h-8 rounded-xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary-dark)] flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 stroke-[2.6]" />
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[var(--ink-primary)] leading-snug">
                      {sessionStats.elapsedMinutes} dakikada {sessionStats.tasksCompleted} soruyu kendi başına bitirdi ({sessionStats.breaksTaken} mola).
                    </p>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-[var(--accent-yellow-soft)]/60 border border-[var(--accent-yellow)]/35">
                    <div className="w-8 h-8 rounded-xl bg-[var(--accent-yellow-soft)] text-[#9B6B00] flex items-center justify-center shrink-0">
                      <Star className="w-4 h-4 fill-current" />
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[var(--ink-primary)] leading-snug">
                      Çok adımlı matematik sorusunda ara sonucu defterine yazınca kendi çözdü ({sessionStats.hintsUsed} ipucu kullandı).
                    </p>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-[var(--accent-sky-soft)]/60 border border-[var(--accent-sky)]/30">
                    <div className="w-8 h-8 rounded-xl bg-[var(--accent-sky-soft)] text-[#1D6FA5] flex items-center justify-center shrink-0">
                      <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[var(--ink-primary)] leading-snug">
                      Yarın için: çok adımlı problemlerde ilk ara sonucu yüksek sesle söyletin.
                    </p>
                  </div>
                </div>

                {/* Odak Blokları Grafiği */}
                <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface-soft)]/65 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm sm:text-base font-bold text-[var(--ink-primary)]">
                      Odak blokları (dakika)
                    </h3>
                    <div className="flex items-center gap-3 text-xs font-bold text-[var(--ink-secondary)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[var(--brand-primary)]" />
                        Odak
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-sky)]" />
                        Hareket molası
                      </span>
                    </div>
                  </div>

                  <div
                    className="grid gap-2 sm:gap-3 items-end pt-1"
                    style={{
                      gridTemplateColumns: `repeat(${Math.max(focusBlocks.length, 1)}, minmax(0, 1fr))`,
                    }}
                  >
                    {focusBlocks.map((block, index) => {
                      const isBreak = block.type === 'break';
                      if (!isBreak) {
                        focusCounter += 1;
                      }
                      const axisLabel = isBreak ? 'Mola' : `Blok ${focusCounter}`;
                      const heightPercent = isBreak
                        ? 24
                        : Math.max(32, Math.round((block.minutes / maxMinutes) * 100));

                      return (
                        <div
                          key={`${axisLabel}-${index}`}
                          className="flex flex-col items-center gap-1.5"
                        >
                          <div className="w-full h-24 flex flex-col items-center justify-end gap-1">
                            <span
                              className={`text-[11px] sm:text-xs font-extrabold whitespace-nowrap ${
                                isBreak ? 'text-[#1D6FA5]' : 'text-[var(--ink-primary)]'
                              }`}
                            >
                              {block.label}
                            </span>
                            <div
                              style={{ height: `${heightPercent}%` }}
                              className={`w-full max-w-[44px] rounded-t-xl rounded-b-md border transition-all flex items-end justify-center pb-1.5 ${
                                isBreak
                                  ? 'bg-[var(--accent-sky)]/85 border-[#3E96CE]'
                                  : index === 1
                                    ? 'bg-[var(--accent-yellow)] border-[var(--accent-yellow-dark)]'
                                    : 'bg-[var(--brand-primary)] border-[var(--brand-primary-dark)]'
                              }`}
                              title={`${axisLabel}: ${block.label}`}
                            />
                          </div>
                          <span className="text-[11px] sm:text-xs font-bold text-[var(--ink-secondary)] text-center whitespace-nowrap">
                            {axisLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Footer Disclaimer + Full Summary Link */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-soft)] pt-2.5">
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                AdımAdım tıbbi teşhis koymaz; çalışma alışkanlıklarını gözlemler.
              </p>
              <button
                type="button"
                onClick={() => onOpenSummary?.()}
                className="text-xs font-extrabold text-[var(--brand-primary-dark)] hover:underline cursor-pointer whitespace-nowrap"
              >
                Adım’ın Notu &amp; Tüm Özet →
              </button>
            </div>
          </section>
      </div>
    </div>
  );
}

export default ParentPanel;
