import { createContext, useContext, useMemo, useRef, useSyncExternalStore } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { LiveContext } from './app-context';

/** Dit aux animations du paysage de s'arrêter pendant qu'on fait défiler la page, sans redessiner la page elle-même. */
type Hold = { on: () => boolean; set: (v: boolean) => void; listen: (f: () => void) => () => void };
const make = (): Hold => { let on = false; const all = new Set<() => void>(); return { on: () => on, set: v => { if (v !== on) { on = v; all.forEach(f => f()); } }, listen: f => { all.add(f); return () => { all.delete(f); }; } }; };
export const HoldContext = createContext<Hold>(make());
/** Vrai quand les boucles peuvent tourner : onglet visible, et page immobile. */
export function useMoving() {
  const hold = useContext(HoldContext);
  return useContext(LiveContext) && !useSyncExternalStore(hold.listen, hold.on, hold.on);
}
type Scroll = NativeSyntheticEvent<NativeScrollEvent>;
/** Pour une page dont le paysage occupe les `top` premiers pixels : pause pendant le défilement, et tant que le paysage est hors de vue. */
export function useHold(top: number, also?: (on: boolean) => void) {
  const hold = useMemo(make, []), timer = useRef<ReturnType<typeof setTimeout>>(undefined), then = useRef(also); then.current = also;
  return useMemo(() => {
    const set = (v: boolean) => { clearTimeout(timer.current); hold.set(v); then.current?.(v); };
    const rest = (e: Scroll) => { const away = e.nativeEvent.contentOffset.y >= top; clearTimeout(timer.current); timer.current = setTimeout(() => set(away), 120); }; // le temps de savoir si la page glisse encore
    return { hold, scroll: { onScrollBeginDrag: () => set(true), onScrollEndDrag: rest, onMomentumScrollBegin: () => set(true), onMomentumScrollEnd: rest } };
  }, [hold, top]);
}
