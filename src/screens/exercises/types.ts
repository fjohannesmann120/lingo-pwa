import type { Exercise, Lang } from '../../types';

export interface ExerciseResult {
  correct: boolean;
  /** SRS-Qualität 0–5 */
  quality: number;
  /** Korrekte Lösung zur Anzeige */
  solution: string;
  /** Zusatzhinweis, z. B. „Achte auf die Akzente“ */
  note?: string;
}

export interface ExerciseProps {
  ex: Exercise;
  lang: Lang;
  locked: boolean;
  onResult: (r: ExerciseResult) => void;
  /** Nur bei Hörübungen: „Kann gerade nicht hören“ */
  onCantListen?: () => void;
}
