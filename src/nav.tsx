import { createContext, useContext } from 'react';

export type Tab = 'home' | 'learn' | 'review' | 'words' | 'profile';

export type Overlay =
  | { kind: 'lesson'; lessonId: string }
  | { kind: 'mixed'; itemIds: string[]; title: string }
  | { kind: 'flashcards'; itemIds: string[]; title: string; reverse?: boolean }
  | { kind: 'cyrillic' };

export interface Nav {
  tab: Tab;
  setTab: (t: Tab) => void;
  open: (o: Overlay) => void;
  close: () => void;
}

export const NavCtx = createContext<Nav | null>(null);
export function useNav() {
  const n = useContext(NavCtx);
  if (!n) throw new Error('NavCtx fehlt');
  return n;
}
