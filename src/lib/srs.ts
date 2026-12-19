import type { SrsCard } from '../types';

const DAY = 86_400_000;

export function newCard(now = Date.now()): SrsCard {
  return { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: now, lastSeen: 0, correct: 0, wrong: 0 };
}

/**
 * Vereinfachtes SM-2. quality: 0–5
 * 0–2 = falsch/nochmal, 3 = schwer, 4 = gut, 5 = leicht
 */
export function review(card: SrsCard | undefined, quality: number, now = Date.now()): SrsCard {
  const c: SrsCard = { ...(card ?? newCard(now)) };
  c.lastSeen = now;
  if (quality < 3) {
    c.reps = 0;
    c.interval = 0;
    c.lapses += 1;
    c.wrong += 1;
    c.ease = Math.max(1.3, c.ease - 0.2);
    c.due = now + 10 * 60_000; // in 10 Minuten wieder
    return c;
  }
  c.correct += 1;
  c.reps += 1;
  if (c.reps === 1) c.interval = quality === 5 ? 2 : 1;
  else if (c.reps === 2) c.interval = quality === 5 ? 4 : 3;
  else c.interval = Math.round(c.interval * c.ease * (quality === 3 ? 0.8 : quality === 5 ? 1.3 : 1));
  c.ease = Math.max(1.3, c.ease + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  c.due = now + c.interval * DAY;
  return c;
}

export const isDue = (c: SrsCard | undefined, now = Date.now()) => !!c && c.due <= now;
export const isLearned = (c: SrsCard | undefined) => !!c && c.correct > 0;
export const isMastered = (c: SrsCard | undefined) => !!c && c.interval >= 21;

/** 0 (neu/schwach) … 1 (sicher) */
export function strength(c: SrsCard | undefined): number {
  if (!c) return 0;
  const s = Math.min(1, (c.reps * 0.2 + Math.min(c.interval, 30) / 30) / 1.2) - c.lapses * 0.05;
  return Math.max(0, Math.min(1, s));
}

/** Schwierigkeit für Sortierung: höher = schwieriger */
export function difficulty(c: SrsCard | undefined): number {
  if (!c) return 0.5;
  return (3 - c.ease) + c.lapses * 0.3 + (c.wrong / Math.max(1, c.correct + c.wrong));
}

export function intervalLabel(days: number): string {
  if (days <= 0) return '10 Min.';
  if (days === 1) return '1 Tag';
  if (days < 30) return `${days} Tage`;
  const m = Math.round(days / 30);
  return m === 1 ? '1 Monat' : `${m} Monate`;
}
