import { useRef, useState } from 'react';
import { useStore } from '../state/store';
import { COURSES, findCourseMatch } from '../data';
import { strength } from '../lib/srs';
import { translitRu } from '../lib/translit';
import { SectionHeader, Sheet, SpeakButtons, TargetText } from '../components/ui';
import { SpecialKeys } from '../components/SpecialKeys';
import { IconBook, IconPlus, IconSearch, IconTrash } from '../components/Icons';
import type { VocabItem } from '../types';

function StrengthDot({ v }: { v: number }) {
  const color = v === 0 ? 'bg-ink-600' : v < 0.3 ? 'bg-bad' : v < 0.65 ? 'bg-xp' : 'bg-go';
  return <span className={`h-2 w-2 shrink-0 rounded-full ${color}`} title={`Sicherheit ${Math.round(v * 100)}%`} />;
}

export function Words() {
  const { state, lang, addCustom, removeCustom } = useStore();
  const course = COURSES[lang];
  const lp = state.langs[lang];
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [showSentences, setShowSentences] = useState(false);

  const q = query.trim().toLowerCase();
  const match = (i: { target: string; de: string }) =>
    !q || i.target.toLowerCase().includes(q) || i.de.toLowerCase().includes(q) || (lang === 'ru' && translitRu(i.target).toLowerCase().includes(q));

  const Row = ({ item, onDelete }: { item: VocabItem; onDelete?: () => void }) => (
    <div className="flex items-center gap-3 px-4 py-3">
      <StrengthDot v={strength(lp.srs[item.id])} />
      <div className="min-w-0 flex-1">
        <TargetText text={item.target} lang={lang} className="font-semibold" />
        <p className="truncate text-sm text-ink-400">{item.de}{item.note ? <span className="text-ink-500"> · {item.note}</span> : null}</p>
        {item.custom && dupOf(item) && <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-xp-soft">Auch in Lektion „{dupOf(item)}“</p>}
      </div>
      <SpeakButtons text={item.target} lang={lang} size="sm" />
      {onDelete && (
        <button onClick={onDelete} className="grid h-8 w-8 place-items-center rounded-full text-ink-500 hover:bg-bad/10 hover:text-bad" aria-label="Löschen">
          <IconTrash size={16} />
        </button>
      )}
    </div>
  );

  const custom = lp.custom.filter(match);
  const dupOf = (i: VocabItem) => findCourseMatch(lang, i.target)?.lesson.title;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="label">Wortschatz · {course.name}</p>
          <h1 className="mt-1 text-[34px] font-extrabold leading-none tracking-tight">Wörter</h1>
        </div>
        <button className="btn-primary !px-4 !py-2.5" onClick={() => setOpen(true)}>
          <IconPlus size={18} /> Eigene
        </button>
      </div>

      <div className="relative">
        <IconSearch size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-500" />
        <input className="input !pl-11" placeholder="Suchen (Deutsch, Zielsprache, Lautschrift)" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-3 font-mono text-[10px] uppercase tracking-widest text-ink-500">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink-600" />Neu</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-bad" />Schwach</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-xp" />Mittel</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-go" />Sicher</span>
        </div>
        <button className="chip" onClick={() => setShowSentences((v) => !v)}>{showSentences ? 'Sätze aus' : 'Sätze an'}</button>
      </div>

      {(custom.length > 0 || !q) && (
        <section className="card overflow-hidden">
          <SectionHeader icon={<IconPlus size={18} />} title="Meine Wörter" right={<span className="font-mono text-[11px] text-ink-500">{lp.custom.length}</span>} />
          {custom.length ? (
            <div className="divide-y divide-white/[0.05]">
              {custom.map((i) => (
                <Row key={i.id} item={i} onDelete={() => confirm(`„${i.target}“ löschen?`) && removeCustom(lang, i.id)} />
              ))}
            </div>
          ) : (
            <button onClick={() => setOpen(true)} className="w-full px-4 py-6 text-center text-sm text-ink-400 hover:text-white">
              Noch keine eigenen Vokabeln. <span className="text-xp-soft">Jetzt hinzufügen →</span>
            </button>
          )}
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {course.lessons.map((l) => {
          const items = l.items.filter(match);
          const sentences = showSentences ? l.sentences.filter(match) : [];
          if (!items.length && !sentences.length) return null;
          return (
            <section key={l.id} className="card overflow-hidden">
              <SectionHeader icon={<span className="text-[15px]">{l.icon}</span>} title={l.title} right={<span className="font-mono text-[11px] text-ink-500">{l.items.length}</span>} />
              <div className="divide-y divide-white/[0.05]">
                {items.map((i) => <Row key={i.id} item={i} />)}
                {sentences.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 bg-white/[0.015] px-4 py-3">
                    <IconBook size={14} className="shrink-0 text-ink-500" />
                    <div className="min-w-0 flex-1">
                      <TargetText text={s.target} lang={lang} className="font-medium" />
                      <p className="text-sm text-ink-400">{s.de}</p>
                    </div>
                    <SpeakButtons text={s.target} lang={lang} size="sm" />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <AddWordSheet
        open={open}
        onClose={() => setOpen(false)}
        onSave={(item) => addCustom(lang, item)}
      />
    </div>
  );
}

function AddWordSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (i: { target: string; de: string; note?: string }) => void }) {
  const { lang, markDue, pushToast } = useStore();
  const [target, setTarget] = useState('');
  const [de, setDe] = useState('');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(0);
  const ref = useRef<HTMLInputElement>(null);

  const insert = (s: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? target.length;
    const end = el?.selectionEnd ?? target.length;
    setTarget(target.slice(0, start) + s + target.slice(end));
    requestAnimationFrame(() => el?.setSelectionRange(start + s.length, start + s.length));
  };

  const dup = findCourseMatch(lang, target);

  const reviewInstead = () => {
    if (!dup) return;
    markDue(lang, dup.item.id);
    pushToast({ title: 'Zur Wiederholung vorgemerkt', desc: `„${dup.item.target}“ ist jetzt im Smart Review fällig`, icon: '↻', tone: 'info' });
    setTarget('');
    setDe('');
    setNote('');
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target.trim() || !de.trim()) return;
    onSave({ target: target.trim(), de: de.trim(), note: note.trim() || undefined });
    setTarget('');
    setDe('');
    setNote('');
    setSaved((n) => n + 1);
    ref.current?.focus();
  };

  return (
    <Sheet open={open} onClose={() => { setSaved(0); onClose(); }} title={`Eigene Vokabel · ${COURSES[lang].name}`}>
      <form onSubmit={save} className="space-y-3">
        <label className="block">
          <span className="label mb-1.5 block">{COURSES[lang].name}</span>
          <input ref={ref} className="input" lang={lang} autoCapitalize="off" autoCorrect="off" spellCheck={false} value={target} onChange={(e) => setTarget(e.target.value)} placeholder={lang === 'es' ? 'z. B. la mariposa' : 'z. B. бабочка'} />
        </label>
        {lang === 'ru' && target && <p className="font-mono text-xs text-steel">Lautschrift: {translitRu(target)}</p>}
        <SpecialKeys lang={lang} onInsert={insert} onBackspace={() => setTarget((t) => t.slice(0, -1))} />
        {dup && (
          <div className="animate-rise rounded-2xl border border-xp/30 bg-xp/[0.07] p-3.5">
            <p className="text-sm font-semibold">Gibt es schon in der Lektion „{dup.lesson.title}“</p>
            <p className="mt-0.5 text-sm text-ink-300">
              {dup.item.target} = {dup.item.de}
            </p>
            <p className="mt-1 text-xs text-ink-400">Statt einer doppelten Karte kannst du das vorhandene Wort sofort zur Wiederholung vormerken. Dein Lernstand bleibt dann an einer Stelle.</p>
            <button type="button" className="btn-xp mt-3 w-full !py-2.5" onClick={reviewInstead}>
              Zur Wiederholung vormerken
            </button>
          </div>
        )}
        <label className="block">
          <span className="label mb-1.5 block">Deutsch</span>
          <input className="input" value={de} onChange={(e) => setDe(e.target.value)} placeholder="z. B. der Schmetterling" />
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Notiz (optional)</span>
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Kontext, Merkhilfe …" />
        </label>
        <button className={dup ? 'btn-ghost w-full' : 'btn-xp w-full'} disabled={!target.trim() || !de.trim()}>
          <IconPlus size={18} /> {dup ? 'Trotzdem als eigenes Wort hinzufügen' : 'Hinzufügen'}
        </button>
        {saved > 0 && <p className="text-center text-sm text-go">✓ {saved} gespeichert. Erscheint in Review & „Meine Wörter“.</p>}
      </form>
    </Sheet>
  );
}
