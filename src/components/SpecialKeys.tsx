import { useState } from 'react';
import type { Lang } from '../types';
import { IconBackspace, IconKeyboard } from './Icons';
import { sfx } from '../lib/sound';

const ES_CHARS = ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'];
const RU_ROWS = ['йцукенгшщзхъ', 'фывапролджэё', 'ячсмитьбю'];

interface Props {
  lang: Lang;
  onInsert: (s: string) => void;
  onBackspace: () => void;
}

/** Spanisch: Sonderzeichen-Leiste. Russisch: einblendbare kyrillische Tastatur (ЙЦУКЕН). */
export function SpecialKeys({ lang, onInsert, onBackspace }: Props) {
  const [showRu, setShowRu] = useState(false);
  const key = 'h-10 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.05] text-[17px] text-ink-100 transition active:scale-90 active:bg-white/15';

  if (lang === 'es') {
    return (
      <div className="flex gap-1.5">
        {ES_CHARS.map((c) => (
          <button key={c} type="button" className={key} onMouseDown={(e) => e.preventDefault()} onClick={() => { sfx.tap(); onInsert(c); }}>
            {c}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setShowRu((v) => !v)}
        className="chip"
      >
        <IconKeyboard size={14} /> {showRu ? 'Kyrillische Tastatur ausblenden' : 'Kyrillische Tastatur'}
      </button>
      {showRu && (
        <div className="space-y-1.5 rounded-2xl border border-white/[0.06] bg-ink-900 p-2 animate-rise">
          {RU_ROWS.map((row, i) => (
            <div key={i} className="flex gap-1">
              {[...row].map((c) => (
                <button key={c} type="button" className={key + ' !h-11 !text-[16px]'} onMouseDown={(e) => e.preventDefault()} onClick={() => { sfx.tap(); onInsert(c); }}>
                  {c}
                </button>
              ))}
              {i === 2 && (
                <button type="button" aria-label="Löschen" className={key + ' !h-11 grid !flex-[1.6] place-items-center'} onMouseDown={(e) => e.preventDefault()} onClick={onBackspace}>
                  <IconBackspace size={18} />
                </button>
              )}
            </div>
          ))}
          <button type="button" className={key + ' !h-10 w-full font-mono text-xs uppercase tracking-widest text-ink-400'} onMouseDown={(e) => e.preventDefault()} onClick={() => onInsert(' ')}>
            Leerzeichen
          </button>
        </div>
      )}
    </div>
  );
}
