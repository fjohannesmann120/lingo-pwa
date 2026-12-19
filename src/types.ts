export type Lang = 'es' | 'ru';

/** Gemeinsamer Europäischer Referenzrahmen */
export type Cefr = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface VocabItem {
  id: string;
  /** Wort/Phrase in der Zielsprache */
  target: string;
  /** Deutsche Bedeutung */
  de: string;
  /** Optionale manuelle Transliteration (sonst automatisch) */
  translit?: string;
  /** Kurze Notiz (Grammatik, Gebrauch) */
  note?: string;
  custom?: boolean;
}

export interface Sentence {
  id: string;
  target: string;
  de: string;
}

export interface Lesson {
  id: string;
  level: Cefr;
  /** Kurzer Grammatik-/Kultur-Tipp auf Deutsch */
  tip?: string;
  title: string;
  subtitle: string;
  icon: string;
  items: VocabItem[];
  sentences: Sentence[];
}

export interface Course {
  lang: Lang;
  name: string;
  nativeName: string;
  flag: string;
  speechCode: string;
  glyph: string;
  lessons: Lesson[];
}

export interface SrsCard {
  ease: number;
  interval: number; // Tage
  reps: number;
  lapses: number;
  due: number; // ms timestamp
  lastSeen: number;
  correct: number;
  wrong: number;
}

export interface LessonProgress {
  completions: number;
  bestScore: number; // 0..1
  lastPlayed: number;
}

export type SkillKey = 'read' | 'listen' | 'write' | 'build' | 'review';

export interface LangProgress {
  xp: number;
  lessons: Record<string, LessonProgress>;
  srs: Record<string, SrsCard>;
  custom: VocabItem[];
  skills: Record<SkillKey, number>;
  /** gelöschte eigene Wörter (damit die Löschung auch beim Sync auf anderen Geräten ankommt) */
  deleted?: string[];
}

export interface Settings {
  dailyGoal: number;
  sound: boolean;
  translit: boolean;
  confetti: boolean;
  autoSpeak: boolean;
  slowRate: number;
  /** iOS: Ton auch bei aktiviertem Stumm-Schalter */
  ignoreMute: boolean;
  /** Leise-Modus aktiv bis (ms-Timestamp), 0 = aus */
  silentUntil: number;
}

export interface Stats {
  lessonsCompleted: number;
  perfectRounds: number;
  answers: number;
  correct: number;
  bestCombo: number;
  reviews: number;
  cyrillicBest: number; // 0..1
  sessions: number;
}

export interface AppState {
  version: 1;
  activeLang: Lang;
  settings: Settings;
  langs: Record<Lang, LangProgress>;
  streak: { current: number; longest: number; lastDate: string | null };
  /** XP pro Tag (YYYY-MM-DD), sprachübergreifend */
  activity: Record<string, number>;
  achievements: Record<string, number>;
  stats: Stats;
  createdAt: number;
  /** Zeitpunkt des letzten exportierten Backups */
  lastBackupAt: number | null;
}

export type ExerciseKind = 'mc' | 'mcReverse' | 'listen' | 'build' | 'write';

export interface Exercise {
  key: string;
  kind: ExerciseKind;
  item?: VocabItem;
  sentence?: Sentence;
  options?: string[];
  tokens?: string[];
}
