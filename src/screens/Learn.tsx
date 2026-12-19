import { useState } from 'react';
import { useStore } from '../state/store';
import { useNav } from '../nav';
import { COURSES, customLesson } from '../data';
import { dailyPlan, lessonMastery, STATUS_LABEL, MAX_OPEN } from '../lib/plan';
import { usePlanActions } from '../components/StartGuard';
import { roadmap, currentLevel } from '../lib/cefr';
import { ProgressBar, Pill, SectionHeader, Sheet, SpeakButtons, TargetText } from '../components/ui';
import { ProgressRing } from '../components/Roadmap';
import { IconBulb, IconChevronRight, IconPath, IconStar } from '../components/Icons';
import type { Lesson } from '../types';

function stars(score: number) {
  return score >= 1 ? 3 : score >= 0.8 ? 2 : score >= 0.5 ? 1 : 0;
}

export function Learn() {
  const { state, lang } = useStore();
  const nav = useNav();
  const [tipFor, setTipFor] = useState<Lesson | null>(null);
  const course = COURSES[lang];
  const lp = state.langs[lang];
  const levels = roadmap(state, lang);
  const cur = currentLevel(state, lang);
  const plan = dailyPlan(state, lang);
  const { startReview, startReinforce, startLesson, guardSheet } = usePlanActions();
  const totalWords = course.lessons.reduce((n, l) => n + l.items.length, 0);
  const totalSent = course.lessons.reduce((n, l) => n + l.sentences.length, 0);

  const LessonRow = ({ l, idx }: { l: Lesson; idx: number }) => {
    const prog = lp.lessons[l.id];
    const m = lessonMastery(lp, l);
    const st = stars(prog?.bestScore ?? 0);
    return (
      <div className="group flex w-full items-center gap-4 px-4 py-4 transition hover:bg-white/[0.02]">
        <button onClick={() => startLesson(l.id)} className="flex min-w-0 flex-1 items-center gap-4 text-left active:opacity-80">
          <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br from-ink-700 to-ink-850 text-[22px] text-ink-100">
            {l.icon}
            <span className="absolute -left-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-md bg-black px-1 font-mono text-[10px] text-ink-400 ring-1 ring-white/10">{idx + 1}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-[17px] font-semibold">{l.title}</span>
              {m.status !== 'new' && (
                <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${m.status === 'solid' ? 'bg-go/15 text-go' : 'bg-xp/15 text-xp-soft'}`}>
                  {STATUS_LABEL[m.status]}
                </span>
              )}
            </span>
            <span className="block truncate text-[13px] text-ink-400">{l.subtitle}</span>
            <span className="mt-2 flex items-center gap-3">
              <span className="flex-1"><ProgressBar value={m.score} height={4} glow={false} /></span>
              <span className="font-mono text-[10px] text-ink-500">{Math.round(m.score * 100)}%</span>
            </span>
          </span>
        </button>
        <span className="flex flex-col items-end gap-2">
          <span className="flex gap-0.5">
            {[0, 1, 2].map((i) => (
              <IconStar key={i} size={13} className={i < st ? 'fill-xp text-xp' : 'text-ink-600'} />
            ))}
          </span>
          {l.tip || l.items.length ? (
            <button onClick={() => setTipFor(l)} className="grid h-8 w-8 place-items-center rounded-full border border-white/10 text-ink-400 transition hover:text-xp-soft" aria-label={`Tipp & Wörter: ${l.title}`}>
              <IconBulb size={15} />
            </button>
          ) : null}
        </span>
      </div>
    );
  };

  let counter = 0;

  return (
    <div className="space-y-4">
      <div>
        <p className="label">Lehrplan · {course.name}</p>
        <h1 className="mt-1 text-[34px] font-extrabold leading-none tracking-tight">{lang === 'es' ? '¡Vamos!' : 'Поехали!'}</h1>
        <p className="mt-2 text-sm text-ink-400">
          {course.lessons.length} Lektionen · {totalWords} Vokabeln · {totalSent} Sätze
        </p>
      </div>

      {plan.gate ? (
        <div className="rounded-2xl border border-xp/25 bg-xp/[0.07] p-4">
          <p className="label mb-1 !text-xp-soft">Empfehlung · {plan.gate.title}</p>
          <p className="text-sm leading-relaxed text-ink-200">{plan.gate.reason}</p>
          <button className="btn-xp mt-3 w-full !py-2.5" onClick={plan.gate.action === 'review' ? startReview : startReinforce}>
            {plan.gate.action === 'review' ? `${plan.due.length} Karten wiederholen` : 'Schwächste Wörter festigen'}
          </button>
        </div>
      ) : (
        <p className="rounded-2xl border border-white/[0.06] px-4 py-3 text-[13px] text-ink-400">
          <b className="text-ink-200">So lernst du nachhaltig:</b> Eine Lektion „sitzt“, wenn du ihre Wörter an mehreren Tagen richtig hattest. Halte höchstens {MAX_OPEN} Lektionen gleichzeitig „wackelig“ – sonst empfiehlt LINGO erst Wiederholen &amp; Festigen.
        </p>
      )}

      {lang === 'ru' && (
        <button onClick={() => nav.open({ kind: 'cyrillic' })} className="widget dot-grid group relative block w-full overflow-hidden p-5 text-left">
          <span aria-hidden className="glyph-outline absolute -right-2 -top-6 text-[130px] font-black leading-none">Жж</span>
          <p className="label">Spezialtrainer</p>
          <p className="mt-1 text-[22px] font-bold">Kyrillisches Alphabet</p>
          <p className="text-sm text-ink-300">33 Buchstaben · Lesetraining · Quiz</p>
          <div className="mt-4 flex items-center gap-3">
            <Pill tone={state.stats.cyrillicBest >= 0.8 ? 'go' : 'default'}>Bestwert {Math.round(state.stats.cyrillicBest * 100)}%</Pill>
            <IconChevronRight size={18} className="ml-auto text-ink-400 transition group-hover:translate-x-1" />
          </div>
        </button>
      )}

      {levels.filter((lv) => lv.available).map((lv) => {
        const lessons = course.lessons.filter((l) => l.level === lv.level.id);
        return (
          <section key={lv.level.id} className="card overflow-hidden">
            <SectionHeader
              icon={
                <ProgressRing pct={lv.pct} size={30} stroke={2.5} color={lv.done ? '#4ade80' : '#f59a2b'}>
                  <span className="font-mono text-[9px] font-bold text-ink-100">{lv.level.id}</span>
                </ProgressRing>
              }
              title={`${lv.level.id} · ${lv.level.name}`}
              right={<span className="font-mono text-[11px] text-ink-500">{lv.lessonsDone}/{lv.lessonsTotal} · {Math.round(lv.pct * 100)}%</span>}
            />
            <div className="divide-y divide-white/[0.05]">
              {lessons.map((l) => <LessonRow key={l.id} l={l} idx={counter++} />)}
            </div>
          </section>
        );
      })}

      {lp.custom.length >= 4 && (
        <section className="card overflow-hidden">
          <SectionHeader icon={<IconPath size={18} />} title="Eigene" />
          <LessonRow l={customLesson(lang, lp.custom)} idx={counter++} />
        </section>
      )}
      {lp.custom.length > 0 && lp.custom.length < 4 && (
        <p className="text-center text-sm text-ink-500">Noch {4 - lp.custom.length} eigene Vokabel(n), dann wird „Meine Wörter“ zur spielbaren Lektion.</p>
      )}

      {/* Ausblick auf kommende Niveaus */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {levels.filter((lv) => !lv.available).map((lv) => (
          <div key={lv.level.id} className="rounded-card border border-dashed border-white/10 p-4">
            <p className="font-mono text-[20px] font-bold text-ink-400">{lv.level.id}</p>
            <p className="text-sm font-semibold text-ink-300">{lv.level.name}</p>
            <p className="mt-1 text-[12px] leading-snug text-ink-500">{lv.level.words}</p>
            <p className="label mt-3 !text-[9px]">In Planung</p>
          </div>
        ))}
      </section>
      <p className="text-center text-xs text-ink-500">
        Aktuelles Ziel: {cur.level.id} {cur.level.name} zu 85 % sichern. Neue Stufen erscheinen hier automatisch mit Updates.
      </p>

      {guardSheet}
      <Sheet open={!!tipFor} onClose={() => setTipFor(null)} title={tipFor ? `${tipFor.level} · ${tipFor.title}` : ''}>
        {tipFor && (
          <div className="space-y-4">
            {tipFor.tip && (
              <div className="rounded-2xl border border-xp/25 bg-xp/[0.06] p-4">
                <p className="label mb-2 flex items-center gap-2 !text-xp-soft"><IconBulb size={14} /> Grammatik-Tipp</p>
                <p className="text-[15px] leading-relaxed text-ink-100">{tipFor.tip}</p>
              </div>
            )}
            <div className="card-flat divide-y divide-white/[0.05] overflow-hidden">
              {tipFor.items.map((i) => (
                <div key={i.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <TargetText text={i.target} lang={lang} className="font-medium" />
                    <p className="truncate text-[13px] text-ink-400">{i.de}</p>
                  </div>
                  <SpeakButtons text={i.target} lang={lang} size="sm" showSlow={false} />
                </div>
              ))}
            </div>
            <button
              className="btn-xp w-full"
              onClick={() => {
                const id = tipFor.id;
                setTipFor(null);
                startLesson(id);
              }}
            >
              Lektion starten
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
