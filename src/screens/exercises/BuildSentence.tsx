import { useEffect, useState } from 'react';
import type { ExerciseProps } from './types';
import { useStore } from '../../state/store';
import { COURSES } from '../../data';
import { speak } from '../../lib/speech';
import { normalize, tokenize } from '../../lib/answer';
import { translitRu } from '../../lib/translit';
import { sfx } from '../../lib/sound';

/** Satzbau mit klickbaren Wort-Bausteinen */
export function BuildSentence({ ex, lang, locked, onResult }: ExerciseProps) {
  const { state } = useStore();
  const s = ex.sentence!;
  const tokens = ex.tokens ?? [];
  const [chosen, setChosen] = useState<number[]>([]);
  const [checked, setChecked] = useState<null | boolean>(null);
  const showTr = lang === 'ru' && state.settings.translit;

  const add = (i: number) => {
    if (locked || checked !== null) return;
    sfx.tap();
    setChosen((c) => [...c, i]);
  };
  const remove = (i: number) => {
    if (locked || checked !== null) return;
    setChosen((c) => c.filter((x) => x !== i));
  };

  const check = () => {
    const built = chosen.map((i) => tokens[i]).join(' ');
    const correct = normalize(built) === normalize(tokenize(s.target).join(' '));
    setChecked(correct);
    speak(s.target, COURSES[lang].speechCode);
    onResult({ correct, quality: correct ? 4 : 1, solution: s.target });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && chosen.length && checked === null && !locked) check();
      if (e.key === 'Backspace' && chosen.length && checked === null) setChosen((c) => c.slice(0, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const Token = ({ t, onClick, ghost }: { t: string; onClick?: () => void; ghost?: boolean }) => (
    <button
      onClick={onClick}
      disabled={ghost}
      className={`rounded-xl border px-3.5 py-2 text-[17px] font-medium transition active:scale-95 ${
        ghost ? 'border-white/5 bg-white/[0.02] text-transparent' : 'border-white/15 bg-ink-750 shadow-[0_3px_0_rgba(255,255,255,0.06)] hover:border-white/30'
      }`}
    >
      <span className="flex flex-col items-center leading-tight">
        {t}
        {showTr && !ghost && <span className="font-mono text-[10px] text-steel">{translitRu(t)}</span>}
      </span>
    </button>
  );

  return (
    <div className="flex flex-1 flex-col">
      <p className="label mb-4">Bilde den Satz</p>
      <p className="mb-6 text-[26px] font-bold leading-snug tracking-tight">„{s.de}“</p>

      <div
        className={`mb-6 flex min-h-[124px] flex-wrap content-start gap-2 rounded-2xl border border-dashed p-3 transition ${
          checked === true ? 'border-go/60 bg-go/5' : checked === false ? 'animate-shake border-bad/60 bg-bad/5' : 'border-white/15'
        }`}
      >
        {chosen.length === 0 && <span className="self-center px-1 text-sm text-ink-500">Tippe die Bausteine in der richtigen Reihenfolge an …</span>}
        {chosen.map((i) => (
          <Token key={i} t={tokens[i]} onClick={() => remove(i)} />
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {tokens.map((t, i) => (chosen.includes(i) ? <Token key={i} t={t} ghost /> : <Token key={i} t={t} onClick={() => add(i)} />))}
      </div>

      {checked === null && (
        <button className="btn-primary mt-auto w-full" disabled={!chosen.length || locked} onClick={check}>
          Prüfen
        </button>
      )}
    </div>
  );
}
