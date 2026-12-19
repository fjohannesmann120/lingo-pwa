import type { AppState, Cefr, Lang } from '../types';
import { COURSES } from '../data';
import { isLearned, strength } from './srs';

export interface CefrLevel {
  id: Cefr;
  name: string;
  words: string;
  canDo: string;
  /** realistischer Zeitbedarf bei ~20 Min./Tag (Spanisch / Russisch) */
  time: { es: string; ru: string };
}

export const CEFR: CefrLevel[] = [
  { id: 'A1', name: 'Einstieg', words: '≈ 500 Wörter', canDo: 'Dich vorstellen, einfache Fragen stellen, bestellen, Zahlen und Uhrzeit verstehen.', time: { es: '2–3 Monate', ru: '3–5 Monate' } },
  { id: 'A2', name: 'Grundlagen', words: '≈ 1.200 Wörter', canDo: 'Alltag meistern, einkaufen, Wege erklären, über Vergangenes sprechen.', time: { es: '+3–4 Monate', ru: '+5–6 Monate' } },
  { id: 'B1', name: 'Selbstständig', words: '≈ 2.500 Wörter', canDo: 'Allein reisen, über Erfahrungen, Pläne und Meinungen sprechen.', time: { es: '+6 Monate', ru: '+8–10 Monate' } },
  { id: 'B2', name: 'Fließend', words: '≈ 4.000 Wörter', canDo: 'Spontane Gespräche führen, Serien mit Untertiteln, Artikel lesen.', time: { es: '+8–10 Monate', ru: '+12 Monate' } },
  { id: 'C1', name: 'Kompetent', words: '≈ 8.000 Wörter', canDo: 'Komplexe Texte verstehen, im Beruf sicher kommunizieren.', time: { es: '+1–2 Jahre', ru: '+2 Jahre' } },
  { id: 'C2', name: 'Meisterschaft', words: '15.000+ Wörter', canDo: 'Nahezu muttersprachlich – Nuancen, Humor, Fachsprache.', time: { es: 'Jahre', ru: 'Jahre' } },
];

/** Ab diesem Anteil gilt ein Niveau als abgeschlossen */
export const LEVEL_DONE = 0.85;

export interface LevelProgress {
  level: CefrLevel;
  available: boolean;
  pct: number; // 0..1
  learned: number;
  total: number;
  lessonsDone: number;
  lessonsTotal: number;
  done: boolean;
}

/**
 * Fortschritt eines Niveaus: jedes Wort zählt 0 (unbekannt) bis 1 (sicher im Langzeitgedächtnis).
 * Einmal richtig = 50 %, der Rest wächst mit erfolgreichen Wiederholungen über Tage/Wochen.
 */
export function levelProgress(state: AppState, lang: Lang, id: Cefr): LevelProgress {
  const level = CEFR.find((l) => l.id === id)!;
  const lp = state.langs[lang];
  const lessons = COURSES[lang].lessons.filter((l) => l.level === id);
  const items = lessons.flatMap((l) => l.items);
  const score = items.reduce((s, i) => {
    const c = lp.srs[i.id];
    return s + (isLearned(c) ? 0.5 + 0.5 * strength(c) : 0);
  }, 0);
  const pct = items.length ? score / items.length : 0;
  return {
    level,
    available: lessons.length > 0,
    pct,
    learned: items.filter((i) => isLearned(lp.srs[i.id])).length,
    total: items.length,
    lessonsDone: lessons.filter((l) => (lp.lessons[l.id]?.completions ?? 0) > 0).length,
    lessonsTotal: lessons.length,
    done: items.length > 0 && pct >= LEVEL_DONE,
  };
}

export function roadmap(state: AppState, lang: Lang): LevelProgress[] {
  return CEFR.map((l) => levelProgress(state, lang, l.id));
}

/** Das Niveau, an dem man gerade arbeitet */
export function currentLevel(state: AppState, lang: Lang): LevelProgress {
  const all = roadmap(state, lang).filter((l) => l.available);
  return all.find((l) => !l.done) ?? all[all.length - 1];
}
