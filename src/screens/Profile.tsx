import { useRef, useState } from 'react';
import { useStore } from '../state/store';
import { COURSES } from '../data';
import { ACHIEVEMENTS, currentStreak, levelInfo, rankFor, totalXp, learnedCount, isSilent, silentLabel, SILENT_FOREVER } from '../lib/gamification';
import { exportBackup, readBackup, shareBackup, defaultState } from '../lib/storage';
import { speak, speechSupported, hasVoiceFor, voicesFor, unlockSpeech } from '../lib/speech';
import { sfx, unlockAudio, audioState, audioSessionSupported } from '../lib/sound';
import { fireConfetti } from '../components/Confetti';
import { SectionHeader, SegmentBar } from '../components/ui';
import { StreakCalendar } from '../components/Widgets';
import { IconCalendar, IconDownload, IconGear, IconTrophy, IconUpload, IconFlame } from '../components/Icons';
import type { Lang } from '../types';

function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string }) {
  return (
    <button onClick={() => onChange(!checked)} className="flex w-full items-center gap-4 px-4 py-3.5 text-left" role="switch" aria-checked={checked}>
      <span className="flex-1">
        <span className="block text-[15px] font-medium">{label}</span>
        {desc && <span className="block text-[13px] text-ink-400">{desc}</span>}
      </span>
      <span className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition ${checked ? 'bg-go' : 'bg-ink-600'}`}>
        <span className={`absolute top-[3px] h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? 'left-[23px]' : 'left-[3px]'}`} />
      </span>
    </button>
  );
}

const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=LINGO%20Sync';

function ago(ts: number) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'gerade eben';
  if (m < 60) return `vor ${m} Min.`;
  const h = Math.round(m / 60);
  if (h < 24) return `vor ${h} Std.`;
  return new Date(ts).toLocaleDateString('de-DE');
}

function CloudSync() {
  const { sync, syncNow, connectCloud, disconnectCloud, pushToast } = useStore();
  const [token, setToken] = useState('');
  const [open, setOpen] = useState(false);

  if (sync.connected) {
    return (
      <div className="space-y-3 rounded-2xl border border-go/30 bg-go/5 p-4">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${sync.error ? 'bg-bad' : 'bg-go'} ${sync.busy ? 'animate-pulse' : ''}`} />
          <span className="label-strong">Cloud-Sync aktiv</span>
          <span className="ml-auto font-mono text-[11px] text-ink-500">@{sync.login}</span>
        </div>
        <p className="text-sm text-ink-400">
          Dein Lernstand wird automatisch in einem privaten GitHub-Gist gespeichert – beim Öffnen der App und nach jeder Übung. Auf anderen Geräten einfach denselben Token eintragen.
        </p>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-500">
          Zuletzt: <span className="text-go">{sync.busy ? 'synchronisiere …' : sync.lastSync ? ago(sync.lastSync) : 'noch nie'}</span>
        </p>
        {sync.error && <p className="text-sm text-bad">{sync.error}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost" disabled={sync.busy} onClick={() => void syncNow()}>
            Jetzt synchronisieren
          </button>
          <button
            className="btn-ghost text-ink-400"
            onClick={() => {
              if (confirm('Cloud-Sync auf diesem Gerät trennen? Dein Lernstand bleibt hier und im Gist erhalten.')) disconnectCloud();
            }}
          >
            Trennen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-ink-700 p-4">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-ink-500" />
        <span className="label-strong">Cloud-Sync (GitHub)</span>
      </div>
      <p className="text-sm text-ink-400">
        Automatisch sichern & zwischen iPhone, iPad und Mac abgleichen – ohne Export/Import. Gespeichert wird in einem privaten Gist in deinem GitHub-Konto.
      </p>
      {!open ? (
        <button className="btn-primary w-full" onClick={() => setOpen(true)}>
          Einrichten
        </button>
      ) : (
        <div className="space-y-3">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-300">
            <li>
              <a className="text-glow underline" href={TOKEN_URL} target="_blank" rel="noreferrer">
                Token bei GitHub erstellen
              </a>{' '}
              (Haken nur bei <span className="font-mono">gist</span>, Ablauf z. B. „No expiration“).
            </li>
            <li>Token kopieren und hier einfügen.</li>
          </ol>
          <input
            type="password"
            autoComplete="off"
            className="input w-full font-mono"
            placeholder="ghp_… oder github_pat_…"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          {sync.error && <p className="text-sm text-bad">{sync.error}</p>}
          <button
            className="btn-primary w-full"
            disabled={sync.busy || token.trim().length < 20}
            onClick={async () => {
              try {
                await connectCloud(token);
                setToken('');
                pushToast({ title: 'Cloud-Sync verbunden', desc: 'Dein Lernstand wird ab jetzt automatisch gesichert.', icon: '↻', tone: 'info' });
              } catch {
                /* Fehler wird angezeigt */
              }
            }}
          >
            {sync.busy ? 'Verbinde …' : 'Verbinden'}
          </button>
          <p className="text-[12px] text-ink-500">Der Token bleibt nur auf diesem Gerät und ist in keinem Backup enthalten. Er kann nur Gists lesen/schreiben.</p>
        </div>
      )}
    </div>
  );
}

export function Profile() {
  const { state, updateSettings, replaceState, pushToast, markBackup, sync, disconnectCloud } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [goalInput, setGoalInput] = useState(String(state.settings.dailyGoal));
  const streak = currentStreak(state);
  const s = state.stats;
  const accuracy = s.answers ? Math.round((s.correct / s.answers) * 100) : 0;
  const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  const backupAge = state.lastBackupAt ? Math.floor((Date.now() - state.lastBackupAt) / 86_400_000) : null;

  const onImport = async (file?: File) => {
    if (!file) return;
    try {
      const next = await readBackup(file);
      if (!confirm('Backup importieren? Dein aktueller Lernstand auf diesem Gerät wird ersetzt.')) return;
      replaceState(next);
      pushToast({ title: 'Backup importiert', desc: `${totalXp(next)} XP wiederhergestellt`, icon: '↓', tone: 'info' });
    } catch (e) {
      pushToast({ title: 'Import fehlgeschlagen', desc: (e as Error).message, icon: '!', tone: 'error' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onExport = async () => {
    // iOS: Teilen-Dialog (in Dateien sichern, AirDrop an den Mac …); sonst Download
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch && (await shareBackup(state))) {
      markBackup();
      return;
    }
    exportBackup(state);
    markBackup();
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="label">Profil & Fortschritt</p>
        <h1 className="mt-1 text-[34px] font-extrabold leading-none tracking-tight">Dein Stand</h1>
      </div>

      {/* Streak – große, dünne Ziffern */}
      <section className="card flex items-center justify-between overflow-hidden px-5 py-5">
        <div>
          <p className="text-[13px] text-ink-400">Heute, {streak > 0 ? 'Streak aktiv' : 'Streak starten'}</p>
          <p className="flex items-center gap-2 text-[26px] font-semibold">
            <IconFlame size={22} className={streak > 0 ? 'text-xp' : 'text-ink-500'} /> Tage
          </p>
          <p className="mt-1 font-mono text-[11px] text-ink-500">Rekord: {state.streak.longest}</p>
        </div>
        <span className="text-[84px] font-extralight leading-none tracking-tight tabular-nums">{String(streak).padStart(2, '0')}</span>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { v: totalXp(state).toLocaleString('de-DE'), l: 'XP gesamt' },
          { v: `${accuracy}%`, l: 'Genauigkeit' },
          { v: s.lessonsCompleted, l: 'Lektionen' },
        ].map((x) => (
          <div key={x.l} className="card p-4">
            <p className="text-[26px] font-light leading-none tracking-tight">{x.v}</p>
            <p className="label mt-2 !text-[9px]">{x.l}</p>
          </div>
        ))}
      </div>

      {/* Sprachen */}
      <div className="grid gap-3 sm:grid-cols-2">
        {(['es', 'ru'] as Lang[]).map((l) => {
          const info = levelInfo(state.langs[l].xp);
          const rank = rankFor(info.level);
          return (
            <div key={l} className="card p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="text-lg">{COURSES[l].flag}</span>
                  {COURSES[l].nativeName}
                </span>
                <span className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black text-black" style={{ background: rank.color }}>{rank.name}</span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-black text-steel">LV</span>
                <span className="text-[34px] font-black leading-none">{info.level}</span>
                <span className="ml-auto font-mono text-[11px] text-ink-400">{state.langs[l].xp} XP · {learnedCount(state, l)} Wörter</span>
              </div>
              <div className="mt-3"><SegmentBar value={info.pct} segments={10} /></div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <SectionHeader icon={<IconCalendar size={18} />} title="Streak-Kalender" />
          <div className="p-4"><StreakCalendar activity={state.activity} goal={state.settings.dailyGoal} /></div>
        </section>

        <section className="card overflow-hidden">
          <SectionHeader icon={<IconTrophy size={18} />} title="Erfolge" right={<span className="font-mono text-[11px] text-ink-500">{unlocked}/{ACHIEVEMENTS.length}</span>} />
          <div className="grid grid-cols-3 gap-2 p-4 sm:grid-cols-4">
            {ACHIEVEMENTS.map((a) => {
              const got = !!state.achievements[a.id];
              return (
                <div key={a.id} className={`flex flex-col items-center rounded-2xl border p-2.5 text-center ${got ? 'border-xp/30 bg-xp/[0.07]' : 'border-white/5 opacity-45'}`} title={a.desc}>
                  <span className={`grid h-11 w-11 place-items-center rounded-xl font-mono text-[15px] font-bold ${got ? 'bg-gradient-to-br from-xp to-xp-soft text-black shadow-xpglow' : 'bg-white/5 text-ink-400'}`}>
                    {a.icon}
                  </span>
                  <span className="mt-2 text-[11px] font-semibold leading-tight">{a.title}</span>
                  <span className="mt-0.5 text-[10px] leading-tight text-ink-500">{a.desc}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Einstellungen */}
      <section className="card overflow-hidden">
        <SectionHeader icon={<IconGear size={18} />} title="Einstellungen" />
        <div className="px-4 py-4">
          <p className="text-[15px] font-medium">Tägliches XP-Ziel</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[20, 50, 100, 150, 250].map((g) => (
              <button
                key={g}
                onClick={() => { updateSettings({ dailyGoal: g }); setGoalInput(String(g)); }}
                className={`rounded-xl border px-3.5 py-2 font-mono text-sm transition ${state.settings.dailyGoal === g ? 'border-xp bg-xp text-black' : 'border-white/10 text-ink-300'}`}
              >
                {g}
              </button>
            ))}
            <input
              type="number"
              inputMode="numeric"
              min={5}
              max={2000}
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              onBlur={() => {
                const n = Math.max(5, Math.min(2000, Number(goalInput) || 50));
                setGoalInput(String(n));
                updateSettings({ dailyGoal: n });
              }}
              className="input !w-24 !py-2 font-mono"
              aria-label="Eigenes Tagesziel"
            />
          </div>
        </div>
        <div className="divide-y divide-white/[0.05] border-t border-white/[0.05]">
          <Toggle
            checked={isSilent(state)}
            onChange={(v) => updateSettings({ silentUntil: v ? SILENT_FOREVER : 0 })}
            label="Leise-Modus (Bus, Bahn …)"
            desc={isSilent(state) ? `Aktiv ${silentLabel(state)} – keine Hörübungen, kein automatisches Vorlesen` : 'Keine Hörübungen und kein Ton – 🔊 funktioniert weiter auf Tipp'}
          />
          <Toggle checked={state.settings.sound} onChange={(v) => { updateSettings({ sound: v }); if (v) setTimeout(() => sfx.correct(), 50); }} label="Sound-Effekte" desc="Dezente Töne über die Web Audio API" />
          <Toggle
            checked={state.settings.ignoreMute}
            onChange={(v) => updateSettings({ ignoreMute: v })}
            label="Auch im Stumm-Modus"
            desc={audioSessionSupported() ? 'Ton trotz Stumm-Schalter (pausiert dafür Musik anderer Apps)' : 'Nicht unterstützt: Stumm-Schalter am iPhone ausschalten'}
          />
          <SoundTest />
          <Toggle checked={state.settings.confetti} onChange={(v) => { updateSettings({ confetti: v }); if (v) fireConfetti(0.5); }} label="Konfetti & Animationen" />
          <Toggle checked={state.settings.translit} onChange={(v) => updateSettings({ translit: v })} label="Russische Lautschrift" desc="Привет → Priwet" />
          <Toggle checked={state.settings.autoSpeak} onChange={(v) => updateSettings({ autoSpeak: v })} label="Automatisch vorlesen" desc="Wörter beim Erscheinen aussprechen" />
          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-medium">Langsames Tempo</span>
              <span className="font-mono text-sm text-ink-400">{state.settings.slowRate.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={0.85}
              step={0.05}
              value={state.settings.slowRate}
              onChange={(e) => updateSettings({ slowRate: Number(e.target.value) })}
              className="mt-3 w-full accent-[#f59a2b]"
            />
            <div className="mt-2 flex gap-2">
              <button className="chip" onClick={() => speak('Hola, ¿qué tal?', 'es-ES', { slow: true, slowRate: state.settings.slowRate, force: true })}>🇪🇸 Test</button>
              <button className="chip" onClick={() => speak('Привет, как дела?', 'ru-RU', { slow: true, slowRate: state.settings.slowRate, force: true })}>🇷🇺 Test</button>
            </div>
            {speechSupported() ? (
              (!hasVoiceFor('es-ES') || !hasVoiceFor('ru-RU')) && (
                <p className="mt-2 text-xs text-ink-500">
                  Tipp: Fehlt eine Stimme, lade sie unter iOS „Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen“ bzw. macOS „Systemeinstellungen → Bedienungshilfen → Gesprochene Inhalte“.
                </p>
              )
            ) : (
              <p className="mt-2 text-xs text-bad">Dieser Browser unterstützt keine Sprachausgabe.</p>
            )}
          </div>
        </div>
      </section>

      {/* Backup */}
      <section className="card overflow-hidden">
        <SectionHeader icon={<IconDownload size={18} />} title="Backup & Sync" />
        <div className="space-y-3 p-4">
          <CloudSync />
          <p className="pt-1 text-sm text-ink-400">
            {sync.connected
              ? 'Zusätzlich kannst du jederzeit eine Backup-Datei exportieren – nötig ist das mit Cloud-Sync aber nicht.'
              : 'Ohne Cloud-Sync liegt alles nur auf diesem Gerät. Exportiere dann regelmäßig ein Backup, z. B. per AirDrop vom iPhone auf den Mac, und importiere es dort.'}
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-500">
            Letztes Backup:{' '}
            <span className={backupAge === null || backupAge > 14 ? 'text-xp-soft' : 'text-go'}>
              {backupAge === null ? 'noch nie' : backupAge === 0 ? 'heute' : backupAge === 1 ? 'gestern' : `vor ${backupAge} Tagen`}
            </span>
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button className="btn-primary" onClick={onExport}>
              <IconDownload size={18} /> Backup exportieren
            </button>
            <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
              <IconUpload size={18} /> Backup importieren
            </button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} />
          <button
            className="w-full pt-2 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-ink-500 hover:text-bad"
            onClick={() => {
              if (confirm('Wirklich ALLE Fortschritte löschen? Das kann nicht rückgängig gemacht werden.') && confirm('Letzte Chance: Hast du ein Backup?')) {
                if (sync.connected) disconnectCloud(); // sonst käme der alte Stand aus der Cloud zurück
                replaceState(defaultState());
                pushToast({ title: 'Zurückgesetzt', desc: 'Neustart. Viel Erfolg!', icon: '↺', tone: 'info' });
              }
            }}
          >
            Alles zurücksetzen
          </button>
        </div>
      </section>

      <section className="card-flat p-4 text-sm text-ink-400">
        <p className="label-strong mb-2">Auf dem iPhone installieren</p>
        Öffne die App in Safari → Teilen-Symbol → „Zum Home-Bildschirm“. Danach startet LINGO im Vollbild wie eine native App.
      </section>
    </div>
  );
}

function SoundTest() {
  const [info, setInfo] = useState<string[] | null>(null);
  const run = () => {
    // Läuft direkt im Klick → zählt als Nutzer-Geste und entsperrt iOS
    unlockAudio();
    unlockSpeech();
    sfx.complete();
    setTimeout(() => speak('Hola, ¿qué tal?', 'es-ES', { force: true }), 700);
    setTimeout(() => speak('Привет, как дела?', 'ru-RU', { force: true }), 2400);
    setTimeout(() => {
      const es = voicesFor('es-ES');
      const ru = voicesFor('ru-RU');
      setInfo([
        `Audio: ${audioState()}`,
        `Sprachausgabe: ${speechSupported() ? 'verfügbar' : 'nicht verfügbar'}`,
        `Stimmen Spanisch: ${es.length ? es.slice(0, 3).map((v) => v.name).join(', ') : 'keine gefunden'}`,
        `Stimmen Russisch: ${ru.length ? ru.slice(0, 3).map((v) => v.name).join(', ') : 'keine gefunden'}`,
        `Stumm-Modus-Umgehung: ${audioSessionSupported() ? 'unterstützt' : 'nicht unterstützt (iOS < 17)'}`,
      ]);
    }, 400);
  };
  return (
    <div className="px-4 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <span>
          <span className="block text-[15px] font-medium">Ton-Test</span>
          <span className="block text-[13px] text-ink-400">Spielt Effekt, Spanisch und Russisch ab</span>
        </span>
        <button className="btn-ghost !px-4 !py-2" onClick={run}>Testen</button>
      </div>
      {info && (
        <ul className="mt-3 space-y-1 rounded-xl bg-white/[0.03] p-3 font-mono text-[11px] text-ink-300">
          {info.map((l) => <li key={l}>{l}</li>)}
        </ul>
      )}
    </div>
  );
}
