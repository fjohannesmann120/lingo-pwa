import { useStore } from '../state/store';
import { useNav } from '../nav';
import { COURSES, customLesson } from '../data';
import { strength, isLearned } from '../lib/srs';
import { ProgressBar, Pill, SectionHeader } from '../components/ui';
import { IconChevronRight, IconPath, IconStar } from '../components/Icons';
import type { Lesson } from '../types';

function stars(score: number) {
  return score >= 1 ? 3 : score >= 0.8 ? 2 : score >= 0.5 ? 1 : 0;
}

export function Learn() {
  const { state, lang } = useStore();
  const nav = useNav();
  const course = COURSES[lang];
  const lp = state.langs[lang];
  const lessons: Lesson[] = [...course.lessons, ...(lp.custom.length >= 4 ? [customLesson(lang, lp.custom)] : [])];
  const totalWords = course.lessons.reduce((n, l) => n + l.items.length, 0);
  const totalSent = course.lessons.reduce((n, l) => n + l.sentences.length, 0);

  return (
    <div className="space-y-4">
      <div>
        <p className="label">Lehrplan · {course.name}</p>
        <h1 className="mt-1 text-[34px] font-extrabold leading-none tracking-tight">
          {lang === 'es' ? '¡Vamos!' : 'Поехали!'}
        </h1>
        <p className="mt-2 text-sm text-ink-400">
          {course.lessons.length} Lektionen · {totalWords} Vokabeln · {totalSent} Sätze
        </p>
      </div>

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

      <section className="card overflow-hidden">
        <SectionHeader icon={<IconPath size={18} />} title="Lektionen" right={<span className="font-mono text-[11px] text-ink-500">{Object.keys(lp.lessons).length}/{course.lessons.length}</span>} />
        <div className="divide-y divide-white/[0.05]">
          {lessons.map((l, idx) => {
            const prog = lp.lessons[l.id];
            const str = l.items.length ? l.items.reduce((s, i) => s + strength(lp.srs[i.id]), 0) / l.items.length : 0;
            const learned = l.items.filter((i) => isLearned(lp.srs[i.id])).length;
            const st = stars(prog?.bestScore ?? 0);
            return (
              <button
                key={l.id}
                onClick={() => nav.open({ kind: 'lesson', lessonId: l.id })}
                className="group flex w-full items-center gap-4 px-4 py-4 text-left transition hover:bg-white/[0.02] active:bg-white/[0.04]"
              >
                <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br from-ink-700 to-ink-850 text-[22px] text-ink-100">
                  {l.icon}
                  <span className="absolute -left-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-md bg-black font-mono text-[10px] text-ink-400 ring-1 ring-white/10">
                    {idx + 1}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[17px] font-semibold">{l.title}</span>
                    {prog?.completions ? <span className="text-[10px] text-go">●</span> : null}
                  </span>
                  <span className="block truncate text-[13px] text-ink-400">{l.subtitle}</span>
                  <span className="mt-2 flex items-center gap-3">
                    <span className="flex-1"><ProgressBar value={str} height={4} glow={false} /></span>
                    <span className="font-mono text-[10px] text-ink-500">{learned}/{l.items.length}</span>
                  </span>
                </span>
                <span className="flex flex-col items-end gap-2">
                  <span className="flex gap-0.5">
                    {[0, 1, 2].map((i) => (
                      <IconStar key={i} size={13} className={i < st ? 'fill-xp text-xp' : 'text-ink-600'} />
                    ))}
                  </span>
                  <IconChevronRight size={18} className="text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-white" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {lp.custom.length > 0 && lp.custom.length < 4 && (
        <p className="text-center text-sm text-ink-500">
          Noch {4 - lp.custom.length} eigene Vokabel(n), dann wird „Meine Wörter“ zur spielbaren Lektion.
        </p>
      )}
    </div>
  );
}
