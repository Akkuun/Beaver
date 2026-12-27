import { type Expense, type Month, monthData, nextMonth, summarize } from './calc.ts';
import { type Project, savedIn, savedTotal } from './lodge.ts';

export type Point = { month: string; kind: 'real' | 'guess'; salary: number; fixed: number; daily: number; plan: number; saved: number; rest: number };
/**
 * Ce qu'il restera à `uid` chaque mois. Les mois passés sont réels. Pour la suite : charges du dernier mois connu,
 * paiements déjà prévus, et moyenne des trois derniers mois passés pour le quotidien et l'épargne.
 */
export function forecast(o: { months: Record<string, Month>; expenses: Expense[]; uid: string; other: string; now: string; saved: (m: string) => number; back?: number; ahead?: number }): Point[] {
  const { months, expenses, uid, other, now, saved, back = 2, ahead = 6 } = o;
  const real = (month: string) => {
    const data = monthData(months, month), all = summarize(month, data, expenses, uid, other).cost[uid], fixed = summarize(month, data, [], uid, other).cost[uid].common;
    return { month, salary: data?.salaries[uid] ?? 0, fixed, daily: all.common - fixed + all.leisure + all.own, plan: all.plan, saved: saved(month) };
  };
  const known = [3, 2, 1].map(i => nextMonth(now, -i)).filter(m => months[m]).map(real), mean = (f: (p: (typeof known)[number]) => number) => (known.length ? Math.round(known.reduce((s, p) => s + f(p), 0) / known.length) : 0);
  const daily = mean(p => p.daily), put = mean(p => p.saved);
  return Array.from({ length: back + 1 + ahead }, (_, i) => nextMonth(now, i - back)).filter(m => m >= now || months[m]).map(month => {
    const p = real(month), guess = month >= now, q = guess ? { ...p, daily: Math.max(p.daily, daily), saved: p.saved || put } : p;
    return { ...q, kind: guess ? 'guess' : 'real', rest: q.salary - q.fixed - q.daily - q.plan - q.saved };
  });
}
/** Mois où l'objectif est atteint au rythme moyen des derniers versements, ou rien si on ne peut pas le dire. */
export function reachedIn(left: number, monthly: number[], now: string): string | undefined {
  const some = monthly.filter(x => x > 0), pace = some.length ? some.reduce((s, x) => s + x, 0) / monthly.length : 0;
  if (left <= 0 || pace <= 0) return undefined;
  const n = Math.ceil(left / pace);
  return n <= 120 ? nextMonth(now, n) : undefined;
}
/** Fin estimée d'un projet, au rythme des trois derniers mois : le mois, et dans combien de mois. */
export function projectEnd(p: Project, now: string): { month: string; wait: number } | undefined {
  const month = reachedIn(p.goal - savedTotal(p), [2, 1, 0].map(i => savedIn(p, nextMonth(now, -i))), now);
  if (!month) return undefined;
  const count = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7));
  return { month, wait: count(month) - count(now) };
}
