import type { Lang, Lesson } from '../types';

type RawItem = [target: string, de: string, note?: string];
type RawSentence = [target: string, de: string];

/** Kompakter Builder für Lektionen mit stabilen IDs (wichtig für SRS & Backups). */
export function lesson(
  lang: Lang,
  id: string,
  title: string,
  subtitle: string,
  icon: string,
  items: RawItem[],
  sentences: RawSentence[],
): Lesson {
  return {
    id,
    title,
    subtitle,
    icon,
    items: items.map(([target, de, note], i) => ({ id: `${lang}.${id}.${i}`, target, de, note })),
    sentences: sentences.map(([target, de], i) => ({ id: `${lang}.${id}.s${i}`, target, de })),
  };
}
