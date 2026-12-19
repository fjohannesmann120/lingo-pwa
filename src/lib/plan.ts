// Lernplan: erst Fälliges wiederholen, dann Wackeliges festigen – erst danach Neues.
import type { AppState, Lang, LangProgress, Lesson } from '../types';
import { COURSES } from '../data';
import { isDue, isLearned, strength } from './srs';

/** ab diesem Wert gilt eine Lektion als „sitzt“ (≈ jedes Wort an 2–3 verschiedenen Tagen richtig) */
export const SOLID = 0.7;
/** so viele wackelige Lektionen gleichzeitig sind ok – darüber wird erst Festigen empfohlen */
export const MAX_OPEN = 3;
/** ab so vielen fälligen Karten wird erst Wiederholen empfohlen */
export const DUE_GATE = 8;
/** Wörter, die vor kurzem geübt wurden, zählen heute nicht mehr fürs Festigen */
const REST_MS = 6 * 3600_000;

export type MasteryStatus = 'new' | 'shaky' | 'solid';

export interface Mastery {
  score: number; // 0..1
  learned: number;
  total: number;
  status: MasteryStatus;
}

export function lessonMastery(lp: LangProgress, l: Lesson): Mastery {
  const total = l.items.length;
  let score = 0;
  let learned = 0;
  for (const i of l.items) {
    const c = lp.srs[i.id];
    if (isLearned(c)) {
      learned++;
      score += 0.5 + 0.5 * strength(c);
    }
  }
  score = total ? score / total : 0;
  const played = (lp.lessons[l.id]?.completions ?? 0) > 0;
  const status: MasteryStatus = !played && learned === 0 ? 'new' : score >= SOLID ? 'solid' : 'shaky';
  return { score, learned, total, status };
}

export const STATUS_LABEL: Record<MasteryStatus, string> = { new: 'Neu', shaky: 'Wackelig', solid: 'Sitzt' };

export type PlanStep = 'review' | 'reinforce' | 'new' | 'done';

export interface DailyPlan {
  due: string[];
  open: { lesson: Lesson; m: Mastery }[];
  reinforceIds: string[];
  nextNew: Lesson | null;
  step: PlanStep;
  /** gesetzt, wenn vor einer neuen Lektion erst etwas anderes empfohlen wird */
  gate: null | { action: 'review' | 'reinforce'; title: string; reason: string };
}

export function dailyPlan(state: AppState, lang: Lang, now = Date.now()): DailyPlan {
  const lp = state.langs[lang];
  const lessons = COURSES[lang].lessons;
  const due = Object.entries(lp.srs)
    .filter(([, c]) => isDue(c, now))
    .map(([id]) => id);

  const open = lessons
    .map((lesson) => ({ lesson, m: lessonMastery(lp, lesson) }))
    .filter((x) => x.m.status === 'shaky')
    .sort((a, b) => a.m.score - b.m.score);

  // die schwächsten Wörter der wackeligen Lektionen, die nicht ohnehin fällig sind und heute noch Pause hatten
  const dueSet = new Set(due);
  const reinforceIds = open
    .flatMap((x) => x.lesson.items)
    .filter((i) => !dueSet.has(i.id))
    .filter((i) => {
      const c = lp.srs[i.id];
      return !c || now - c.lastSeen > REST_MS;
    })
    .map((i) => ({ id: i.id, s: isLearned(lp.srs[i.id]) ? strength(lp.srs[i.id]) : -1 }))
    .filter((x) => x.s < 0.6)
    .sort((a, b) => a.s - b.s)
    .slice(0, 10)
    .map((x) => x.id);
  const canReinforce = reinforceIds.length >= 4;

  const nextNew = lessons.find((l) => !(lp.lessons[l.id]?.completions)) ?? null;

  let gate: DailyPlan['gate'] = null;
  if (due.length >= DUE_GATE) {
    gate = {
      action: 'review',
      title: 'Erst wiederholen',
      reason: `${due.length} Wörter sind gerade fällig. Wiederhole sie zuerst – sonst rutschen sie dir wieder weg, während du Neues lernst.`,
    };
  } else if (open.length >= MAX_OPEN && canReinforce) {
    gate = {
      action: 'reinforce',
      title: 'Erst festigen',
      reason: `${open.length} Lektionen sitzen noch nicht richtig. Festige zuerst ihre schwächsten Wörter, bevor eine neue dazukommt.`,
    };
  }

  const step: PlanStep = due.length
    ? 'review'
    : open.length >= 2 && canReinforce
      ? 'reinforce'
      : nextNew
        ? 'new'
        : canReinforce
          ? 'reinforce'
          : 'done';

  return { due, open, reinforceIds, nextNew, step, gate };
}
