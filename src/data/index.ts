import type { Course, Lang, Lesson, VocabItem } from '../types';
import { normalize, stripAccents } from '../lib/answer';
import { spanish } from './es';
import { russian } from './ru';
import { SPANISH_A1, SPANISH_BASE_TIPS } from './es-a1';
import { RUSSIAN_A1, RUSSIAN_BASE_TIPS } from './ru-a1';

/** Didaktische Reihenfolge der Lektionen (IDs bleiben stabil, nur die Anzeige wird sortiert). */
const ORDER = [
  'basics', 'greetings', 'intro', 'numbers', 'family', 'daily', 'home', 'colors', 'adjectives',
  'food', 'fruitveg', 'restaurant', 'shopping', 'clothes', 'time', 'clock', 'months', 'weather',
  'travel', 'transport', 'city', 'places', 'questions', 'verbs', 'verbs2', 'body', 'jobs',
  'hobbies', 'feelings', 'numbers2',
];
const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function assemble(base: Course, extra: Lesson[], tips: Record<string, string>): Course {
  const rank = (id: string) => {
    const i = ORDER.indexOf(id);
    return i === -1 ? 999 : i;
  };
  const lessons = [...base.lessons.map((l) => ({ ...l, tip: l.tip ?? tips[l.id] })), ...extra].sort(
    (a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || rank(a.id) - rank(b.id),
  );
  return { ...base, lessons };
}

export const COURSES: Record<Lang, Course> = {
  es: assemble(spanish, SPANISH_A1, SPANISH_BASE_TIPS),
  ru: assemble(russian, RUSSIAN_A1, RUSSIAN_BASE_TIPS),
};

export const CUSTOM_LESSON_ID = 'custom';

export function customLesson(lang: Lang, custom: VocabItem[]): Lesson {
  return {
    id: CUSTOM_LESSON_ID,
    title: 'Meine Wörter',
    subtitle: lang === 'es' ? 'Deine eigene Sammlung' : 'Deine eigene Sammlung',
    icon: '✚',
    level: 'A1',
    items: custom,
    sentences: [],
  };
}

export function allItems(lang: Lang, custom: VocabItem[] = []): VocabItem[] {
  return [...COURSES[lang].lessons.flatMap((l) => l.items), ...custom];
}

export function findLesson(lang: Lang, id: string, custom: VocabItem[]): Lesson | undefined {
  if (id === CUSTOM_LESSON_ID) return customLesson(lang, custom);
  return COURSES[lang].lessons.find((l) => l.id === id);
}

const ARTICLES = /^(el|la|los|las|un|una|unos|unas|lo)\s+/;
const key = (s: string) => stripAccents(normalize(s)).replace(ARTICLES, '');

/** Findet ein Lektionswort, das dem eingegebenen Wort entspricht (ohne Artikel/Akzente/Satzzeichen). */
export function findCourseMatch(lang: Lang, target: string): { item: VocabItem; lesson: Lesson } | null {
  const k = key(target);
  if (!k) return null;
  for (const lesson of COURSES[lang].lessons)
    for (const item of lesson.items) if (key(item.target) === k) return { item, lesson };
  return null;
}
