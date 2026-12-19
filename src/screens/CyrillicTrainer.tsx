import { useState } from 'react';
import { useStore } from '../state/store';
import { useNav } from '../nav';
import { CYRILLIC, GROUP_LABEL, READING_WORDS, type CyrLetter, type LetterGroup } from '../data/cyrillic';
import { shuffle } from '../lib/exercises';
import { translitRu } from '../lib/translit';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sound';
import { fireConfetti } from '../components/Confetti';
import { ProgressBar, Sheet, SpeakButtons } from '../components/ui';
import { IconChevronLeft, IconTrophy } from '../components/Icons';

interface Q {
  prompt: string;
  sub: string;
  answer: string;
  options: string[];
  speakText: string;
}

function makeQuiz(): Q[] {
  const letters = shuffle(CYRILLIC.filter((l) => l.group !== 'zeichen')).slice(0, 8);
  const translits = [...new Set(CYRILLIC.filter((l) => l.group !== 'zeichen').map((l) => l.translit))];
  const letterQs: Q[] = letters.map((l) => ({
    prompt: `${l.upper} ${l.lower}`,
    sub: 'Welcher Laut?',
    answer: l.translit,
    options: shuffle([l.translit, ...shuffle(translits.filter((t) => t !== l.translit)).slice(0, 3)]),
    speakText: l.example,
  }));
  const words = shuffle(READING_WORDS).slice(0, 5);
  const wordQs: Q[] = words.map((w) => {
    const ans = translitRu(w.word);
    const others = shuffle(READING_WORDS.filter((x) => x.word !== w.word)).slice(0, 3).map((x) => translitRu(x.word));
    return { prompt: w.word, sub: 'Lies das Wort', answer: ans, options: shuffle([ans, ...others]), speakText: w.word };
  });
  return shuffle([...letterQs, ...wordQs]);
}

export function CyrillicTrainer() {
  const nav = useNav();
  const { state, commitSession } = useStore();
  const [tab, setTab] = useState<'alphabet' | 'quiz'>('alphabet');
  const [detail, setDetail] = useState<CyrLetter | null>(null);
  const [quiz, setQuiz] = useState<Q[] | null>(null);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<null | { pct: number; xp: number }>(null);

  const startQuiz = () => {
    setQuiz(makeQuiz());
    setQi(0);
    setScore(0);
    setPicked(null);
    setResult(null);
    setTab('quiz');
  };

  const answer = (opt: string) => {
    if (!quiz || picked) return;
    const q = quiz[qi];
    setPicked(opt);
    const ok = opt === q.answer;
    if (ok) {
      setScore((s) => s + 1);
      sfx.correct();
    } else sfx.wrong();
    speak(q.speakText, 'ru-RU');
  };

  const nextQ = () => {
    if (!quiz) return;
    if (qi + 1 < quiz.length) {
      setQi(qi + 1);
      setPicked(null);
      return;
    }
    const pct = score / quiz.length;
    const xp = score * 4 + 10;
    commitSession({ lang: 'ru', xp, cyrillicScore: pct });
    setResult({ pct, xp });
    sfx.complete();
    if (state.settings.confetti && pct >= 0.8) fireConfetti();
  };

  const groups: LetterGroup[] = ['gleich', 'falsch', 'neu', 'zeichen'];

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-black">
      <div className="pt-safe pl-safe pr-safe mx-auto max-w-3xl px-4 pb-[max(var(--sab),24px)]">
        <div className="flex items-center gap-3 pt-3">
          <button onClick={nav.close} className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-ink-300 hover:text-white" aria-label="Zurück">
            <IconChevronLeft size={18} />
          </button>
          <div className="flex-1">
            <p className="label">Russisch · Spezialtrainer</p>
            <p className="text-[20px] font-bold leading-tight">Kyrillisches Alphabet</p>
          </div>
        </div>

        <div className="mt-5 flex rounded-xl border border-white/10 p-1 font-mono text-[11px] uppercase tracking-[0.14em]">
          {(['alphabet', 'quiz'] as const).map((t) => (
            <button
              key={t}
              onClick={() => (t === 'quiz' ? (quiz && !result ? setTab('quiz') : startQuiz()) : setTab(t))}
              className={`flex-1 rounded-lg py-2 transition ${tab === t ? 'bg-white/10 text-white' : 'text-ink-400'}`}
            >
              {t === 'alphabet' ? 'Alphabet (33)' : 'Quiz'}
            </button>
          ))}
        </div>

        {tab === 'alphabet' && (
          <div className="mt-5 space-y-6">
            <p className="text-sm text-ink-400">Tippe auf einen Buchstaben für Aussprache & Beispielwort. <span className="text-bad">Falsche Freunde</span> sehen aus wie lateinische Buchstaben, klingen aber anders.</p>
            {groups.map((g) => (
              <section key={g}>
                <p className={`label mb-2 ${g === 'falsch' ? '!text-bad' : ''}`}>{GROUP_LABEL[g]}</p>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
                  {CYRILLIC.filter((l) => l.group === g).map((l) => (
                    <button
                      key={l.upper}
                      onClick={() => {
                        setDetail(l);
                        speak(l.example, 'ru-RU', { force: true });
                      }}
                      className={`card flex aspect-square flex-col items-center justify-center transition active:scale-95 hover:border-white/20 ${g === 'falsch' ? '!border-bad/25' : ''}`}
                    >
                      <span className="text-[28px] font-semibold leading-none">
                        {l.upper}
                        <span className="text-ink-400">{l.lower}</span>
                      </span>
                      <span className="mt-1.5 font-mono text-[11px] text-steel">{l.translit}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
            <button className="btn-xp w-full" onClick={startQuiz}>
              Quiz starten
            </button>
          </div>
        )}

        {tab === 'quiz' && quiz && !result && (
          <div className="mt-6">
            <ProgressBar value={(qi + (picked ? 1 : 0)) / quiz.length} color="xp" height={6} />
            <p className="label mt-6">{quiz[qi].sub}</p>
            <div className="widget dot-grid mt-3 flex flex-col items-center justify-center py-10">
              <p className="text-[64px] font-bold leading-none tracking-tight">{quiz[qi].prompt}</p>
              {picked && <SpeakButtons text={quiz[qi].speakText} lang="ru" className="mt-5 animate-rise" />}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {quiz[qi].options.map((o) => {
                const isAns = o === quiz[qi].answer;
                return (
                  <button
                    key={o}
                    onClick={() => answer(o)}
                    disabled={!!picked}
                    className={`min-h-[60px] rounded-2xl border px-4 font-mono text-[18px] transition active:scale-[0.97] ${
                      picked ? (isAns ? 'animate-pop border-go bg-go/15' : o === picked ? 'animate-shake border-bad bg-bad/15' : 'border-white/5 text-ink-500') : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                    }`}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
            {picked && (
              <button className="btn-primary mt-5 w-full animate-rise" onClick={nextQ}>
                {qi + 1 < quiz.length ? 'Weiter' : 'Auswerten'}
              </button>
            )}
          </div>
        )}

        {tab === 'quiz' && result && (
          <div className="mt-10 flex flex-col items-center text-center">
            <div className="grid h-20 w-20 animate-pop place-items-center rounded-[26px] bg-gradient-to-br from-xp to-xp-soft text-black shadow-xpglow">
              <IconTrophy size={38} />
            </div>
            <p className="mt-5 text-[48px] font-extralight leading-none">{Math.round(result.pct * 100)}%</p>
            <p className="mt-2 text-lg font-bold">{result.pct >= 0.8 ? 'Kyrillisch-Entdecker!' : 'Weiter üben!'}</p>
            <p className="text-ink-400">+{result.xp} XP · Bestwert {Math.round(Math.max(state.stats.cyrillicBest, result.pct) * 100)}%</p>
            <div className="mt-8 grid w-full max-w-sm gap-2">
              <button className="btn-xp" onClick={startQuiz}>Nochmal</button>
              <button className="btn-ghost" onClick={() => setTab('alphabet')}>Zum Alphabet</button>
            </div>
          </div>
        )}
      </div>

      <Sheet open={!!detail} onClose={() => setDetail(null)} title="Buchstabe">
        {detail && (
          <div className="text-center">
            <p className="text-[96px] font-bold leading-none">
              {detail.upper}
              <span className="text-ink-400">{detail.lower}</span>
            </p>
            <p className="mt-2 font-mono text-xl text-steel">[{detail.translit}]</p>
            <p className="mt-3 text-ink-200">{detail.sound}</p>
            <div className="card mx-auto mt-6 flex max-w-xs items-center justify-between gap-3 p-4 text-left">
              <div>
                <p className="label">Beispiel</p>
                <p className="text-[24px] font-bold">{detail.example}</p>
                <p className="font-mono text-xs text-steel">{translitRu(detail.example)}</p>
                <p className="text-sm text-ink-400">{detail.meaning}</p>
              </div>
              <SpeakButtons text={detail.example} lang="ru" />
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
