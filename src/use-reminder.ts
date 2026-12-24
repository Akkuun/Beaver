import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import type { Month } from './calc';
import { useL } from './lang';
import { allowed, schedule } from './notify';
import { reminders } from './reminders';

const KEY = 'reminder';
/** Rappels de fin de mois : actifs par défaut, coupés d'un geste dans le compte. Le réglage reste sur l'appareil. */
export function useReminder(months: Record<string, Month>) {
  const L = useL(), [on, setOn] = useState<boolean>(), [blocked, setBlocked] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then(v => setOn(v !== 'off')).catch(() => setOn(true)); }, []);
  useEffect(() => {
    if (on === undefined) return;
    let live = true;
    (async () => {
      const ok = on && (await allowed(L.reminder, true));
      if (!live) return;
      setBlocked(on && !ok);
      await schedule(L.reminder, ok ? reminders(months, new Date()).map(r => ({ at: r.at, title: r.kind === 'end' ? L.remindEnd(L.month(r.month)) : L.remindLate(L.month(r.month)), body: r.kind === 'end' ? L.remindEndText : L.remindLateText })) : []);
    })().catch(() => {}); // un rappel manqué ne doit jamais gêner l'app
    return () => { live = false; };
  }, [on, months, L]);
  // Déconnexion : plus aucun rappel de ce couple sur cet appareil.
  useEffect(() => () => { schedule('', []).catch(() => {}); }, []);
  // Même objet tant que rien ne change : sinon toutes les pages se redessineraient.
  return useMemo(() => ({ on: on ?? true, blocked, set: (v: boolean) => { setOn(v); AsyncStorage.setItem(KEY, v ? 'on' : 'off').catch(() => {}); } }), [on, blocked]);
}
