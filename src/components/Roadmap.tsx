import { useState } from 'react';
import { useStore } from '../state/store';
import { COURSES } from '../data';
import { currentLevel, roadmap, LEVEL_DONE, type LevelProgress } from '../lib/cefr';
import { ProgressBar, Sheet } from './ui';
import { IconCheck, IconChevronRight } from './Icons';

/** Fortschrittsring mit Beschriftung in der Mitte */
export function ProgressRing({ pct, size = 34, stroke = 3, children, color = '#f59a2b' }: { pct: number; size?: number; stroke?: number; children?: React.ReactNode; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(1, pct)))}
          style={{ transition: 'stroke-dashoffset .8s ease' }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center">{children}</span>
    </span>
  );
}

/** Kleines Symbol für die Kopfzeile: aktuelles Niveau + Fortschritt */
export function RoadmapChip({ withLabel = false }: { withLabel?: boolean }) {
  const { state, lang } = useStore();
  const [open, setOpen] = useState(false);
  const cur = currentLevel(state, lang);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-0.5 pl-0.5 pr-2.5 transition hover:bg-white/[0.08] active:scale-95"
        aria-label={`Sprach-Roadmap: ${cur.level.id}, ${Math.round(cur.pct * 100)} Prozent`}
      >
        <ProgressRing pct={cur.pct} size={28} stroke={2.5}>
          <span className="font-mono text-[9px] font-bold">{cur.level.id}</span>
        </ProgressRing>
        <span className="font-mono text-[11px] font-semibold text-ink-200">{Math.round(cur.pct * 100)}%</span>
        {withLabel && <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-500">Roadmap</span>}
      </button>
      <RoadmapSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Widget für „Heute“: A1 → C2 als Pfad */
export function RoadmapStrip() {
  const { state, lang } = useStore();
  const [open, setOpen] = useState(false);
  const levels = roadmap(state, lang);
  const cur = currentLevel(state, lang);
  return (
    <>
      <button onClick={() => setOpen(true)} className="widget group block w-full p-5 text-left">
        <div className="flex items-start justify-between">
          <div>
            <p className="label">Sprach-Roadmap · {COURSES[lang].name}</p>
            <p className="mt-1 text-[20px] font-bold">
              {cur.level.id} {cur.level.name} <span className="font-light text-ink-400">· {Math.round(cur.pct * 100)}%</span>
            </p>
          </div>
          <IconChevronRight size={18} className="mt-1 text-ink-500 transition group-hover:translate-x-1 group-hover:text-white" />
        </div>
        <div className="mt-5 flex items-center">
          {levels.map((l, i) => (
            <div key={l.level.id} className="flex flex-1 items-center last:flex-none">
              <Node l={l} current={l.level.id === cur.level.id} />
              {i < levels.length - 1 && (
                <div className="mx-1 h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                  <div className="h-full bg-gradient-to-r from-xp to-xp-soft transition-all duration-700" style={{ width: `${l.done ? 100 : l.level.id === cur.level.id ? (l.pct / LEVEL_DONE) * 100 : 0}%` }} />
                </div>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 text-[13px] text-ink-400">
          {cur.learned} / {cur.total} Wörter · {cur.lessonsDone} / {cur.lessonsTotal} Lektionen
        </p>
      </button>
      <RoadmapSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function Node({ l, current }: { l: LevelProgress; current: boolean }) {
  if (l.done)
    return (
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-xp to-xp-soft text-black shadow-xpglow" title={`${l.level.id} abgeschlossen`}>
        <IconCheck size={16} />
      </span>
    );
  if (current)
    return (
      <ProgressRing pct={l.pct / LEVEL_DONE} size={40} stroke={3}>
        <span className="font-mono text-[11px] font-bold">{l.level.id}</span>
      </ProgressRing>
    );
  return (
    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border font-mono text-[10px] ${l.available ? 'border-white/20 text-ink-200' : 'border-dashed border-white/10 text-ink-500'}`}>
      {l.level.id}
    </span>
  );
}

export function RoadmapSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, lang } = useStore();
  const levels = roadmap(state, lang);
  const cur = currentLevel(state, lang);
  return (
    <Sheet open={open} onClose={onClose} title={`Roadmap · ${COURSES[lang].name}`}>
      <p className="mb-5 text-sm text-ink-400">
        Die Stufen des Europäischen Referenzrahmens (GER). Ein Wort zählt halb, sobald du es einmal richtig hattest. Voll zählt es, wenn es nach mehreren Wiederholungen sicher sitzt. Ab {Math.round(LEVEL_DONE * 100)} % gilt ein Niveau als geschafft.
      </p>
      <ol className="relative space-y-3">
        <span aria-hidden className="absolute bottom-6 left-[19px] top-6 w-px bg-white/10" />
        {levels.map((l) => {
          const isCur = l.level.id === cur.level.id;
          return (
            <li key={l.level.id} className={`relative flex gap-4 rounded-2xl border p-3 ${isCur ? 'border-xp/30 bg-xp/[0.06]' : 'border-white/[0.06] bg-white/[0.02]'} ${!l.available ? 'opacity-60' : ''}`}>
              <Node l={l} current={isCur} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    {l.level.id} · {l.level.name}
                  </p>
                  <span className="font-mono text-[11px] text-ink-400">{l.available ? `${Math.round(l.pct * 100)}%` : 'in Planung'}</span>
                </div>
                <p className="mt-0.5 text-[13px] leading-snug text-ink-400">{l.level.canDo}</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
                  {l.level.words} · {l.level.time[lang]}
                </p>
                {l.available && (
                  <div className="mt-2">
                    <ProgressBar value={l.pct} color={l.done ? 'go' : 'xp'} height={4} glow={false} />
                    <p className="mt-1 font-mono text-[10px] text-ink-500">
                      {l.learned}/{l.total} Wörter · {l.lessonsDone}/{l.lessonsTotal} Lektionen
                    </p>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-5 text-xs leading-relaxed text-ink-500">
        Zeitangaben sind grobe Richtwerte bei etwa 20 Minuten pro Tag. Ab B2 helfen zusätzlich echte Gespräche, Serien und Bücher. Die App liefert das Fundament dafür.
      </p>
    </Sheet>
  );
}
