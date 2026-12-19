import { useEffect, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { useNav } from '../nav';
import { COURSES, allItems } from '../data';
import { review as srsReview, difficulty, intervalLabel } from '../lib/srs';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sound';
import { translitRu } from '../lib/translit';
import { fireConfetti } from '../components/Confetti';
import { ProgressBar, SpeakButtons } from '../components/ui';
import { IconCards, IconX } from '../components/Icons';
import type { VocabItem } from '../types';

interface Props {
  itemIds: string[];
  title: string;
  reverse?: boolean;
}

const GRADES = [
  { q: 1, label: 'Nochmal', key: '1', cls: 'border-bad/40 text-bad' },
  { q: 3, label: 'Schwer', key: '2', cls: 'border-xp/40 text-xp-soft' },
  { q: 4, label: 'Gut', key: '3', cls: 'border-sky/40 text-sky-glow' },
  { q: 5, label: 'Leicht', key: '4', cls: 'border-go/40 text-go' },
];

export function Flashcards({ itemIds, title, reverse = false }: Props) {
  const { state, lang, recordAnswer, commitSession } = useStore();
  const nav = useNav();
  const lp = state.langs[lang];
  const code = COURSES[lang].speechCode;

  const [queue, setQueue] = useState<VocabItem[]>(() => {
    const map = new Map(allItems(lang, lp.custom).map((i) => [i.id, i]));
    return itemIds
      .map((id) => map.get(id))
      .filter((x): x is VocabItem => !!x)
      .sort((a, b) => difficulty(lp.srs[b.id]) - difficulty(lp.srs[a.id]))
      .slice(0, 25);
  });
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const stats = useRef({ reviewed: 0, good: 0, xp: 0 });
  const total = useRef(queue.length);
  const committed = useRef(false);

  const card = queue[pos];

  const commit = () => {
    if (committed.current || stats.current.reviewed === 0) return;
    committed.current = true;
    commitSession({ lang, xp: stats.current.xp, reviews: stats.current.reviewed });
  };

  useEffect(() => {
    if (card && !reverse && !flipped && state.settings.autoSpeak) {
      const t = setTimeout(() => speak(card.target, code), 200);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos]);

  const flip = () => {
    if (!flipped) {
      sfx.flip();
      setFlipped(true);
      if (reverse) speak(card.target, code);
    }
  };

  const grade = (q: number) => {
    if (!flipped || !card) return;
    recordAnswer(lang, card.id, q, 'review');
    stats.current.reviewed += 1;
    if (q >= 3) {
      stats.current.good += 1;
      stats.current.xp += q === 5 ? 6 : 5;
      sfx.correct();
    } else {
      stats.current.xp += 1;
      sfx.wrong();
      setQueue((qq) => [...qq, card]); // später in dieser Runde nochmal
    }
    setFlipped(false);
    if (pos + 1 >= queue.length + (q < 3 ? 1 : 0)) {
      setDone(true);
      commit();
      sfx.complete();
      if (state.settings.confetti) fireConfetti(0.8);
    } else {
      setPos((p) => p + 1);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (done) nav.close();
        else flip();
      }
      const g = GRADES.find((x) => x.key === e.key);
      if (g) grade(g.q);
      if (e.key === 'Escape') {
        commit();
        nav.close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const exit = () => {
    commit();
    nav.close();
  };

  const preview = (q: number) => (card ? intervalLabel(srsReview(lp.srs[card.id], q).interval) : '');
  const showTr = lang === 'ru' && state.settings.translit;

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-black">
      <div className="pt-safe pl-safe pr-safe mx-auto flex min-h-full max-w-xl flex-col px-4 pb-[max(var(--sab),20px)]">
        <div className="flex items-center gap-3 pt-3">
          <button onClick={exit} className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-ink-300 hover:text-white" aria-label="Schließen">
            <IconX size={18} />
          </button>
          <div className="flex-1">
            <ProgressBar value={done ? 1 : pos / Math.max(queue.length, 1)} color="sky" height={8} />
          </div>
          <span className="font-mono text-xs text-ink-400">{Math.min(pos + 1, queue.length)}/{queue.length}</span>
        </div>
        <p className="label mt-5">{title}</p>

        {!card || done ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className="mb-5 grid h-20 w-20 animate-pop place-items-center rounded-[26px] bg-sky text-white shadow-glow">
              <IconCards size={36} />
            </div>
            <h2 className="text-[30px] font-extrabold tracking-tight">{total.current ? 'Review geschafft!' : 'Keine Karten'}</h2>
            {total.current > 0 && (
              <p className="mt-2 text-ink-400">
                {stats.current.reviewed} Karten · {stats.current.good} gewusst · <span className="text-xp">+{stats.current.xp} XP</span>
              </p>
            )}
            <button className="btn-primary mt-8 w-full max-w-xs" onClick={() => nav.close()}>
              Fertig
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-1 items-center py-6 [perspective:1400px]">
              <div
                role="button"
                tabIndex={0}
                onClick={flip}
                className="relative h-[min(56dvh,420px)] cursor-pointer w-full transition-transform duration-500 [transform-style:preserve-3d]"
                style={{ transform: flipped ? 'rotateY(180deg)' : 'none' }}
                aria-label="Karte umdrehen"
              >
                {/* Vorderseite */}
                <div className="widget dot-grid absolute inset-0 flex flex-col items-center justify-center p-6 [backface-visibility:hidden]">
                  <span className="label absolute left-5 top-5">{reverse ? 'Deutsch' : COURSES[lang].name}</span>
                  {reverse ? (
                    <p className="text-center text-[34px] font-bold leading-tight">{card.de}</p>
                  ) : (
                    <>
                      <p className="text-center text-[42px] font-bold leading-tight tracking-tight">{card.target}</p>
                      {showTr && <p className="mt-2 font-mono text-[15px] text-steel">{translitRu(card.target)}</p>}
                      <SpeakButtons text={card.target} lang={lang} className="mt-6" />
                    </>
                  )}
                  <span className="label absolute bottom-5">Tippen zum Umdrehen</span>
                </div>
                {/* Rückseite */}
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-widget border border-white/10 bg-gradient-to-br from-ink-750 to-ink-900 p-6 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                  <span className="label absolute left-5 top-5">Lösung</span>
                  <p className="text-center text-[40px] font-bold leading-tight tracking-tight">{card.target}</p>
                  {showTr && <p className="mt-1 font-mono text-[15px] text-steel">{translitRu(card.target)}</p>}
                  <div className="my-5 h-px w-12 bg-white/15" />
                  <p className="text-center text-[22px] text-ink-200">{card.de}</p>
                  {card.note && <p className="mt-3 max-w-xs text-center text-sm text-ink-400">{card.note}</p>}
                  <SpeakButtons text={card.target} lang={lang} className="mt-6" />
                </div>
              </div>
            </div>

            {flipped ? (
              <div className="grid animate-rise grid-cols-4 gap-2">
                {GRADES.map((g) => (
                  <button key={g.q} onClick={() => grade(g.q)} className={`flex flex-col items-center gap-0.5 rounded-2xl border bg-white/[0.03] py-3 transition active:scale-95 ${g.cls}`}>
                    <span className="text-[15px] font-semibold">{g.label}</span>
                    <span className="font-mono text-[10px] text-ink-400">{preview(g.q)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <button className="btn-primary w-full" onClick={flip}>
                Aufdecken
              </button>
            )}
            <p className="mt-3 hidden text-center font-mono text-[10px] uppercase tracking-widest text-ink-500 lg:block">Leertaste: umdrehen · 1–4: bewerten</p>
          </>
        )}
      </div>
    </div>
  );
}
