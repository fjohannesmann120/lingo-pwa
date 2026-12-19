import { useStore } from '../state/store';
import { useNav } from '../nav';
import { COURSES } from '../data';
import { levelInfo, rankFor, currentStreak, learnedCount, QUOTES, isSilent, silentLabel } from '../lib/gamification';
import { dayKey } from '../lib/date';
import { ProgressBar, SegmentBar, Pill } from '../components/ui';
import { XpChart, YearDots } from '../components/Widgets';
import { RoadmapStrip } from '../components/Roadmap';
import { IconBolt, IconCards, IconCheck, IconChevronRight, IconFlame, IconQuote, IconTarget, IconTrend, IconTrendDown, IconHeadphonesOff } from '../components/Icons';
import { dailyPlan, type PlanStep } from '../lib/plan';
import { usePlanActions } from '../components/StartGuard';
import type { SkillKey } from '../types';

const SKILLS: { key: SkillKey; label: string; color: string }[] = [
  { key: 'read', label: 'LES', color: '#7d8fa8' },
  { key: 'listen', label: 'HÖR', color: '#60a5fa' },
  { key: 'write', label: 'SCH', color: '#a78bfa' },
  { key: 'build', label: 'SAT', color: '#f08cab' },
  { key: 'review', label: 'REV', color: '#4ade80' },
];

const skillLevel = (n: number) => Math.floor(Math.sqrt(n / 3));

export function Home() {
  const { state, lang, updateSettings, sync } = useStore();
  const nav = useNav();
  const course = COURSES[lang];
  const lp = state.langs[lang];
  const info = levelInfo(lp.xp);
  const rank = rankFor(info.level);
  const todayXp = state.activity[dayKey()] ?? 0;
  const goal = state.settings.dailyGoal;
  const goalPct = Math.min(1, todayXp / goal);
  const streak = currentStreak(state);
  const now = new Date();
  const hour = now.getHours();
  const goalStatus = goalPct >= 1 ? 'done' : hour >= 19 && goalPct < 0.5 ? 'off' : 'on';

  const weekday = (now.getDay() + 6) % 7;
  const quote = QUOTES[(now.getDate() + 3) % QUOTES.length];
  const totalLearned = learnedCount(state, 'es') + learnedCount(state, 'ru');
  const backupDays = state.lastBackupAt ? (Date.now() - state.lastBackupAt) / 86_400_000 : Infinity;
  const needsBackup = !sync.connected && totalLearned >= 20 && backupDays > 14;

  return (
    <div className="space-y-4 lg:space-y-5">
      {isSilent(state) && (
        <div className="flex items-center gap-3 rounded-2xl border border-sky/25 bg-sky/[0.08] px-4 py-3">
          <IconHeadphonesOff size={18} className="text-sky-glow" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Leise-Modus aktiv</span>
            <span className="block text-xs text-ink-400">{silentLabel(state)} · keine Hörübungen</span>
          </span>
          <button className="chip" onClick={() => updateSettings({ silentUntil: 0 })}>Aus</button>
        </div>
      )}

      {needsBackup && (
        <button onClick={() => nav.setTab('profile')} className="flex w-full items-center gap-3 rounded-2xl border border-xp/25 bg-xp/[0.07] px-4 py-3 text-left">
          <span className="text-lg">⤓</span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Sichere deinen Fortschritt</span>
            <span className="block text-xs text-ink-400">
              {state.lastBackupAt ? `Letztes Backup vor ${Math.floor(backupDays)} Tagen` : 'Noch kein Backup'} · {totalLearned} Wörter gelernt · Tipp: Cloud-Sync einrichten
            </span>
          </span>
          <IconChevronRight size={16} className="text-ink-500" />
        </button>
      )}

      {/* Planner-Kopf */}
      <div className="flex items-end justify-between gap-4 pb-1">
        <div>
          <p className="label">Datum</p>
          <p className="font-mono text-[15px] tracking-[0.2em] text-ink-100">
            {String(now.getDate()).padStart(2, '0')} / {String(now.getMonth() + 1).padStart(2, '0')} / {now.getFullYear()}
          </p>
        </div>
        <div className="flex gap-2.5 font-mono text-[11px]">
          {['M', 'D', 'M', 'D', 'F', 'S', 'S'].map((d, i) => (
            <span key={i} className={`flex flex-col items-center gap-1 ${i === weekday ? 'text-white' : 'text-ink-500'}`}>
              {d}
              <span className={`h-[2px] w-3 ${i === weekday ? 'bg-xp' : 'bg-ink-700'}`} />
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr] lg:gap-5">
        <div className="space-y-4 lg:space-y-5">
          {/* XP heute – helle Karte */}
          <section className="rounded-[20px] bg-paper p-4 text-black shadow-[0_10px_40px_-15px_rgba(236,235,230,0.35)]">
            <div className="flex items-start justify-between">
              <span className="text-[13px] font-medium text-black/50">XP heute</span>
              <span className="flex items-center gap-1 rounded-full bg-xp-soft/80 px-2.5 py-1 text-[12px] font-bold text-black/80">
                <IconBolt size={12} /> Ziel {goal}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="text-[13px] text-black/40">▲</span>
              <span className="text-[46px] font-extrabold leading-none tracking-tight">{todayXp.toLocaleString('de-DE')}</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[13px] text-black/50">
              <span className="flex items-center gap-1.5"><IconFlame size={14} /> Streak</span>
              <span className="font-semibold text-black/70">{streak} {streak === 1 ? 'Tag' : 'Tage'}</span>
            </div>
          </section>

          {/* Level-Karte */}
          <section className="relative overflow-hidden rounded-[20px] border border-white/10 bg-gradient-to-br from-ink-800 via-ink-850 to-black p-4">
            <span aria-hidden className="glyph-outline pointer-events-none absolute -right-4 -top-8 select-none text-[190px] font-black leading-none opacity-70">
              {course.glyph}
            </span>
            <span aria-hidden className="pointer-events-none absolute right-6 top-6 h-32 w-32 rounded-full bg-steel/10 blur-3xl" />
            <div className="relative">
              <p className="text-[26px] font-extrabold tracking-tight">{course.nativeName}</p>
              <div className="flex items-end gap-2">
                <span className="mb-3 text-[30px] font-black text-steel">LV</span>
                <span className="lv-num text-[92px] font-black leading-[0.85] text-ink-100">{info.level}</span>
              </div>
              <div className="mt-4 max-w-[70%]">
                <SegmentBar value={info.pct} />
              </div>
              <div className="mt-2 flex max-w-[70%] items-center justify-between">
                <span className="text-[13px] text-ink-300">{info.toNext} XP bis Lvl {info.level + 1}</span>
                {todayXp > 0 && <span className="rounded-md bg-xp px-1.5 py-0.5 text-[11px] font-bold text-black">+{todayXp} heute</span>}
              </div>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div className="grid flex-1 grid-cols-5 gap-2">
                  {SKILLS.map((s) => {
                    const v = skillLevel(lp.skills[s.key]);
                    return (
                      <div key={s.key}>
                        <div className="font-mono text-[10px] text-ink-400">
                          {s.label} <b className="text-ink-100">{v}</b>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-sm bg-white/10">
                          <div className="h-full rounded-sm transition-all duration-700" style={{ width: `${Math.min(100, 15 + v * 12)}%`, background: s.color, opacity: v ? 1 : 0.35 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <span className="rounded-md px-2 py-1 font-mono text-[11px] font-black tracking-wider text-black" style={{ background: rank.color }}>
                  {rank.name}
                </span>
              </div>
            </div>
          </section>

          <RoadmapStrip />
        </div>

        <div className="space-y-4 lg:space-y-5">
          {/* Widget-Reihe */}
          <div className="grid grid-cols-2 gap-3 lg:gap-4">
            <section className="widget aspect-square p-4">
              <XpChart activity={state.activity} />
            </section>
            <section className="widget flex aspect-square flex-col p-4">
              <p className="text-[17px] font-bold">Tagesziel</p>
              <p className="text-[15px] text-ink-200">{Math.round(goalPct * 100)}% erreicht</p>
              <div className="mt-auto">
                <ProgressBar value={goalPct} />
                <p className="mt-1.5 font-mono text-[11px] text-ink-400">{todayXp} / {goal} XP</p>
              </div>
              <div className={`mt-auto flex items-center gap-1.5 text-[16px] font-bold ${goalStatus === 'off' ? 'text-bad' : goalStatus === 'done' ? 'text-go' : 'text-white'}`}>
                {goalStatus === 'off' ? <IconTrendDown size={18} /> : <IconTrend size={18} />}
                {goalStatus === 'done' ? 'Geschafft' : goalStatus === 'off' ? 'Off track' : 'Auf Kurs'}
              </div>
            </section>
          </div>

          <PlanCard />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-5">
        <section className="widget p-5">
          <YearDots activity={state.activity} />
        </section>
        <section className="card relative flex flex-col justify-center p-5">
          <IconQuote size={22} className="text-ink-500" />
          <p className="mt-3 font-mono text-[13px] leading-[1.9] tracking-[0.2em] text-ink-100">
            {quote[0]}<br />{quote[1]}
          </p>
          <span className="mt-3 h-px w-5 bg-ink-500" />
        </section>
      </div>
    </div>
  );
}

function PlanCard() {
  const { state, lang } = useStore();
  const plan = dailyPlan(state, lang);
  const { startReview, startReinforce, startLesson, guardSheet } = usePlanActions();
  const order: PlanStep[] = ['review', 'reinforce', 'new'];
  const cur = plan.step;
  const isDone = (s: PlanStep) => cur === 'done' || order.indexOf(s) < order.indexOf(cur as PlanStep);

  const rows: { step: PlanStep; title: string; desc: string; icon: React.ReactNode; onClick: () => void; muted?: boolean }[] = [
    {
      step: 'review',
      title: plan.due.length ? `Wiederholen · ${plan.due.length} fällig` : 'Wiederholen',
      desc: plan.due.length ? 'Fällige Karten zuerst – kurz & wirksam' : 'Nichts fällig – stark!',
      icon: <IconCards size={18} />,
      onClick: startReview,
    },
    {
      step: 'reinforce',
      title: plan.open.length ? `Festigen · ${plan.open.length} wackelig` : 'Festigen',
      desc: plan.reinforceIds.length >= 4
        ? `${plan.reinforceIds.length} schwache Wörter aus ${plan.open.slice(0, 2).map((o) => o.lesson.title).join(', ')}${plan.open.length > 2 ? ' …' : ''}`
        : plan.open.length
          ? 'Für heute genug gefestigt – morgen weiter'
          : 'Alle angefangenen Lektionen sitzen',
      icon: <IconTarget size={18} />,
      onClick: startReinforce,
      muted: plan.reinforceIds.length < 4,
    },
    {
      step: 'new',
      title: plan.nextNew ? `Neu · ${plan.nextNew.title}` : 'Alle Lektionen gestartet',
      desc: plan.nextNew
        ? plan.gate
          ? 'Erst Schritt 1–2, dann ist Platz für Neues'
          : `${plan.nextNew.items.length} Wörter · ${plan.nextNew.sentences.length} Sätze`
        : 'Jetzt alles auf „Sitzt“ bringen',
      icon: <IconBolt size={18} />,
      onClick: () => plan.nextNew && startLesson(plan.nextNew.id),
      muted: !plan.nextNew,
    },
  ];

  const primary = rows.find((r) => r.step === cur);
  const solid = COURSES[lang].lessons.filter((l) => state.langs[lang].lessons[l.id]?.completions).length - plan.open.length;

  return (
    <section className="widget p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label mb-1">Heute-Plan</p>
          <p className="text-[22px] font-bold leading-tight">{cur === 'done' ? 'Alles erledigt' : primary?.title.split(' · ')[0]}</p>
        </div>
        <Pill tone={plan.open.length >= 3 ? 'xp' : 'go'}>{solid} sitzen · {plan.open.length} offen</Pill>
      </div>
      <div className="mt-4 space-y-1.5">
        {rows.map((r, i) => {
          const done = isDone(r.step);
          const active = r.step === cur;
          return (
            <button
              key={r.step}
              onClick={r.onClick}
              disabled={r.muted && !active}
              className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${active ? 'bg-white/[0.06] ring-1 ring-xp/40' : 'hover:bg-white/[0.03]'} ${done || (r.muted && !active) ? 'opacity-55' : ''}`}
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${done ? 'bg-go/15 text-go' : active ? 'bg-xp text-black' : 'bg-white/5 text-ink-300'}`}>
                {done ? <IconCheck size={16} /> : r.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold"><span className="font-mono text-[11px] text-ink-500">{i + 1} </span>{r.title}</span>
                <span className="block truncate text-[12px] text-ink-400">{r.desc}</span>
              </span>
              {active && <IconChevronRight size={18} className="text-ink-300" />}
            </button>
          );
        })}
      </div>
      {primary && cur !== 'done' && (
        <button className="btn-xp mt-4 w-full" onClick={primary.onClick}>
          {cur === 'review' ? 'Jetzt wiederholen' : cur === 'reinforce' ? 'Jetzt festigen' : 'Lektion starten'}
        </button>
      )}
      <p className="mt-3 text-center font-mono text-[11px] text-ink-500">
        {learnedCount(state, lang)} / {COURSES[lang].lessons.reduce((n, l) => n + l.items.length, 0) + state.langs[lang].custom.length} Wörter gelernt
      </p>
      {guardSheet}
    </section>
  );
}
