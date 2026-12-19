import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, Lang, Settings, SkillKey, VocabItem } from '../types';
import { loadState, saveState, requestPersistence } from '../lib/storage';
import { newCard, review } from '../lib/srs';
import { dayKey, daysBetween } from '../lib/date';
import { levelInfo, newlyUnlocked, type Achievement } from '../lib/gamification';
import { setIgnoreMuteSwitch, setSoundEnabled, sfx } from '../lib/sound';
import { setSpeechSilent } from '../lib/speech';
import { connectSync, disconnectSync, loadSyncConfig, mergeStates, syncNow as runSync } from '../lib/sync';

export interface SyncStatus {
  connected: boolean;
  login: string | null;
  lastSync: number | null;
  busy: boolean;
  error: string | null;
}

/** Nur die Lerndaten – Einstellungen sind gerätespezifisch. */
const syncFingerprint = (s: AppState) => JSON.stringify([s.langs, s.streak, s.activity, s.achievements, s.stats]);


export interface Toast {
  id: number;
  title: string;
  desc?: string;
  icon?: string;
  tone?: 'achievement' | 'level' | 'info' | 'error';
}

export interface SessionResult {
  lang: Lang;
  xp: number;
  lessonId?: string;
  score?: number; // 0..1
  perfect?: boolean;
  bestCombo?: number;
  reviews?: number;
  cyrillicScore?: number;
  countsAsLesson?: boolean;
}

export interface CommitOutcome {
  achievements: Achievement[];
  levelUp: number | null;
  goalReached: boolean;
}

interface Store {
  state: AppState;
  lang: Lang;
  setLang: (l: Lang) => void;
  updateSettings: (p: Partial<Settings>) => void;
  recordAnswer: (lang: Lang, itemId: string | null, quality: number, skill?: SkillKey) => void;
  commitSession: (r: SessionResult) => CommitOutcome;
  addCustom: (lang: Lang, item: Omit<VocabItem, 'id' | 'custom'>) => void;
  removeCustom: (lang: Lang, id: string) => void;
  replaceState: (s: AppState) => void;
  markBackup: () => void;
  /** Lektionswort sofort zur Wiederholung fällig machen */
  markDue: (lang: Lang, itemId: string) => void;
  sync: SyncStatus;
  syncNow: () => Promise<void>;
  connectCloud: (token: string) => Promise<void>;
  disconnectCloud: () => void;
  toasts: Toast[];
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
}

const Ctx = createContext<Store | null>(null);

function addXp(d: AppState, lang: Lang, xp: number) {
  if (xp <= 0) return;
  const today = dayKey();
  d.langs[lang].xp += xp;
  d.activity[today] = (d.activity[today] ?? 0) + xp;
  const last = d.streak.lastDate;
  if (last !== today) {
    d.streak.current = last && daysBetween(last, today) === 1 ? d.streak.current + 1 : 1;
    d.streak.lastDate = today;
    d.streak.longest = Math.max(d.streak.longest, d.streak.current);
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;
  const toastId = useRef(1);

  useEffect(() => {
    void requestPersistence();
  }, []);

  // Speichern (leicht entprellt) + beim Verlassen sofort
  useEffect(() => {
    const t = setTimeout(() => saveState(state), 150);
    return () => clearTimeout(t);
  }, [state]);
  useEffect(() => {
    const flush = () => saveState(stateRef.current);
    const onVis = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Leise-Modus: Effekte & automatisches Vorlesen aus; läuft zur eingestellten Zeit von selbst ab
  const silentUntil = state.settings.silentUntil;
  const [, forceTick] = useState(0);
  const silentNow = silentUntil > Date.now();
  useEffect(() => {
    setSoundEnabled(state.settings.sound && !silentNow);
    setSpeechSilent(silentNow);
    if (!silentNow) return;
    const ms = Math.min(silentUntil - Date.now(), 2 ** 31 - 1);
    const t = setTimeout(() => forceTick((n) => n + 1), ms + 50);
    return () => clearTimeout(t);
  }, [state.settings.sound, silentUntil, silentNow]);
  useEffect(() => setIgnoreMuteSwitch(state.settings.ignoreMute), [state.settings.ignoreMute]);

  const mutate = useCallback((fn: (d: AppState) => void) => {
    const d = structuredClone(stateRef.current);
    fn(d);
    stateRef.current = d;
    setState(d);
    return d;
  }, []);

  // ── Cloud-Sync (privates GitHub-Gist) ──
  const syncStatusFromCfg = (): SyncStatus => {
    const c = loadSyncConfig();
    return { connected: !!c, login: c?.login ?? null, lastSync: c?.lastSync ?? null, busy: false, error: null };
  };
  const [sync, setSync] = useState<SyncStatus>(syncStatusFromCfg);
  const syncing = useRef(false);
  const lastSynced = useRef<string | null>(null);

  const syncNow = useCallback(async () => {
    if (syncing.current || !loadSyncConfig() || !navigator.onLine) return;
    syncing.current = true;
    setSync((s) => ({ ...s, busy: true }));
    try {
      const merged = await runSync(stateRef.current);
      // Änderungen, die während des Hochladens passiert sind, nicht verlieren
      const next = mergeStates(stateRef.current, merged);
      lastSynced.current = syncFingerprint(next);
      if (syncFingerprint(next) !== syncFingerprint(stateRef.current)) {
        stateRef.current = next;
        setState(next);
      }
      setSync({ ...syncStatusFromCfg(), error: null });
    } catch (e) {
      setSync((s) => ({ ...s, busy: false, error: e instanceof Error ? e.message : 'Sync fehlgeschlagen' }));
    } finally {
      syncing.current = false;
    }
  }, []);

  // beim Start, beim Zurückkehren in die App und kurz nach jeder Änderung
  useEffect(() => {
    void syncNow();
    const onVis = () => document.visibilityState === 'visible' && void syncNow();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('online', onVis);
    };
  }, [syncNow]);
  useEffect(() => {
    if (!sync.connected || syncFingerprint(state) === lastSynced.current) return;
    const t = setTimeout(() => void syncNow(), 5000);
    return () => clearTimeout(t);
  }, [state, sync.connected, syncNow]);

  const connectCloud = useCallback(
    async (token: string) => {
      setSync((s) => ({ ...s, busy: true, error: null }));
      try {
        await connectSync(token, stateRef.current);
      } catch (e) {
        setSync((s) => ({ ...s, busy: false, error: e instanceof Error ? e.message : 'Verbindung fehlgeschlagen' }));
        throw e;
      }
      setSync(syncStatusFromCfg());
      await syncNow();
    },
    [syncNow],
  );
  const disconnectCloud = useCallback(() => {
    disconnectSync();
    lastSynced.current = null;
    setSync(syncStatusFromCfg());
  }, []);

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = toastId.current++;
    setToasts((ts) => [...ts, { ...t, id }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4200);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((ts) => ts.filter((x) => x.id !== id)), []);

  const unlock = useCallback(
    (d: AppState) => {
      const fresh = newlyUnlocked(d);
      fresh.forEach((a) => (d.achievements[a.id] = Date.now()));
      return fresh;
    },
    [],
  );

  const commitSession = useCallback(
    (r: SessionResult): CommitOutcome => {
      const before = stateRef.current;
      const lvlBefore = levelInfo(before.langs[r.lang].xp).level;
      const goalBefore = (before.activity[dayKey()] ?? 0) >= before.settings.dailyGoal;
      let fresh: Achievement[] = [];
      const d = mutate((d) => {
        addXp(d, r.lang, Math.round(r.xp));
        d.stats.sessions += 1;
        if (r.bestCombo) d.stats.bestCombo = Math.max(d.stats.bestCombo, r.bestCombo);
        if (r.reviews) d.stats.reviews += r.reviews;
        if (r.cyrillicScore != null) d.stats.cyrillicBest = Math.max(d.stats.cyrillicBest, r.cyrillicScore);
        if (r.countsAsLesson && r.lessonId) {
          d.stats.lessonsCompleted += 1;
          if (r.perfect) d.stats.perfectRounds += 1;
          const lp = d.langs[r.lang].lessons[r.lessonId] ?? { completions: 0, bestScore: 0, lastPlayed: 0 };
          lp.completions += 1;
          lp.bestScore = Math.max(lp.bestScore, r.score ?? 0);
          lp.lastPlayed = Date.now();
          d.langs[r.lang].lessons[r.lessonId] = lp;
        }
        fresh = unlock(d);
      });
      const lvlAfter = levelInfo(d.langs[r.lang].xp).level;
      const goalReached = !goalBefore && (d.activity[dayKey()] ?? 0) >= d.settings.dailyGoal;
      if (lvlAfter > lvlBefore) {
        setTimeout(() => sfx.levelUp(), 500);
        pushToast({ title: `Level ${lvlAfter} erreicht!`, desc: 'Weiter so. Dein Rang wächst.', icon: '▲', tone: 'level' });
      }
      if (goalReached) pushToast({ title: 'Tagesziel erreicht', desc: `${d.settings.dailyGoal} XP geschafft`, icon: '◎', tone: 'info' });
      fresh.forEach((a, i) => setTimeout(() => pushToast({ title: a.title, desc: a.desc, icon: a.icon, tone: 'achievement' }), 300 + i * 600));
      return { achievements: fresh, levelUp: lvlAfter > lvlBefore ? lvlAfter : null, goalReached };
    },
    [mutate, pushToast, unlock],
  );

  const store = useMemo<Store>(
    () => ({
      state,
      lang: state.activeLang,
      setLang: (l) => mutate((d) => void (d.activeLang = l)),
      updateSettings: (p) => mutate((d) => void Object.assign(d.settings, p)),
      recordAnswer: (lang, itemId, quality, skill) =>
        mutate((d) => {
          const lp = d.langs[lang];
          if (itemId) lp.srs[itemId] = review(lp.srs[itemId], quality);
          d.stats.answers += 1;
          if (quality >= 3) {
            d.stats.correct += 1;
            if (skill) lp.skills[skill] += 1;
          }
        }),
      commitSession,
      addCustom: (lang, item) => {
        let fresh: Achievement[] = [];
        mutate((d) => {
          const id = `${lang}.custom.${Date.now().toString(36)}`;
          d.langs[lang].custom.push({ ...item, id, custom: true });
          d.langs[lang].srs[id] = newCard(); // sofort im Smart-Review fällig
          fresh = unlock(d);
        });
        fresh.forEach((a) => pushToast({ title: a.title, desc: a.desc, icon: a.icon, tone: 'achievement' }));
      },
      removeCustom: (lang, id) =>
        mutate((d) => {
          d.langs[lang].custom = d.langs[lang].custom.filter((c) => c.id !== id);
          delete d.langs[lang].srs[id];
          d.langs[lang].deleted = [...(d.langs[lang].deleted ?? []), id];
        }),
      replaceState: (s) => mutate((d) => void Object.assign(d, s)),
      markBackup: () => mutate((d) => void (d.lastBackupAt = Date.now())),
      markDue: (lang, itemId) =>
        mutate((d) => {
          const c = d.langs[lang].srs[itemId];
          d.langs[lang].srs[itemId] = c ? { ...c, due: Date.now() } : newCard();
        }),
      sync,
      syncNow,
      connectCloud,
      disconnectCloud,
      toasts,
      pushToast,
      dismissToast,
    }),
    [state, toasts, mutate, commitSession, pushToast, dismissToast, unlock, sync, syncNow, connectCloud, disconnectCloud],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider fehlt');
  return s;
}
