// Automatische Synchronisierung über ein privates GitHub-Gist (kein eigener Server nötig).
// Der Zugangsschlüssel (Token) bleibt nur auf diesem Gerät und landet nie im Lernstand oder in Backups.
import type { AppState, Lang, LangProgress, SrsCard } from '../types';
import { migrate } from './storage';

const CFG_KEY = 'lingo.sync.v1';
const FILE = 'lingo-sync.json';
const API = 'https://api.github.com';

export interface SyncConfig {
  token: string;
  gistId: string;
  login: string;
  lastSync: number | null;
}

export function loadSyncConfig(): SyncConfig | null {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    return raw ? (JSON.parse(raw) as SyncConfig) : null;
  } catch {
    return null;
  }
}

function saveSyncConfig(c: SyncConfig | null) {
  if (c) localStorage.setItem(CFG_KEY, JSON.stringify(c));
  else localStorage.removeItem(CFG_KEY);
}

export function disconnectSync() {
  saveSyncConfig(null);
}

async function gh<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(API + path, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
    cache: 'no-store',
  });
  if (res.status === 401) throw new Error('Token ungültig oder abgelaufen.');
  if (res.status === 403 || res.status === 404) throw new Error('Kein Zugriff – hat der Token das Recht „gist“?');
  if (!res.ok) throw new Error(`GitHub antwortet mit Fehler ${res.status}.`);
  return (await res.json()) as T;
}

interface GistFile { content?: string; truncated?: boolean; raw_url?: string }
interface Gist { id: string; html_url: string; files: Record<string, GistFile> }

const payload = (s: AppState) => JSON.stringify({ app: 'lingo-pwa', syncedAt: new Date().toISOString(), state: s });

/** Verbindet mit GitHub: findet ein vorhandenes LINGO-Gist oder legt ein neues, privates an. */
export async function connectSync(token: string, local: AppState): Promise<SyncConfig> {
  const t = token.trim();
  const user = await gh<{ login: string }>(t, '/user');
  const gists = await gh<Gist[]>(t, '/gists?per_page=100');
  let gist = gists.find((g) => FILE in g.files);
  if (!gist) {
    gist = await gh<Gist>(t, '/gists', {
      method: 'POST',
      body: JSON.stringify({ description: 'LINGO – Lernstand (automatische Synchronisierung)', public: false, files: { [FILE]: { content: payload(local) } } }),
    });
  }
  const cfg: SyncConfig = { token: t, gistId: gist.id, login: user.login, lastSync: null };
  saveSyncConfig(cfg);
  return cfg;
}

async function pull(cfg: SyncConfig): Promise<AppState | null> {
  const gist = await gh<Gist>(cfg.token, `/gists/${cfg.gistId}`);
  const f = gist.files[FILE];
  if (!f) return null;
  let text = f.content ?? '';
  if (f.truncated && f.raw_url) text = await (await fetch(f.raw_url, { cache: 'no-store' })).text();
  if (!text) return null;
  const json = JSON.parse(text);
  return migrate(json?.state ?? json);
}

async function push(cfg: SyncConfig, s: AppState) {
  await gh(cfg.token, `/gists/${cfg.gistId}`, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: payload(s) } } }) });
}

/** Holt den Online-Stand, führt ihn mit dem lokalen zusammen und lädt das Ergebnis hoch. */
export async function syncNow(local: AppState): Promise<AppState> {
  const cfg = loadSyncConfig();
  if (!cfg) return local;
  const remote = await pull(cfg);
  const merged = remote ? mergeStates(local, remote) : local;
  await push(cfg, merged);
  saveSyncConfig({ ...cfg, lastSync: Date.now() });
  return merged;
}

// ───────────── Zusammenführen ─────────────
const maxRec = (a: Record<string, number>, b: Record<string, number>) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
  return out;
};

function mergeLang(a: LangProgress, b: LangProgress): LangProgress {
  const srs: Record<string, SrsCard> = { ...a.srs };
  for (const [id, card] of Object.entries(b.srs)) {
    const mine = srs[id];
    if (!mine || card.lastSeen > mine.lastSeen) srs[id] = card; // die zuletzt geübte Karte gewinnt
  }
  const lessons = { ...a.lessons };
  for (const [id, lp] of Object.entries(b.lessons)) {
    const m = lessons[id];
    lessons[id] = m
      ? { completions: Math.max(m.completions, lp.completions), bestScore: Math.max(m.bestScore, lp.bestScore), lastPlayed: Math.max(m.lastPlayed, lp.lastPlayed) }
      : lp;
  }
  const deleted = [...new Set([...(a.deleted ?? []), ...(b.deleted ?? [])])];
  const customMap = new Map([...b.custom, ...a.custom].map((c) => [c.id, c]));
  for (const id of deleted) {
    customMap.delete(id);
    delete srs[id];
  }
  return {
    xp: Math.max(a.xp, b.xp),
    lessons,
    srs,
    custom: [...customMap.values()],
    skills: maxRec(a.skills, b.skills) as LangProgress['skills'],
    deleted,
  };
}

export function mergeStates(local: AppState, remote: AppState): AppState {
  const later = (local.streak.lastDate ?? '') >= (remote.streak.lastDate ?? '') ? local : remote;
  const achievements = { ...remote.achievements };
  for (const [k, v] of Object.entries(local.achievements)) achievements[k] = Math.min(achievements[k] ?? v, v);
  return {
    ...local, // Einstellungen & aktive Sprache bleiben gerätespezifisch
    langs: { es: mergeLang(local.langs.es, remote.langs.es), ru: mergeLang(local.langs.ru, remote.langs.ru) } as Record<Lang, LangProgress>,
    streak: {
      lastDate: later.streak.lastDate,
      current: local.streak.lastDate === remote.streak.lastDate ? Math.max(local.streak.current, remote.streak.current) : later.streak.current,
      longest: Math.max(local.streak.longest, remote.streak.longest),
    },
    activity: maxRec(local.activity, remote.activity),
    achievements,
    stats: maxRec(local.stats as unknown as Record<string, number>, remote.stats as unknown as Record<string, number>) as unknown as AppState['stats'],
    createdAt: Math.min(local.createdAt, remote.createdAt),
    lastBackupAt: Math.max(local.lastBackupAt ?? 0, remote.lastBackupAt ?? 0) || null,
  };
}
