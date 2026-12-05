export type StudyMode = 'standard' | 'focus';

export type ScreenId =
  | 'landing'
  | 'pricing'
  | 'parent'
  | 'summary'
  | 'handoff'
  | 'welcome'
  | 'math1'
  | 'reading'
  | 'break'
  | 'turkish_q'
  | 'math2'
  | 'celebration';

export type MascotMood = 'happy' | 'excited' | 'thinking' | 'encouraging';

export interface MathVisualGroup {
  label: string;
  count: number;
  icon: 'apple' | 'pear' | 'basket';
}

export interface MathProblem {
  id: 'math1' | 'math2';
  taskNumber: 1 | 4;
  badge: string;
  title: string;
  instruction: string;
  notebookTip: string;
  operator: '+' | '-';
  leftGroup: MathVisualGroup;
  rightGroup: MathVisualGroup;
  correctAnswer: number;
  hints: [string, string, string];
  warmErrorMessages: string[];
}

export interface ReadingPassage {
  id: 'reading';
  taskNumber: 2;
  badge: string;
  title: string;
  sentences: string[];
}

export interface TurkishOption {
  key: 'A' | 'B' | 'C';
  text: string;
}

export interface TurkishQuestion {
  id: 'turkish_q';
  taskNumber: 3;
  badge: string;
  question: string;
  options: TurkishOption[];
  correctKey: 'A' | 'B' | 'C';
  evidenceSentenceIndex: number;
  evidenceSentence: string;
  hints: [string, string, string];
  warmErrorMessage: string;
}

export interface FocusBlock {
  label: string;
  minutes: number;
  type: 'focus' | 'break';
}

export interface TaskSummaryItem {
  id: string;
  subject: 'Matematik' | 'Türkçe';
  title: string;
  durationHint: string;
}

export interface ExtractedHomework {
  childName: string;
  gradeLabel: string;
  sourceLabel: string;
  tasks: TaskSummaryItem[];
}

export interface SessionStats {
  tasksCompleted: number;
  totalTasks: number;
  hintsUsed: number;
  breaksTaken: number;
  elapsedMinutes: number;
  hadMathNoteSuccess: boolean;
}

export interface PricingPlan {
  id: 'ucretsiz' | 'aile_aylik' | 'aile_yillik';
  name: string;
  priceLabel: string;
  badge?: string;
  highlighted?: boolean;
  description: string;
  features: string[];
}

export interface ParentInsight {
  gucluYan: string;
  zorlanilanKonu: string;
  yarinOyunOnerisi: string;
}

export interface RecentSessionItem {
  id: string;
  dateLabel: string;
  subject: 'Matematik' | 'Türkçe' | 'Fen' | 'Sosyal';
  scoreLabel: string;
  note?: string;
}
