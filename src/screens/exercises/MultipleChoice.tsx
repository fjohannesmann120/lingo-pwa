import { useEffect, useState } from 'react';
import type { ExerciseProps } from './types';
import { useStore } from '../../state/store';
import { COURSES } from '../../data';
import { speak } from '../../lib/speech';
import { translitRu } from '../../lib/translit';
import { SpeakButtons, TargetText } from '../../components/ui';
import { IconSpeaker } from '../../components/Icons';

/** Deckt mc (Ziel→DE), mcReverse (DE→Ziel) und listen (Audio→DE) ab. */
export function MultipleChoice({ ex, lang, locked, onResult, onCantListen }: ExerciseProps) {
  const { state } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  const item = ex.item!;
  const code = COURSES[lang].speechCode;
  const answerField = ex.kind === 'mcReverse' ? item.target : item.de;
  const options = ex.options ?? [];

  useEffect(() => {
    if (ex.kind === 'listen' || (ex.kind === 'mc' && state.settings.autoSpeak)) {
      const t = setTimeout(() => speak(item.target, code), 250);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex.key]);

  const choose = (opt: string) => {
    if (locked || picked) return;
    setPicked(opt);
    const correct = opt === answerField;
    if (ex.kind === 'mcReverse' && state.settings.autoSpeak) speak(item.target, code);
    onResult({ correct, quality: correct ? 4 : 1, solution: ex.kind === 'mcReverse' ? item.target : `${item.target} = ${item.de}` });
  };

  // Tastatur 1–4 (Mac)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) choose(options[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const title = { mc: 'Was bedeutet das?', mcReverse: 'Wie sagt man das?', listen: 'Was hörst du?' }[ex.kind as 'mc' | 'mcReverse' | 'listen'];

  return (
    <div className="flex flex-1 flex-col">
      <p className="label mb-4">{title}</p>

      {ex.kind === 'listen' ? (
        <div className="mb-8 flex items-center gap-4">
          <button
            onClick={() => speak(item.target, code, { force: true })}
            className="grid h-24 w-24 place-items-center rounded-[28px] bg-sky text-white shadow-glow transition active:scale-95"
            aria-label="Nochmal abspielen"
          >
            <IconSpeaker size={40} />
          </button>
          <div>
            <SpeakButtons text={item.target} lang={lang} size="md" />
            <p className="mt-2 text-sm text-ink-400">Tippe zum Wiederholen</p>
            {onCantListen && !picked && (
              <button onClick={onCantListen} className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-sky-glow underline-offset-4 hover:underline">
                Kann gerade nicht hören
              </button>
            )}
          </div>
        </div>
      ) : ex.kind === 'mc' ? (
        <div className="mb-8 flex items-center justify-between gap-4">
          <TargetText text={item.target} lang={lang} className="text-[38px] font-bold leading-tight tracking-tight" translitClass="!text-[14px]" />
          <SpeakButtons text={item.target} lang={lang} />
        </div>
      ) : (
        <div className="mb-8">
          <p className="text-[34px] font-bold leading-tight tracking-tight">{item.de}</p>
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2">
        {options.map((opt, i) => {
          const isAnswer = opt === answerField;
          const state_ = picked ? (isAnswer ? 'right' : opt === picked ? 'wrong' : 'dim') : 'idle';
          return (
            <button
              key={opt + i}
              onClick={() => choose(opt)}
              disabled={!!picked}
              className={`flex min-h-[60px] items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[17px] transition active:scale-[0.98] ${
                state_ === 'right'
                  ? 'animate-pop border-go bg-go/15 text-white'
                  : state_ === 'wrong'
                    ? 'animate-shake border-bad bg-bad/15 text-white'
                    : state_ === 'dim'
                      ? 'border-white/5 text-ink-500'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
              }`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-white/10 font-mono text-[11px] text-ink-400">{i + 1}</span>
              <span className="flex flex-col">
                <span className="font-medium">{opt}</span>
                {ex.kind === 'mcReverse' && lang === 'ru' && state.settings.translit && (
                  <span className="font-mono text-[11px] text-steel">{translitRu(opt)}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
