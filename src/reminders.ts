import { type Month, monthData, monthOf, nextMonth } from './calc.ts';

export type Reminder = { month: string; kind: 'end' | 'late'; at: Date };
/** Deux rappels par mois à régler : le dernier jour du mois, puis le 4 du suivant. Trois mois d'avance, pour que ça marche sans rouvrir l'app. */
export function reminders(months: Record<string, Month>, now: Date): Reminder[] {
  return [-1, 0, 1, 2].map(i => nextMonth(monthOf(now), i)).filter(m => monthData(months, m) && !months[m]?.settledAt).flatMap((month): Reminder[] => {
    const [y, m] = month.split('-').map(Number);
    return [{ month, kind: 'end', at: new Date(y, m, 0, 19) }, { month, kind: 'late', at: new Date(y, m, 4, 19) }];
  }).filter(r => r.at > now);
}
