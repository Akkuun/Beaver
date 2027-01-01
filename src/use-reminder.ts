import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { type Expense, type Month, monthOf, widgetData, type WidgetLook } from './calc';
import { useL } from './lang';
import { useMode } from './mode';
import { allowed, schedule } from './notify';
import { place } from './places';
import { reminders } from './reminders';
import { showWidget } from './share-file';
import { landOf, NIGHT, seasonOf } from './sky';
import { mix, paletteOf } from './theme';

const KEY = 'reminder', WIDGET = 'widget-amounts';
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

/** Le ciel et l'eau du widget : ceux de l'écran du mois, en plein jour ou de nuit. */
function widgetLook(palette: string | undefined, now: Date, night: boolean): WidgetLook {
  const { scene, deep } = paletteOf(palette);
  if (night) return { night, sky: NIGHT.sky, far: NIGHT.far, water: NIGHT.water, line: NIGHT.line, ink: '#ffffff', on: deep, deep };
  const land = landOf(scene, 'day', seasonOf(monthOf(now)), mix);
  return { night, sky: mix(scene.sky, place(now.getMonth() + 1, 'day').sky, 0.5), far: land.far, water: land.water, line: land.line, ink: deep, on: '#ffffff', deep };
}
type WidgetInput = { months: Record<string, Month>; expenses: Expense[]; uid: string; other: string; name: (u: string) => string; palette?: string };
/** Tient le widget à jour. Les montants s'affichent par défaut et se masquent dans le compte ; le réglage reste sur l'appareil. */
export function useWidget({ months, expenses, uid, other, name, palette }: WidgetInput) {
  const L = useL(), { mode } = useMode(), [amounts, setAmounts] = useState<boolean>(), me = name(uid), them = name(other);
  useEffect(() => { AsyncStorage.getItem(WIDGET).then(v => setAmounts(v !== 'off')).catch(() => setAmounts(false)); }, []); // réglage illisible : on ne montre rien
  useEffect(() => {
    if (amounts === undefined) return;
    let last = '';
    const push = () => {
      const now = new Date(), json = JSON.stringify(widgetData(L, { months, expenses, uid, other, name: u => (u === uid ? me : them), now, amounts, mode, light: widgetLook(palette, now, false), dark: widgetLook(palette, now, true) }));
      if (json !== last) { last = json; showWidget(json).catch(() => {}); } // un widget en retard ne doit jamais gêner l'app
    };
    push();
    const s = AppState.addEventListener('change', x => { if (x === 'active') push(); }); // l'app a pu rester ouverte jusqu'au mois suivant
    return () => s.remove();
  }, [amounts, months, expenses, uid, other, me, them, palette, mode, L]);
  return useMemo(() => ({ amounts: amounts ?? true, set: (v: boolean) => { setAmounts(v); AsyncStorage.setItem(WIDGET, v ? 'on' : 'off').catch(() => {}); } }), [amounts]);
}
