import { createContext, useContext } from 'react';
import type { Expense, Month } from './calc';
import type { Couple, Profile, Store } from './data';

export type PageRef = { k: 'form'; id?: string; own?: boolean; usual?: string } | { k: 'plan'; id: string } | { k: 'prepare' } | { k: 'account' } | { k: 'project'; id?: string } | { k: 'forecast' } | { k: 'lodge'; cat?: 'hut' | 'wear' | 'season' | 'face' } | { k: 'journal' } | { k: 'face' };
export type Ctx = Store & {
  uid: string; other: string; cid: string; profile: Profile; couple: Couple; email: string; hasPassword: boolean;
  name: (uid: string) => string; month: string; setMonth: (m: string) => void; data?: Month;
  settled: (m: string | null) => boolean; locked: (e: Expense) => boolean;
  reminder: { on: boolean; blocked: boolean; set: (on: boolean) => void };
  widget: { amounts: boolean; set: (on: boolean) => void };
  open: (p: PageRef) => void; close: () => void; wide: boolean; pending: number;
  run: (p: Promise<unknown>) => void; // écriture en arrière-plan : marche aussi hors ligne, signale les refus
};
export const AppContext = createContext<Ctx | null>(null);
/** Faux dans un onglet gardé en mémoire mais caché : rien n'y bouge. */
export const LiveContext = createContext(true);
export const useApp = () => useContext(AppContext)!;
