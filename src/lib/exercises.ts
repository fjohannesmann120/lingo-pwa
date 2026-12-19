import type { Exercise, ExerciseKind, LangProgress, Lesson, Sentence, VocabItem } from '../types';
import { strength } from './srs';
import { tokenize } from './answer';

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const uniqBy = <T,>(arr: T[], key: (t: T) => string) => {
  const seen = new Set<string>();
  return arr.filter((x) => (seen.has(key(x)) ? false : (seen.add(key(x)), true)));
};

/** Lektionen, deren Wörter als gemeinsame Gruppe gelten (z. B. alle Zahlen) */
const GROUP_ALIAS: Record<string, string> = { numbers2: 'numbers' };

/** Wortgruppe aus der ID ableiten: „es.numbers.3“ → „numbers“ */
export function itemGroup(item: VocabItem): string {
  const g = item.id.split('.')[1] ?? '';
  return GROUP_ALIAS[g] ?? g;
}

function distractors(item: VocabItem, pool: VocabItem[], field: 'de' | 'target', n = 3, preferred: VocabItem[] = []): string[] {
  const ok = (p: VocabItem) => p.id !== item.id && p[field] !== item[field];
  const group = itemGroup(item);
  const sameGroup = group === 'custom' ? [] : pool.filter((p) => itemGroup(p) === group);
  // 1. gleiche Wortgruppe (Zahlen → nur Zahlen), 2. gleiche Lektion, 3. Rest
  const candidates = uniqBy(
    [...shuffle(sameGroup.filter(ok)), ...shuffle(preferred.filter(ok)), ...shuffle(pool.filter(ok))],
    (p) => p[field],
  );
  return candidates.slice(0, n).map((p) => p[field]);
}

function makeOptions(item: VocabItem, pool: VocabItem[], field: 'de' | 'target', preferred: VocabItem[] = []) {
  return shuffle([item[field], ...distractors(item, pool, field, 3, preferred)]);
}

function buildExercise(s: Sentence, pool: VocabItem[], others: Sentence[]): Exercise {
  const tokens = tokenize(s.target);
  const lower = new Set(tokens.map((t) => t.toLowerCase()));
  const extra = shuffle([
    ...others.flatMap((o) => tokenize(o.target)),
    ...pool.filter((p) => !p.target.includes(' ')).map((p) => p.target.replace(/[¿¡?!.,]/g, '')),
  ]).filter((t) => !lower.has(t.toLowerCase()));
  const distract = uniqBy(extra, (t) => t.toLowerCase()).slice(0, tokens.length > 4 ? 3 : 2);
  return { key: `build-${s.id}`, kind: 'build', sentence: s, tokens: shuffle([...tokens, ...distract]) };
}

export function itemExercise(kind: ExerciseKind, item: VocabItem, pool: VocabItem[], preferred: VocabItem[] = []): Exercise {
  switch (kind) {
    case 'mc':
    case 'listen':
      return { key: `${kind}-${item.id}`, kind, item, options: makeOptions(item, pool, 'de', preferred) };
    case 'mcReverse':
      return { key: `${kind}-${item.id}`, kind, item, options: makeOptions(item, pool, 'target', preferred) };
    default:
      return { key: `${kind}-${item.id}`, kind, item };
  }
}

/**
 * Erstellt eine abwechslungsreiche Runde (~10–12 Übungen):
 * neue Wörter → Erkennen, bekannte → Hören/Umkehren, sichere → Schreiben. Dazu Satzbau.
 */
export function buildSession(lesson: Lesson, progress: LangProgress, pool: VocabItem[], size = 8, opts: { noListen?: boolean } = {}): Exercise[] {
  const fullPool = pool.length >= 4 ? pool : [...pool, ...lesson.items];
  const ranked = shuffle(lesson.items).sort((a, b) => strength(progress.srs[a.id]) - strength(progress.srs[b.id]));
  const picked = ranked.slice(0, Math.min(size, ranked.length));
  const firstTime = !(progress.lessons[lesson.id]?.completions);

  const template: ExerciseKind[] = ['mc', 'mc', 'mcReverse', 'listen', 'mc', 'mcReverse', 'listen', 'write'];
  const easy: Exercise[] = [];
  const hard: Exercise[] = [];

  picked.forEach((item, i) => {
    const st = strength(progress.srs[item.id]);
    let kind: ExerciseKind;
    if (firstTime) kind = template[i % template.length];
    else if (st < 0.15) kind = (['mc', 'mcReverse', 'listen'] as const)[i % 3];
    else if (st < 0.45) kind = (['mcReverse', 'listen', 'write'] as const)[i % 3];
    else kind = (['write', 'listen', 'mcReverse', 'write'] as const)[i % 4];
    if (opts.noListen && kind === 'listen') kind = i % 2 ? 'mc' : 'mcReverse';
    const ex = itemExercise(kind, item, fullPool, lesson.items);
    (kind === 'write' ? hard : easy).push(ex);
  });

  // Mindestens eine Schreib-Challenge, wenn genug Wörter da sind
  if (!hard.length && easy.length >= 4) {
    const last = easy.pop()!;
    hard.push(itemExercise('write', last.item!, fullPool));
  }

  const sentences = shuffle(lesson.sentences).slice(0, 3);
  sentences.forEach((s) => hard.push(buildExercise(s, fullPool, lesson.sentences.filter((o) => o.id !== s.id))));

  return [...shuffle(easy), ...shuffle(hard)];
}
