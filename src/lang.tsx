import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { type Lang, LANGS } from './i18n';

// La langue est propre à l'appareil : elle sert dès l'écran de connexion.
const KEY = 'lang';
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>('en'), [ready, setReady] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then(v => { if (v && v in LANGS) set(v as Lang); }).catch(() => {}).finally(() => setReady(true)); }, []);
  const setLang = (l: Lang) => { set(l); AsyncStorage.setItem(KEY, l).catch(() => {}); };
  return <Ctx.Provider value={{ lang, setLang }}>{ready ? children : null}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
export const useL = () => LANGS[useLang().lang];
