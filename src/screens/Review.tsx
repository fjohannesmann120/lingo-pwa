import { useState } from 'react';
import { useStore } from '../state/store';
import { useNav } from '../nav';
import { allItems } from '../data';
import { difficulty, isDue, isLearned, isMastered, strength, intervalLabel } from '../lib/srs';
import { ProgressBar, SectionHeader, TargetText } from '../components/ui';
import { IconBolt, IconCards, IconChart, IconClock } from '../components/Icons';

export function Review() {
  const { state, lang } = useStore();
  const nav = useNav();
  const [reverse, setReverse] = useState(false);
  const lp = state.langs[lang];
  const items = allItems(lang, lp.custom);
  const byId = new Map(items.map((i) => [i.id, i]));
  const known = items.filter((i) => lp.srs[i.id]);
  const due = known.filter((i) => isDue(lp.srs[i.id]));
  const learned = known.filter((i) => isLearned(lp.srs[i.id]));
  const mastered = known.filter((i) => isMastered(lp.srs[i.id]));
  const hardest = [...known].sort((a, b) => difficulty(lp.srs[b.id]) - difficulty(lp.srs[a.id])).slice(0, 15);
  const fresh = items.filter((i) => !lp.srs[i.id]);

  // Nächste Fälligkeit
  const nextDue = known.map((i) => lp.srs[i.id].due).filter((d) => d > Date.now()).sort((a, b) => a - b)[0];
  const nextIn = nextDue ? Math.max(1, Math.round((nextDue - Date.now()) / 3_600_000)) : null;

  const stats = [
    { label: 'Fällig', value: due.length, color: 'text-xp' },
    { label: 'Gelernt', value: learned.length, color: 'text-ink-100' },
    { label: 'Gemeistert', value: mastered.length, color: 'text-go' },
  ];

  return (
    <div className="space-y-4">
      <div>
        <p className="label">Spaced Repetition</p>
        <h1 className="mt-1 text-[34px] font-extrabold leading-none tracking-tight">Smart Review</h1>
        <p className="mt-2 text-sm text-ink-400">Schwierige Wörter kommen häufiger, sichere seltener.</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <p className={`text-[38px] font-extralight leading-none tracking-tight ${s.color}`}>{s.value}</p>
            <p className="label mt-2">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="widget p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[20px] font-bold">Karteikarten</p>
            <p className="text-sm text-ink-400">
              {due.length ? `${due.length} Karten warten auf dich` : nextIn ? `Nächste Karte in ca. ${nextIn} Std.` : 'Starte eine Lektion, um Karten zu sammeln'}
            </p>
          </div>
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/5"><IconCards size={22} /></span>
        </div>
        <div className="mt-4 flex rounded-xl border border-white/10 p-1 font-mono text-[11px] uppercase tracking-[0.14em]">
          {[false, true].map((r) => (
            <button key={String(r)} onClick={() => setReverse(r)} className={`flex-1 rounded-lg py-2 transition ${reverse === r ? 'bg-white/10 text-white' : 'text-ink-400'}`}>
              {r ? 'Deutsch → Ziel' : 'Ziel → Deutsch'}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            className="btn-xp w-full"
            disabled={!due.length}
            onClick={() => nav.open({ kind: 'flashcards', itemIds: due.map((i) => i.id), title: 'Smart Review', reverse })}
          >
            <IconBolt size={16} /> Fällige wiederholen
          </button>
          <button
            className="btn-ghost w-full"
            disabled={!hardest.length && !fresh.length}
            onClick={() =>
              nav.open({
                kind: 'flashcards',
                itemIds: (hardest.length ? hardest : fresh.slice(0, 15)).map((i) => i.id),
                title: hardest.length ? 'Schwierige Wörter' : 'Neue Wörter',
                reverse,
              })
            }
          >
            {hardest.length ? 'Schwierige Wörter üben' : 'Neue Wörter ansehen'}
          </button>
        </div>
      </section>

      <button
        className="card flex w-full items-center gap-4 p-4 text-left disabled:opacity-40"
        disabled={known.length < 4}
        onClick={() => {
          const pool = [...hardest.slice(0, 6), ...due.slice(0, 6)];
          const ids = [...new Set(pool.map((i) => i.id))];
          nav.open({ kind: 'mixed', itemIds: ids.length >= 4 ? ids : known.slice(0, 8).map((i) => i.id), title: 'Gemischtes Training' });
        }}
      >
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky/15 text-sky-glow"><IconChart size={22} /></span>
        <span className="flex-1">
          <span className="block font-semibold">Gemischtes Training</span>
          <span className="block text-sm text-ink-400">Multiple-Choice, Hören & Schreiben mit deinen schwächsten Wörtern</span>
        </span>
      </button>

      {hardest.length > 0 && (
        <section className="card overflow-hidden">
          <SectionHeader icon={<IconClock size={18} />} title="Schwierigste Wörter" />
          <div className="divide-y divide-white/[0.05]">
            {hardest.slice(0, 8).map((i) => {
              const c = lp.srs[i.id];
              const item = byId.get(i.id)!;
              return (
                <div key={i.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <TargetText text={item.target} lang={lang} className="font-semibold" />
                    <p className="truncate text-sm text-ink-400">{item.de}</p>
                  </div>
                  <div className="w-24 text-right">
                    <ProgressBar value={strength(c)} height={4} color={strength(c) < 0.3 ? 'bad' : 'sky'} glow={false} />
                    <p className="mt-1 font-mono text-[10px] text-ink-500">{c.wrong}× falsch · {intervalLabel(c.interval)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
