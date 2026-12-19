import { useEffect, useRef, useState } from 'react';
import { useStore, type CommitOutcome } from '../state/store';
import { useNav } from '../nav';
import { COURSES, allItems, findLesson } from '../data';
import { buildSession, shuffle } from '../lib/exercises';
import { BASE_XP, comboMultiplier, isSilent } from '../lib/gamification';
import { itemExercise } from '../lib/exercises';
import { lessonMastery } from '../lib/plan';
import { sfx } from '../lib/sound';
import { fireConfetti } from '../components/Confetti';
import { ProgressBar, TargetText } from '../components/ui';
import { IconCheck, IconFlame, IconX, IconTrophy, IconHeadphones, IconHeadphonesOff } from '../components/Icons';
import { MultipleChoice } from './exercises/MultipleChoice';
import { BuildSentence } from './exercises/BuildSentence';
import { WriteChallenge } from './exercises/WriteChallenge';
import type { ExerciseResult } from './exercises/types';
import type { Exercise, Lesson, SkillKey } from '../types';

const SKILL: Record<Exercise['kind'], SkillKey> = { mc: 'read', mcReverse: 'read', listen: 'listen', build: 'build', write: 'write' };

interface Props {
  lessonId?: string;
  mixed?: { itemIds: string[]; title: string };
}

export function LessonSession({ lessonId, mixed }: Props) {
  const { state, lang, recordAnswer, commitSession, updateSettings } = useStore();
  const silent = isSilent(state);
  const nav = useNav();
  const lp = state.langs[lang];

  // Lektion bzw. Pseudo-Lektion für gemischtes Training – nur einmal beim Start berechnen
  const [{ lesson, pool, queue: initialQueue }] = useState(() => {
    const pool = allItems(lang, lp.custom);
    let l: Lesson | undefined;
    if (mixed) {
      const set = new Set(mixed.itemIds);
      // Sätze nur aus den Lektionen der geübten Wörter (keine unbekannten Vokabeln)
      const from = new Set(mixed.itemIds.map((id) => id.split('.')[1]));
      const sentences = shuffle(COURSES[lang].lessons.filter((x) => from.has(x.id)).flatMap((x) => x.sentences)).slice(0, 2);
      l = { id: 'mixed', level: 'A1', title: mixed.title, subtitle: '', icon: '↻', items: pool.filter((i) => set.has(i.id)), sentences };
    } else {
      l = findLesson(lang, lessonId!, lp.custom);
    }
    const lessonObj: Lesson = l ?? { id: 'empty', level: 'A1', title: '–', subtitle: '', icon: '', items: [], sentences: [] };
    return { lesson: lessonObj, pool, queue: buildSession(lessonObj, lp, pool, mixed ? 10 : lessonObj.items.length > 12 ? 10 : 8, { noListen: isSilent(state) }) };
  });

  const [queue, setQueue] = useState<Exercise[]>(initialQueue);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<ExerciseResult | null>(null);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [xp, setXp] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [lastGain, setLastGain] = useState<{ xp: number; mult: number; id: number } | null>(null);
  const [finished, setFinished] = useState<null | { outcome: CommitOutcome; xp: number; accuracy: number }>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const retried = useRef(new Set<string>());
  const baseCount = initialQueue.length;

  const ex = queue[index];
  const progress = finished ? 1 : (index + (feedback ? 1 : 0)) / queue.length;

  const handleResult = (r: ExerciseResult) => {
    setFeedback(r);
    const isRetry = retried.current.has(ex.key);
    if (ex.item) recordAnswer(lang, ex.item.id, r.quality, SKILL[ex.kind]);
    else recordAnswer(lang, null, r.quality, 'build');
    if (r.correct) {
      const nextCombo = combo + 1;
      const mult = comboMultiplier(nextCombo);
      const gain = Math.round(BASE_XP * mult * (isRetry ? 0.5 : 1));
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setXp((x) => x + gain);
      setLastGain({ xp: gain, mult, id: Date.now() });
      if (!isRetry) setFirstTry((f) => f + 1);
      sfx.correct(nextCombo);
    } else {
      setCombo(0);
      setMistakes((m) => m + 1);
      sfx.wrong();
      // Falsche Übung einmal am Ende wiederholen
      if (!isRetry) {
        retried.current.add(ex.key);
        setQueue((q) => [...q, { ...ex }]);
      }
    }
  };

  const next = () => {
    if (!feedback) return;
    setFeedback(null);
    if (index + 1 < queue.length) {
      setIndex(index + 1);
      return;
    }
    // Abschluss
    const perfect = mistakes === 0;
    const bonus = 20 + (perfect ? 20 : 0);
    const total = xp + bonus;
    const accuracy = firstTry / baseCount;
    const outcome = commitSession({
      lang,
      xp: total,
      lessonId: lesson.id,
      score: accuracy,
      perfect,
      bestCombo,
      countsAsLesson: !mixed && lesson.id !== 'empty',
    });
    setFinished({ outcome, xp: total, accuracy });
    sfx.complete();
    if (state.settings.confetti) fireConfetti(perfect ? 1.4 : 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && feedback) {
        e.preventDefault();
        next();
      }
      if (e.key === 'Escape') setConfirmExit(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const mult = comboMultiplier(combo);

  /** Leise-Modus umschalten; offene Hörübungen werden zu Leseübungen (ohne Strafe) */
  const setSilent = (on: boolean) => {
    updateSettings({ silentUntil: on ? Date.now() + 60 * 60_000 : 0 });
    if (!on) return;
    setQueue((q) =>
      q.map((e, i) => (i < index || (i === index && feedback) || e.kind !== 'listen' ? e : { ...itemExercise(i % 2 ? 'mc' : 'mcReverse', e.item!, pool, lesson.items), key: e.key })),
    );
  };
  const exitNow = () => nav.close();

  let body: React.ReactNode = null;
  if (ex) {
    const props = { ex, lang, locked: !!feedback, onResult: handleResult, onCantListen: () => setSilent(true) };
    body =
      ex.kind === 'build' ? <BuildSentence key={ex.key + index} {...props} /> :
      ex.kind === 'write' ? <WriteChallenge key={ex.key + index} {...props} /> :
      <MultipleChoice key={ex.key + index} {...props} />;
  }

  if (!queue.length) {
    return (
      <Shell>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-xl font-bold">Zu wenig Wörter für eine Runde</p>
          <p className="text-ink-400">Füge mindestens 4 Vokabeln hinzu.</p>
          <button className="btn-primary" onClick={exitNow}>Zurück</button>
        </div>
      </Shell>
    );
  }

  if (finished) {
    const pct = Math.round(finished.accuracy * 100);
    return (
      <Shell>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="mb-6 grid h-24 w-24 animate-pop place-items-center rounded-[30px] bg-gradient-to-br from-xp to-xp-soft text-black shadow-xpglow">
            <IconTrophy size={46} />
          </div>
          <p className="label">{mixed ? 'Training abgeschlossen' : 'Lektion abgeschlossen'}</p>
          <h2 className="mt-2 text-[34px] font-extrabold tracking-tight">{mistakes === 0 ? 'Perfekte Runde!' : pct >= 80 ? 'Stark gemacht!' : 'Gut gekämpft!'}</h2>
          <p className="mt-1 text-ink-400">{lesson.title}</p>

          <div className="mt-8 grid w-full max-w-sm grid-cols-3 gap-3">
            {[
              { label: 'XP', value: `+${finished.xp}`, cls: 'text-xp' },
              { label: 'Genauigkeit', value: `${pct}%`, cls: pct >= 80 ? 'text-go' : 'text-ink-100' },
              { label: 'Beste Kombo', value: `${bestCombo}×`, cls: 'text-sky-glow' },
            ].map((s, i) => (
              <div key={s.label} className="card animate-rise p-4" style={{ animationDelay: `${150 + i * 120}ms` }}>
                <p className={`text-[26px] font-bold ${s.cls}`}>{s.value}</p>
                <p className="label mt-1 !text-[9px]">{s.label}</p>
              </div>
            ))}
          </div>

          {finished.outcome.achievements.length > 0 && (
            <div className="mt-6 w-full max-w-sm space-y-2">
              {finished.outcome.achievements.map((a) => (
                <div key={a.id} className="flex animate-rise items-center gap-3 rounded-2xl border border-xp/30 bg-xp/10 p-3 text-left">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-xp font-mono font-bold text-black">{a.icon}</span>
                  <span>
                    <span className="block text-sm font-semibold">{a.title}</span>
                    <span className="block text-xs text-ink-400">{a.desc}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
          {!mixed && lesson.items.length > 0 && (() => {
            const m = lessonMastery(lp, lesson);
            return (
              <div className={`mt-6 w-full max-w-sm rounded-2xl border p-4 text-left ${m.status === 'solid' ? 'border-go/30 bg-go/[0.06]' : 'border-xp/25 bg-xp/[0.06]'}`}>
                <p className="label mb-1.5">{m.status === 'solid' ? 'Lektion sitzt' : `Noch wackelig · ${Math.round(m.score * 100)}% sicher`}</p>
                <p className="text-[14px] leading-relaxed text-ink-200">
                  {m.status === 'solid'
                    ? 'Super – diese Wörter sitzen. Sie kommen ab und zu im Review, damit es so bleibt.'
                    : 'Damit die Wörter hängen bleiben: in den nächsten Tagen wiederholen. Der Heute-Plan sagt dir, wann – Wiederholen geht vor Neues.'}
                </p>
              </div>
            );
          })()}
          {lesson.tip && (
            <div className="mt-6 w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left">
              <p className="label mb-1.5">Merke</p>
              <p className="text-[14px] leading-relaxed text-ink-200">{lesson.tip}</p>
            </div>
          )}
          {finished.outcome.levelUp && (
            <p className="mt-4 font-mono text-sm uppercase tracking-[0.2em] text-steel">▲ Level {finished.outcome.levelUp} erreicht</p>
          )}
        </div>
        <button className="btn-primary mt-6 w-full" onClick={exitNow}>
          Weiter
        </button>
      </Shell>
    );
  }

  return (
    <Shell>
      {/* Kopfzeile */}
      <div className="mb-6 flex items-center gap-3">
        <button onClick={() => setConfirmExit(true)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/5 text-ink-300 hover:text-white" aria-label="Beenden">
          <IconX size={18} />
        </button>
        <div className="flex-1">
          <ProgressBar value={progress} color="xp" height={8} />
        </div>
        <button
          onClick={() => setSilent(!silent)}
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition ${silent ? 'bg-sky/20 text-sky-glow' : 'bg-white/5 text-ink-400 hover:text-white'}`}
          aria-label={silent ? 'Leise-Modus aus' : 'Leise-Modus an (1 Stunde)'}
          title={silent ? 'Leise-Modus aktiv – tippen zum Ausschalten' : 'Kann gerade nicht hören (1 Stunde)'}
        >
          {silent ? <IconHeadphonesOff size={17} /> : <IconHeadphones size={17} />}
        </button>
        <div className={`flex items-center gap-1 font-mono text-[13px] font-bold transition ${combo >= 3 ? 'text-xp' : 'text-ink-500'}`}>
          <IconFlame size={16} className={combo >= 3 ? 'animate-pulse' : ''} />
          {combo}
          {mult > 1 && <span className="ml-1 rounded-md bg-xp px-1.5 py-0.5 text-[10px] text-black">×{mult}</span>}
        </div>
      </div>

      <div className="relative flex flex-1 flex-col">
        {lastGain && feedback?.correct && (
          <span key={lastGain.id} className="pointer-events-none absolute -top-3 right-0 animate-rise font-mono text-sm font-bold text-xp">
            +{lastGain.xp} XP{lastGain.mult > 1 ? ` · Kombo ×${lastGain.mult}` : ''}
          </span>
        )}
        {body}
      </div>

      {/* Feedback-Panel */}
      {feedback && (
        <div
          className={`-mx-4 -mb-4 mt-6 animate-slideup rounded-t-[28px] border-t px-5 pb-[max(var(--sab),20px)] pt-5 sm:mx-0 sm:mb-0 sm:rounded-[28px] sm:border ${
            feedback.correct ? 'border-go/30 bg-[#0d1f14]' : 'border-bad/30 bg-[#230f10]'
          }`}
        >
          <div className="flex items-start gap-3">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${feedback.correct ? 'bg-go text-black' : 'bg-bad text-white'}`}>
              {feedback.correct ? <IconCheck size={22} /> : <IconX size={20} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-[18px] font-bold ${feedback.correct ? 'text-go' : 'text-bad'}`}>
                {feedback.correct ? ['Richtig!', 'Sehr gut!', 'Perfekt!', '¡Genial!', 'Отлично!'][combo % 5] : 'Nicht ganz.'}
              </p>
              {feedback.note && <p className="text-sm text-ink-200">{feedback.note}</p>}
              {(!feedback.correct || ex.kind === 'build' || ex.kind === 'write') && (
                <div className="mt-1 text-[15px] text-ink-200">
                  <span className="text-ink-400">Lösung: </span>
                  <TargetText text={feedback.solution} lang={lang} className="font-semibold" />
                </div>
              )}
            </div>
          </div>
          <button className={`mt-4 w-full ${feedback.correct ? 'btn-go' : 'btn-bad'}`} onClick={next} autoFocus>
            Weiter
          </button>
        </div>
      )}

      {confirmExit && (
        <div className="fixed inset-0 z-[55] grid place-items-center bg-black/75 p-6 backdrop-blur-sm" onClick={() => setConfirmExit(false)}>
          <div className="w-full max-w-xs animate-pop rounded-[24px] border border-white/10 bg-ink-850 p-5 text-center" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-bold">Runde abbrechen?</p>
            <p className="mt-1 text-sm text-ink-400">Dein Wortfortschritt bleibt gespeichert, die XP dieser Runde aber nicht.</p>
            <div className="mt-5 grid gap-2">
              <button className="btn-primary" onClick={() => setConfirmExit(false)}>Weiterlernen</button>
              <button className="btn-ghost text-bad" onClick={exitNow}>Abbrechen</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-black">
      <div className="pt-safe pl-safe pr-safe mx-auto flex min-h-full max-w-2xl flex-col px-4 pb-4 sm:pb-8">
        <div className="flex flex-1 flex-col pt-3">{children}</div>
      </div>
    </div>
  );
}
