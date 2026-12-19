import { useEffect, useMemo, useState } from 'react';
import { NavCtx, type Nav, type Overlay, type Tab } from './nav';
import { useStore } from './state/store';
import { LangSwitch, Toasts } from './components/ui';
import { RoadmapChip } from './components/Roadmap';
import { IconBook, IconCards, IconFlame, IconPath, IconSun, IconUser } from './components/Icons';
import { currentStreak, QUOTES } from './lib/gamification';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { Review } from './screens/Review';
import { Words } from './screens/Words';
import { Profile } from './screens/Profile';
import { LessonSession } from './screens/LessonSession';
import { Flashcards } from './screens/Flashcards';
import { CyrillicTrainer } from './screens/CyrillicTrainer';
import { sfx } from './lib/sound';

const TABS: { id: Tab; label: string; icon: (p: { size?: number }) => React.ReactNode }[] = [
  { id: 'home', label: 'Heute', icon: IconSun },
  { id: 'learn', label: 'Lernen', icon: IconPath },
  { id: 'review', label: 'Review', icon: IconCards },
  { id: 'words', label: 'Wörter', icon: IconBook },
  { id: 'profile', label: 'Profil', icon: IconUser },
];

export default function App() {
  const { state } = useStore();
  const [tab, setTabState] = useState<Tab>('home');
  const [overlay, setOverlay] = useState<Overlay | null>(null);

  const nav = useMemo<Nav>(
    () => ({
      tab,
      setTab: (t) => {
        setTabState(t);
        window.scrollTo({ top: 0 });
      },
      open: (o) => setOverlay(o),
      close: () => setOverlay(null),
    }),
    [tab],
  );

  // Hintergrund-Scroll sperren, solange eine Übung offen ist
  useEffect(() => {
    document.body.style.overflow = overlay ? 'hidden' : '';
  }, [overlay]);

  const streak = currentStreak(state);
  const quote = QUOTES[new Date().getDate() % QUOTES.length];

  return (
    <NavCtx.Provider value={nav}>
      <div className="pl-safe pr-safe min-h-full bg-black lg:flex">
        {/* Sidebar (iPad quer / Mac) */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/[0.06] px-5 pb-6 pt-8 lg:flex">
          <div className="mb-8">
            <div className="text-[30px] font-extrabold leading-[0.95] tracking-tight">
              PLAN.<br />ÜBEN.<br /><span className="text-steel">SPRECHEN.</span>
            </div>
            <p className="label mt-3 leading-relaxed">Kontrolliere deinen Tag.<br />Meistere deine Sprache.</p>
          </div>
          <div className="mb-3"><LangSwitch /></div>
          <div className="mb-6"><RoadmapChip withLabel /></div>
          <nav className="flex flex-col gap-1">
            {TABS.map(({ id, label, icon: I }) => (
              <button
                key={id}
                onClick={() => { sfx.tap(); nav.setTab(id); }}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left font-mono text-[12px] uppercase tracking-[0.18em] transition ${
                  tab === id ? 'bg-white/[0.08] text-white' : 'text-ink-400 hover:bg-white/[0.04] hover:text-ink-100'
                }`}
              >
                <I size={18} /> {label}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-card border border-white/[0.06] p-4">
            <span className="font-serif text-2xl leading-none text-ink-500">“</span>
            <p className="font-mono text-[11px] leading-relaxed tracking-[0.18em] text-ink-200">{quote[0]}<br />{quote[1]}</p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Mobiler Header */}
          <header className="pt-safe sticky top-0 z-30 border-b border-white/[0.05] bg-black/80 backdrop-blur-xl lg:hidden">
            <div className="mx-auto flex max-w-xl items-center justify-between px-4 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-[19px] font-extrabold tracking-tight">LINGO</span>
                <RoadmapChip />
              </div>
              <div className="flex items-center gap-2">
                <span className={`chip !px-2 ${streak > 0 ? '!border-xp/30 !text-xp-soft' : ''}`} aria-label={`${streak} Tage Streak`}>
                  <IconFlame size={14} /> {streak}
                </span>
                <LangSwitch compact />
              </div>
            </div>
          </header>

          <main key={state.activeLang + tab} className="mx-auto max-w-xl animate-rise px-4 pb-32 pt-4 lg:max-w-5xl lg:px-8 lg:pb-12 lg:pt-8">
            {tab === 'home' && <Home />}
            {tab === 'learn' && <Learn />}
            {tab === 'review' && <Review />}
            {tab === 'words' && <Words />}
            {tab === 'profile' && <Profile />}

            <footer className="mt-10 flex flex-wrap justify-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-[0.3em] text-ink-500">
              <span>Fokus</span><span>&gt;</span><span>Disziplin</span><span>&gt;</span><span>Konstanz</span><span>&gt;</span><span className="text-steel">Fluency</span>
            </footer>
          </main>

          {/* Bottom-Navigation (iPhone / iPad hoch) */}
          <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.06] bg-black/85 backdrop-blur-xl lg:hidden">
            <div className="mx-auto flex max-w-xl justify-around px-2 pt-2">
              {TABS.map(({ id, label, icon: I }) => (
                <button
                  key={id}
                  onClick={() => { sfx.tap(); nav.setTab(id); }}
                  className={`flex w-16 flex-col items-center gap-1 py-1 transition ${tab === id ? 'text-white' : 'text-ink-500'}`}
                  aria-current={tab === id ? 'page' : undefined}
                >
                  <I size={22} />
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em]">{label}</span>
                  <span className={`h-[3px] w-5 rounded-full transition ${tab === id ? 'bg-xp' : 'bg-transparent'}`} />
                </button>
              ))}
            </div>
          </nav>
        </div>
      </div>

      {overlay?.kind === 'lesson' && <LessonSession key={`l-${overlay.lessonId}`} lessonId={overlay.lessonId} />}
      {overlay?.kind === 'mixed' && <LessonSession key="mixed" mixed={{ itemIds: overlay.itemIds, title: overlay.title }} />}
      {overlay?.kind === 'flashcards' && <Flashcards itemIds={overlay.itemIds} title={overlay.title} reverse={overlay.reverse} />}
      {overlay?.kind === 'cyrillic' && <CyrillicTrainer />}
      <Toasts />
    </NavCtx.Provider>
  );
}
