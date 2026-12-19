import { useEffect, useRef, useState } from 'react';
import type { ExerciseProps } from './types';
import { useStore } from '../../state/store';
import { COURSES } from '../../data';
import { speak } from '../../lib/speech';
import { checkAnswer, normalize } from '../../lib/answer';
import { hasCyrillic, translitRu } from '../../lib/translit';
import { SpecialKeys } from '../../components/SpecialKeys';
import { IconBulb } from '../../components/Icons';

/** Schreib-Challenge: Deutsch → Zielsprache tippen, mit Tipp-Funktion */
export function WriteChallenge({ ex, lang, locked, onResult }: ExerciseProps) {
  const { state } = useStore();
  const item = ex.item!;
  const [value, setValue] = useState('');
  const [hints, setHints] = useState(0);
  const [done, setDone] = useState<null | 'ok' | 'bad'>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const target = item.target.split('/')[0].trim();

  useEffect(() => {
    // Auf Desktop direkt fokussieren; auf iPhone nicht, damit die Tastatur nicht sofort aufpoppt
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
  }, []);

  const insert = (s: string) => {
    const el = inputRef.current;
    if (!el) return setValue((v) => v + s);
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + s + value.slice(end);
    setValue(next);
    requestAnimationFrame(() => {
      el.setSelectionRange(start + s.length, start + s.length);
    });
  };
  const backspace = () => setValue((v) => v.slice(0, -1));

  const hint = () => {
    const n = Math.min(target.length, hints + 1);
    setHints(n);
    setValue(target.slice(0, n));
  };

  const submit = (giveUp = false) => {
    if (done || locked) return;
    let res = giveUp ? 'wrong' : checkAnswer(value, item.target);
    let note: string | undefined;
    // Russisch ohne kyrillische Tastatur: Transliteration akzeptieren
    if (res === 'wrong' && lang === 'ru' && value && !hasCyrillic(value) && normalize(value) === normalize(translitRu(target))) {
      res = 'correct';
      note = 'Transliteration erkannt – versuch es nächstes Mal auf Kyrillisch!';
    }
    if (res === 'accent') note = 'Fast! Achte auf die Akzente.';
    if (res === 'typo') note = 'Kleiner Tippfehler – zählt trotzdem.';
    const correct = res !== 'wrong';
    const quality = !correct ? 1 : res === 'correct' && hints === 0 && !note ? 5 : hints > target.length / 2 ? 3 : 4;
    setDone(correct ? 'ok' : 'bad');
    speak(target, COURSES[lang].speechCode);
    onResult({ correct, quality, solution: target, note });
  };

  return (
    <div className="flex flex-1 flex-col">
      <p className="label mb-4">Schreib-Challenge</p>
      <p className="text-[34px] font-bold leading-tight tracking-tight">{item.de}</p>
      <p className="mb-6 mt-1 text-sm text-ink-400">auf {COURSES[lang].name}{item.note ? ` · ${item.note}` : ''}</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-3"
      >
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={!!done || locked}
          lang={lang}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          placeholder={lang === 'ru' ? 'Antwort (Kyrillisch oder Lautschrift)' : 'Deine Antwort …'}
          className={`input !py-4 !text-[20px] ${done === 'ok' ? '!border-go' : done === 'bad' ? '!border-bad animate-shake' : ''}`}
        />
        {!done && <SpecialKeys lang={lang} onInsert={insert} onBackspace={backspace} />}
        {hints > 0 && !done && lang === 'ru' && state.settings.translit && (
          <p className="font-mono text-xs text-steel">Tipp-Lautschrift: {translitRu(target)}</p>
        )}
      </form>

      {!done && (
        <div className="mt-auto grid grid-cols-[auto_auto_1fr] gap-2 pt-6">
          <button type="button" className="btn-ghost !px-4" onClick={hint} disabled={hints >= target.length}>
            <IconBulb size={18} /> Tipp
          </button>
          <button type="button" className="btn-ghost !px-4 text-ink-400" onClick={() => submit(true)}>
            Weiß nicht
          </button>
          <button type="button" className="btn-primary" disabled={!value.trim()} onClick={() => submit()}>
            Prüfen
          </button>
        </div>
      )}
    </div>
  );
}
