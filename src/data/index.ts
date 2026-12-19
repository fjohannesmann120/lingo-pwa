import type { Course, Lang, Lesson, VocabItem } from '../types';
import { spanish } from './es';
import { russian } from './ru';

export const COURSES: Record<Lang, Course> = { es: spanish, ru: russian };

export const CUSTOM_LESSON_ID = 'custom';

export function customLesson(lang: Lang, custom: VocabItem[]): Lesson {
  return {
    id: CUSTOM_LESSON_ID,
    title: 'Meine Wörter',
    subtitle: lang === 'es' ? 'Deine eigene Sammlung' : 'Deine eigene Sammlung',
    icon: '✚',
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
