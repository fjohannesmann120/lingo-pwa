import type { AppState, Lang, LangProgress } from '../types';

const KEY = 'lingo.state.v1';

const emptyLang = (): LangProgress => ({
  xp: 0,
  lessons: {},
  srs: {},
  custom: [],
  skills: { read: 0, listen: 0, write: 0, build: 0, review: 0 },
});

export function defaultState(): AppState {
  return {
    version: 1,
    activeLang: 'es',
    settings: { dailyGoal: 50, sound: true, translit: true, confetti: true, autoSpeak: true, slowRate: 0.55, ignoreMute: true, silentUntil: 0 },
    langs: { es: emptyLang(), ru: emptyLang() },
    streak: { current: 0, longest: 0, lastDate: null },
    activity: {},
    achievements: {},
    stats: { lessonsCompleted: 0, perfectRounds: 0, answers: 0, correct: 0, bestCombo: 0, reviews: 0, cyrillicBest: 0, sessions: 0 },
    createdAt: Date.now(),
    lastBackupAt: null,
  };
}

/** Füllt fehlende Felder auf (robust gegen ältere/teilweise Backups). */
export function migrate(raw: unknown): AppState {
  const d = defaultState();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<AppState>;
  const lang = (l: Lang): LangProgress => {
    const src = (r.langs?.[l] ?? {}) as Partial<LangProgress>;
    return {
      ...emptyLang(),
      ...src,
      skills: { ...emptyLang().skills, ...(src.skills ?? {}) },
      custom: Array.isArray(src.custom) ? src.custom : [],
    };
  };
  return {
    ...d,
    ...r,
    version: 1,
    activeLang: r.activeLang === 'ru' ? 'ru' : 'es',
    settings: { ...d.settings, ...(r.settings ?? {}) },
    langs: { es: lang('es'), ru: lang('ru') },
    streak: { ...d.streak, ...(r.streak ?? {}) },
    activity: { ...(r.activity ?? {}) },
    achievements: { ...(r.achievements ?? {}) },
    stats: { ...d.stats, ...(r.stats ?? {}) },
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

export function saveState(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch (e) {
    console.warn('Speichern fehlgeschlagen', e);
  }
}

/** Bittet den Browser, den Speicher nicht automatisch zu löschen (Safari/iOS). */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    /* ignore */
  }
}

export function exportBackup(s: AppState) {
  const payload = { app: 'lingo-pwa', exportedAt: new Date().toISOString(), state: s };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `lingo-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function shareBackup(s: AppState): Promise<boolean> {
  const payload = { app: 'lingo-pwa', exportedAt: new Date().toISOString(), state: s };
  const file = new File([JSON.stringify(payload, null, 2)], `lingo-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'LINGO Backup' });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function readBackup(file: File): Promise<AppState> {
  const text = await file.text();
  const json = JSON.parse(text);
  const state = json?.app === 'lingo-pwa' ? json.state : json;
  if (!state || typeof state !== 'object' || !('langs' in state)) throw new Error('Keine gültige LINGO-Backup-Datei.');
  return migrate(state);
}
