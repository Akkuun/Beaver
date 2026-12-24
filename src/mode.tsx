import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

// Clair, sombre, ou comme le téléphone. Propre à l'appareil, comme la langue.
export type Mode = 'auto' | 'light' | 'dark';
const KEY = 'mode', Ctx = createContext<{ mode: Mode; setMode: (m: Mode) => void }>({ mode: 'auto', setMode: () => {} });
export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, set] = useState<Mode>('auto'), [ready, setReady] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then(v => { if (v === 'light' || v === 'dark') set(v); }).catch(() => {}).finally(() => setReady(true)); }, []);
  const setMode = (m: Mode) => { set(m); AsyncStorage.setItem(KEY, m).catch(() => {}); };
  return <Ctx.Provider value={{ mode, setMode }}>{ready ? children : null}</Ctx.Provider>;
}
export const useMode = () => useContext(Ctx);
export function useDark() { const { mode } = useMode(), phone = useColorScheme(); return mode === 'auto' ? phone === 'dark' : mode === 'dark'; }
