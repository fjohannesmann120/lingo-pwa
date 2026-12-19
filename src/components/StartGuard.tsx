import { useState, type ReactNode } from 'react';
import { useStore } from '../state/store';
import { useNav } from '../nav';
import { dailyPlan } from '../lib/plan';
import { CUSTOM_LESSON_ID } from '../data';
import { Sheet } from './ui';
import { IconCards, IconTarget } from './Icons';

/** Startet Wiederholen / Festigen / Lektionen – und empfiehlt vor einer neuen Lektion ggf. erst Altes. */
export function usePlanActions(): {
  startReview: () => void;
  startReinforce: () => void;
  startLesson: (lessonId: string) => void;
  guardSheet: ReactNode;
} {
  const { state, lang } = useStore();
  const nav = useNav();
  const [pending, setPending] = useState<string | null>(null);
  const plan = dailyPlan(state, lang);

  const startReview = () => {
    if (plan.due.length) nav.open({ kind: 'flashcards', itemIds: plan.due, title: 'Smart Review' });
    else nav.setTab('review');
  };
  const startReinforce = () => {
    if (plan.reinforceIds.length) nav.open({ kind: 'mixed', itemIds: plan.reinforceIds, title: 'Festigen' });
  };
  const startLesson = (lessonId: string) => {
    const isNew = lessonId !== CUSTOM_LESSON_ID && !state.langs[lang].lessons[lessonId]?.completions;
    if (isNew && plan.gate) setPending(lessonId);
    else nav.open({ kind: 'lesson', lessonId });
  };

  const gate = plan.gate;
  const guardSheet = (
    <Sheet open={!!pending && !!gate} onClose={() => setPending(null)} title="Kurz bevor du Neues startest">
      {gate && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-xp/25 bg-xp/[0.06] p-4">
            <p className="label mb-2 !text-xp-soft">Empfehlung · {gate.title}</p>
            <p className="text-[15px] leading-relaxed text-ink-100">{gate.reason}</p>
          </div>
          {plan.open.length > 0 && (
            <div className="card-flat divide-y divide-white/[0.05] overflow-hidden">
              {plan.open.slice(0, 5).map(({ lesson, m }) => (
                <div key={lesson.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="text-lg">{lesson.icon}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">{lesson.title}</span>
                  <span className="font-mono text-[11px] text-xp-soft">{Math.round(m.score * 100)}% sicher</span>
                </div>
              ))}
            </div>
          )}
          <p className="text-[13px] text-ink-400">
            Warum? Neue Wörter bleiben erst hängen, wenn du sie an mehreren Tagen wiederholst. Lieber wenige Lektionen, die sitzen, als viele halb angefangene.
          </p>
          <button
            className="btn-xp w-full"
            onClick={() => {
              setPending(null);
              if (gate.action === 'review') startReview();
              else startReinforce();
            }}
          >
            {gate.action === 'review' ? <IconCards size={18} /> : <IconTarget size={18} />}
            {gate.action === 'review' ? `${plan.due.length} Karten wiederholen` : 'Schwächste Wörter festigen'}
          </button>
          <button
            className="btn-ghost w-full"
            onClick={() => {
              const id = pending!;
              setPending(null);
              nav.open({ kind: 'lesson', lessonId: id });
            }}
          >
            Trotzdem neue Lektion starten
          </button>
        </div>
      )}
    </Sheet>
  );

  return { startReview, startReinforce, startLesson, guardSheet };
}
