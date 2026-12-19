import { useMemo } from 'react';
import { addDays, dayKey, MONTHS, parseDay, WEEKDAYS_SHORT, yearProgress } from '../lib/date';
import { IconTrend, IconTrendDown, IconChevronLeft, IconChevronRight } from './Icons';
import { useState } from 'react';

/** Smoothes Area-Chart der XP der letzten N Tage (Habits-Widget-Look) */
export function XpChart({ activity, days = 14 }: { activity: Record<string, number>; days?: number }) {
  const { path, area, values, change } = useMemo(() => {
    const vals = Array.from({ length: days }, (_, i) => activity[dayKey(addDays(new Date(), i - days + 1))] ?? 0);
    const prev = Array.from({ length: days }, (_, i) => activity[dayKey(addDays(new Date(), i - 2 * days + 1))] ?? 0);
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
    const ch = sum(prev) === 0 ? (sum(vals) > 0 ? 100 : 0) : Math.round(((sum(vals) - sum(prev)) / sum(prev)) * 100);
    const max = Math.max(30, ...vals);
    const W = 300, H = 100, pad = 6;
    const pts = vals.map((v, i) => [pad + (i * (W - 2 * pad)) / (days - 1), H - pad - (v / max) * (H - 2 * pad - 6)] as const);
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const cx = (x0 + x1) / 2;
      d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
    }
    const a = `${d} L ${pts[pts.length - 1][0]} ${H} L ${pts[0][0]} ${H} Z`;
    return { path: d, area: a, values: vals, change: ch };
  }, [activity, days]);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[17px] font-bold">Aktivität</span>
        <span className={`flex items-center gap-1 text-sm font-bold ${change >= 0 ? 'text-go' : 'text-bad'}`}>
          {change >= 0 ? <IconTrend size={16} /> : <IconTrendDown size={16} />}
          {Math.abs(change)}%
        </span>
      </div>
      <svg viewBox="0 0 300 100" className="w-full flex-1" preserveAspectRatio="none" aria-label={`XP der letzten ${days} Tage: ${values.join(', ')}`}>
        <defs>
          <linearGradient id="xpArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4ade80" stopOpacity="0.35" />
            <stop offset="1" stopColor="#4ade80" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[25, 50, 75].map((y) => (
          <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="white" strokeOpacity="0.05" />
        ))}
        <path d={area} fill="url(#xpArea)" />
        <path d={path} fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex justify-between font-mono text-[9px] uppercase tracking-widest text-ink-500">
        <span>vor {days} T.</span>
        <span>heute</span>
      </div>
    </div>
  );
}

/** „2026 ist 97 % geschafft.“ – Punkt pro Tag; Lerntage leuchten grün */
export function YearDots({ activity }: { activity: Record<string, number> }) {
  const now = new Date();
  const { total, dayOfYear, pct, start } = yearProgress(now);
  return (
    <div>
      <p className="mb-4 font-mono text-[15px] text-ink-100">
        {now.getFullYear()} ist {Math.round(pct * 100)}% geschafft.
      </p>
      <div className="flex flex-wrap gap-[5px]">
        {Array.from({ length: total }, (_, i) => {
          const key = dayKey(addDays(start, i));
          const learned = (activity[key] ?? 0) > 0;
          const past = i < dayOfYear - 1;
          const today = i === dayOfYear - 1;
          return (
            <span
              key={i}
              title={key}
              className={`h-[6px] w-[6px] rounded-full ${
                learned ? 'bg-go shadow-[0_0_6px_rgba(74,222,128,0.6)]' : today ? 'bg-xp ring-2 ring-xp/30' : past ? 'bg-ink-100' : 'bg-ink-600'
              }`}
            />
          );
        })}
      </div>
      <div className="mt-3 flex gap-4 font-mono text-[10px] uppercase tracking-widest text-ink-500">
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-go" />Gelernt</span>
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ink-100" />Vergangen</span>
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-xp" />Heute</span>
      </div>
    </div>
  );
}

/** Monatskalender mit Streak-Markierungen */
export function StreakCalendar({ activity, goal }: { activity: Record<string, number>; goal: number }) {
  const [offset, setOffset] = useState(0);
  const base = new Date();
  const month = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = (month.getDay() + 6) % 7; // Montag = 0
  const today = dayKey();

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button className="grid h-8 w-8 place-items-center rounded-full bg-white/5 text-ink-300 hover:text-white" onClick={() => setOffset((o) => o - 1)} aria-label="Vorheriger Monat">
          <IconChevronLeft size={16} />
        </button>
        <span className="label-strong">
          {MONTHS[month.getMonth()]} {month.getFullYear()}
        </span>
        <button
          className="grid h-8 w-8 place-items-center rounded-full bg-white/5 text-ink-300 hover:text-white disabled:opacity-30"
          disabled={offset >= 0}
          onClick={() => setOffset((o) => o + 1)}
          aria-label="Nächster Monat"
        >
          <IconChevronRight size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS_SHORT.map((d, i) => (
          <span key={i} className="pb-1 font-mono text-[10px] text-ink-500">{d}</span>
        ))}
        {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const key = dayKey(new Date(month.getFullYear(), month.getMonth(), i + 1));
          const xp = activity[key] ?? 0;
          const met = xp >= goal;
          const isToday = key === today;
          const future = parseDay(key) > new Date();
          return (
            <div
              key={key}
              title={`${key}: ${xp} XP`}
              className={`relative grid aspect-square place-items-center rounded-lg font-mono text-[12px] ${
                met
                  ? 'bg-xp font-bold text-black shadow-xpglow'
                  : xp > 0
                    ? 'bg-xp/20 text-xp-soft'
                    : future
                      ? 'text-ink-600'
                      : 'bg-white/[0.03] text-ink-400'
              } ${isToday ? 'ring-1 ring-white/70' : ''}`}
            >
              {i + 1}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex gap-4 font-mono text-[10px] uppercase tracking-widest text-ink-500">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-xp" />Ziel erreicht</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-xp/25" />Gelernt</span>
      </div>
    </div>
  );
}
