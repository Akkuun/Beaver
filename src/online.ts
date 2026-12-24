// Navigateur (démo). Sur Android : online.native.ts.
import { useSyncExternalStore } from 'react';

const subscribe = (f: () => void) => {
  window.addEventListener('online', f); window.addEventListener('offline', f);
  return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); };
};
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine);
