import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../state/store';
import { COURSES } from '../data';
import { speak } from '../lib/speech';
import { sfx } from '../lib/sound';
import { translitRu } from '../lib/translit';
import type { Lang } from '../types';
import { IconSlow, IconSpeaker, IconX } from './Icons';

/** Abschnittskopf im Planner-Stil: Icon + Mono-Label + Linie */
export function SectionHeader({ icon, title, right, className = '' }: { icon?: ReactNode; title: string; right?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-3 border-b border-white/[0.06] px-4 py-3.5 ${className}`}>
      {icon && <span className="text-ink-300">{icon}</span>}
      <span className="label-strong flex-1">{title}</span>
      {right}
    </div>
  );
}

export function ProgressBar({ value, color = 'sky', height = 6, glow = true }: { value: number; color?: 'sky' | 'xp' | 'go' | 'bad' | 'steel'; height?: number; glow?: boolean }) {
  const bg = { sky: 'bg-sky', xp: 'bg-xp', go: 'bg-go', bad: 'bg-bad', steel: 'bg-steel' }[color];
  const sh = glow ? { sky: 'shadow-glow', xp: 'shadow-xpglow', go: '', bad: '', steel: '' }[color] : '';
  return (
    <div className="w-full overflow-hidden rounded-full bg-white/[0.08]" style={{ height }}>
      <div className={`h-full rounded-full ${bg} ${sh} transition-[width] duration-700 ease-out`} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

/** Segmentierte XP-Leiste wie in der Referenz */
export function SegmentBar({ value, segments = 12 }: { value: number; segments?: number }) {
  const filled = value * segments;
  return (
    <div className="flex gap-[3px]">
      {Array.from({ length: segments }, (_, i) => {
        const f = Math.max(0, Math.min(1, filled - i));
        return (
          <div key={i} className="relative h-3 flex-1 overflow-hidden rounded-[3px] bg-white/[0.08]">
            <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-xp to-xp-soft transition-[width] duration-700" style={{ width: `${f * 100}%` }} />
          </div>
        );
      })}
    </div>
  );
}

export function SpeakButtons({ text, lang, size = 'md', showSlow = true, className = '' }: { text: string; lang: Lang; size?: 'sm' | 'md' | 'lg'; showSlow?: boolean; className?: string }) {
  const { state } = useStore();
  const code = COURSES[lang].speechCode;
  const dim = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-14 w-14' }[size];
  const icon = { sm: 16, md: 18, lg: 24 }[size];
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        aria-label="Vorlesen"
        onClick={(e) => {
          e.stopPropagation();
          speak(text, code, { force: true });
        }}
        className={`${dim} grid place-items-center rounded-full border border-white/10 bg-white/[0.05] text-ink-100 transition hover:bg-white/10 active:scale-90`}
      >
        <IconSpeaker size={icon} />
      </button>
      {showSlow && (
        <button
          type="button"
          aria-label="Langsam vorlesen"
          onClick={(e) => {
            e.stopPropagation();
            speak(text, code, { slow: true, slowRate: state.settings.slowRate, force: true });
          }}
          className={`${dim} grid place-items-center rounded-full border border-white/10 bg-white/[0.02] text-ink-400 transition hover:text-ink-100 active:scale-90`}
        >
          <span className="relative">
            <IconSlow size={icon} />
            <span className="absolute -bottom-1.5 -right-2 font-mono text-[8px] font-bold text-ink-400">0.5</span>
          </span>
        </button>
      )}
    </div>
  );
}

/** Zielwort + optionale Lautschrift */
export function TargetText({ text, lang, className = '', translitClass = '' }: { text: string; lang: Lang; className?: string; translitClass?: string }) {
  const { state } = useStore();
  return (
    <span className="inline-flex flex-col">
      <span className={className}>{text}</span>
      {lang === 'ru' && state.settings.translit && <span className={`font-mono text-[12px] tracking-wide text-steel ${translitClass}`}>{translitRu(text)}</span>}
    </span>
  );
}

export function LangSwitch({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useStore();
  return (
    <div className="relative flex rounded-full border border-white/10 bg-white/[0.04] p-1" role="tablist" aria-label="Sprache wählen">
      <div
        className="absolute inset-y-1 w-[calc(50%-4px)] rounded-full bg-ink-100 transition-transform duration-300 ease-out"
        style={{ transform: lang === 'es' ? 'translateX(0)' : 'translateX(100%)' }}
      />
      {(['es', 'ru'] as Lang[]).map((l) => (
        <button
          key={l}
          role="tab"
          aria-selected={lang === l}
          onClick={() => {
            if (lang !== l) {
              sfx.tap();
              setLang(l);
            }
          }}
          className={`relative z-10 flex items-center justify-center gap-1.5 rounded-full font-mono text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors ${compact ? 'px-3 py-1.5' : 'px-4 py-2'} ${lang === l ? 'text-black' : 'text-ink-300'}`}
        >
          <span className="text-[13px] leading-none">{COURSES[l].flag}</span>
          {l === 'es' ? 'ES' : 'RU'}
        </button>
      ))}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  // Portal nach <body>: sonst bricht ein Eltern-Element mit backdrop-filter (z. B. die Kopfzeile) das „fixed“-Layout
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        className="pb-safe max-h-[92dvh] w-full max-w-lg animate-slideup overflow-y-auto rounded-t-[28px] border border-white/10 bg-ink-850 sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.06] bg-ink-850/95 px-5 py-4 backdrop-blur">
          <span className="label-strong">{title}</span>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-white/5 text-ink-300 hover:text-white" aria-label="Schließen">
            <IconX size={16} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-4" style={{ paddingTop: 'calc(var(--sat) + 12px)' }}>
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismissToast(t.id)}
          className="pointer-events-auto flex w-full max-w-sm animate-pop items-center gap-3 rounded-2xl border border-white/10 bg-ink-800/95 p-3 pr-4 text-left shadow-2xl backdrop-blur-xl"
        >
          <span
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl font-mono text-sm font-bold ${
              t.tone === 'achievement' ? 'bg-gradient-to-br from-xp to-xp-soft text-black' : t.tone === 'level' ? 'bg-steel text-black' : t.tone === 'error' ? 'bg-bad text-white' : 'bg-go text-black'
            }`}
          >
            {t.icon ?? '✓'}
          </span>
          <span className="min-w-0">
            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-ink-400">
              {t.tone === 'achievement' ? 'Erfolg freigeschaltet' : t.tone === 'level' ? 'Level up' : t.tone === 'error' ? 'Fehler' : 'Info'}
            </span>
            <span className="block truncate font-semibold">{t.title}</span>
            {t.desc && <span className="block truncate text-xs text-ink-400">{t.desc}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

export function Pill({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'xp' | 'go' | 'bad' | 'sky' }) {
  const cls = {
    default: 'border-white/10 bg-white/[0.05] text-ink-200',
    xp: 'border-xp/30 bg-xp/15 text-xp-soft',
    go: 'border-go/30 bg-go/10 text-go',
    bad: 'border-bad/30 bg-bad/10 text-bad',
    sky: 'border-sky/40 bg-sky text-white shadow-glow',
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] ${cls}`}>{children}</span>;
}
