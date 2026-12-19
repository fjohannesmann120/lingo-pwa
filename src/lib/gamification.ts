import type { AppState, Lang } from '../types';
import { COURSES } from '../data';
import { isLearned } from './srs';
import { dayKey, addDays } from './date';
import { levelProgress } from './cefr';

// ───────────── Level & Ränge ─────────────
/** XP, die man von Level n auf n+1 braucht */
export const xpForNext = (level: number) => 100 + (level - 1) * 50;

export function levelInfo(xp: number) {
  let level = 1;
  let rest = xp;
  while (rest >= xpForNext(level)) {
    rest -= xpForNext(level);
    level++;
  }
  const need = xpForNext(level);
  return { level, into: rest, need, toNext: need - rest, pct: rest / need };
}

export interface Rank {
  name: string;
  minLevel: number;
  color: string;
}

export const RANKS: Rank[] = [
  { name: 'BRONZE', minLevel: 1, color: '#c08457' },
  { name: 'SILBER', minLevel: 5, color: '#b6c2d3' },
  { name: 'GOLD', minLevel: 10, color: '#f2c14e' },
  { name: 'PLATIN', minLevel: 15, color: '#7fd1c7' },
  { name: 'DIAMANT', minLevel: 20, color: '#8ab4ff' },
  { name: 'MEISTER', minLevel: 30, color: '#c79bff' },
];

export const rankFor = (level: number) => [...RANKS].reverse().find((r) => level >= r.minLevel)!;

// ───────────── XP & Kombo ─────────────
export const BASE_XP = 10;
export function comboMultiplier(combo: number) {
  if (combo >= 12) return 2.5;
  if (combo >= 8) return 2;
  if (combo >= 5) return 1.5;
  if (combo >= 3) return 1.25;
  return 1;
}

export const totalXp = (s: AppState) => s.langs.es.xp + s.langs.ru.xp;

export function currentStreak(s: AppState): number {
  const last = s.streak.lastDate;
  if (!last) return 0;
  const today = dayKey();
  const yesterday = dayKey(addDays(new Date(), -1));
  return last === today || last === yesterday ? s.streak.current : 0;
}

export function learnedCount(s: AppState, lang: Lang) {
  return Object.values(s.langs[lang].srs).filter(isLearned).length;
}

// ───────────── Erfolge ─────────────
export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
  test: (s: AppState) => boolean;
}

const lessonsDone = (s: AppState, lang: Lang, level?: string) =>
  COURSES[lang].lessons.filter((l) => (!level || l.level === level) && (s.langs[lang].lessons[l.id]?.completions ?? 0) > 0).length;
const lessonCount = (lang: Lang, level: string) => COURSES[lang].lessons.filter((l) => l.level === level).length;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_lesson', title: 'Erster Schritt', desc: 'Schließe deine erste Lektion ab', icon: '◆', test: (s) => s.stats.lessonsCompleted >= 1 },
  { id: 'perfect', title: 'Perfekte Runde', desc: 'Eine Lektion ohne Fehler', icon: '✦', test: (s) => s.stats.perfectRounds >= 1 },
  { id: 'cyrillic', title: 'Kyrillisch-Entdecker', desc: 'Alphabet-Quiz mit mind. 80 %', icon: 'Я', test: (s) => s.stats.cyrillicBest >= 0.8 },
  { id: 'streak_3', title: 'Warmgelaufen', desc: '3 Tage Streak', icon: '3', test: (s) => s.streak.longest >= 3 },
  { id: 'streak_7', title: '7-Tage-Streak', desc: 'Eine ganze Woche am Stück', icon: '7', test: (s) => s.streak.longest >= 7 },
  { id: 'streak_30', title: 'Unaufhaltsam', desc: '30 Tage Streak', icon: '30', test: (s) => s.streak.longest >= 30 },
  { id: 'combo_10', title: 'Kombo-König', desc: '10 richtige Antworten in Folge', icon: '×', test: (s) => s.stats.bestCombo >= 10 },
  { id: 'goal', title: 'Tagesziel', desc: 'Erreiche dein tägliches XP-Ziel', icon: '◎', test: (s) => Object.values(s.activity).some((x) => x >= s.settings.dailyGoal) },
  { id: 'xp_1000', title: 'Tausender', desc: '1.000 XP gesamt', icon: 'K', test: (s) => totalXp(s) >= 1000 },
  { id: 'words_50', title: 'Wortschatz 50', desc: '50 Wörter gelernt', icon: '50', test: (s) => learnedCount(s, 'es') + learnedCount(s, 'ru') >= 50 },
  { id: 'reviews_50', title: 'Wiederholer', desc: '50 Karten im Smart-Review', icon: '↻', test: (s) => s.stats.reviews >= 50 },
  { id: 'bilingual', title: 'Zweisprachig', desc: 'Lektion in Spanisch und Russisch', icon: '⇄', test: (s) => lessonsDone(s, 'es') > 0 && lessonsDone(s, 'ru') > 0 },
  { id: 'collector', title: 'Sammler', desc: 'Füge eine eigene Vokabel hinzu', icon: '✚', test: (s) => s.langs.es.custom.length + s.langs.ru.custom.length > 0 },
  { id: 'es_all', title: '¡Olé!', desc: 'Alle A1-Lektionen Spanisch gespielt', icon: 'ñ', test: (s) => lessonsDone(s, 'es', 'A1') === lessonCount('es', 'A1') },
  { id: 'ru_all', title: 'Молодец!', desc: 'Alle A1-Lektionen Russisch gespielt', icon: 'Ж', test: (s) => lessonsDone(s, 'ru', 'A1') === lessonCount('ru', 'A1') },
  { id: 'es_a1', title: 'A1 Spanisch', desc: 'Niveau A1 Spanisch gesichert (85 %)', icon: 'A1', test: (s) => levelProgress(s, 'es', 'A1').done },
  { id: 'ru_a1', title: 'A1 Russisch', desc: 'Niveau A1 Russisch gesichert (85 %)', icon: 'A1', test: (s) => levelProgress(s, 'ru', 'A1').done },
  { id: 'words_250', title: 'Wortschatz 250', desc: '250 Wörter gelernt', icon: '250', test: (s) => learnedCount(s, 'es') + learnedCount(s, 'ru') >= 250 },
  { id: 'level_10', title: 'Gold-Rang', desc: 'Level 10 in einer Sprache', icon: '★', test: (s) => levelInfo(Math.max(s.langs.es.xp, s.langs.ru.xp)).level >= 10 },
];

/** Gibt neu freigeschaltete Erfolge zurück (ohne State zu ändern). */
export function newlyUnlocked(s: AppState): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !s.achievements[a.id] && a.test(s));
}

export const QUOTES = [
  ['DISZIPLIN HEUTE.', 'FREIHEIT MORGEN.'],
  ['ZIELE SO GROSS,', 'DASS ES UNBEQUEM WIRD.'],
  ['JEDES WORT', 'IST EIN BAUSTEIN.'],
  ['KONSTANZ', 'SCHLÄGT TALENT.'],
  ['KLEINE SCHRITTE.', 'GROSSE SPRACHEN.'],
  ['PLANEN. ÜBEN.', 'SPRECHEN.'],
];

// ───────────── Leise-Modus ─────────────
export const SILENT_FOREVER = 8.64e15; // „bis ich es ausschalte“
export const isSilent = (s: AppState) => s.settings.silentUntil > Date.now();
export function silentLabel(s: AppState): string {
  const u = s.settings.silentUntil;
  if (u >= SILENT_FOREVER) return 'bis du ihn ausschaltest';
  return `bis ${new Date(u).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`;
}
