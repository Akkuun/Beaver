// Les points se déduisent de l'historique du couple : rien n'est stocké, donc rien ne peut être compté deux fois.
import { type Month, monthOf, nextMonth } from './calc.ts';

export type Project = { id: string; name: string; icon: string; goal: number; shared: boolean; saved: Record<string, Record<string, number>> };
export const ITEMS = [
  { id: 'flowers', icon: 'flower', price: 80 }, { id: 'lantern', icon: 'lamp', price: 120 }, { id: 'flag', icon: 'flag-variant', price: 150 }, { id: 'garland', icon: 'string-lights', price: 200 },
  { id: 'dock', icon: 'waves', price: 250 }, { id: 'chimney', icon: 'fireplace', price: 300 }, { id: 'boat', icon: 'sail-boat', price: 400 }, { id: 'telescope', icon: 'telescope', price: 600 },
] as const;
export type ItemId = (typeof ITEMS)[number]['id'];
/** Objet possédé : la clé existe. Sa valeur dit s'il est posé sur la hutte. */
export type Owned = Partial<Record<ItemId, boolean>>;
export const EARN = { settled: 100, onTime: 50, saving: 30, goal: 200 };
const STEPS = [1, 3, 6, 12]; // mois réglés pour passer au niveau suivant
const REAL_GOAL = 10000; // sous 100 €, atteindre l'objectif ne rapporte rien

export const savedIn = (p: Project, month: string, uid?: string) => Object.entries(p.saved ?? {}).reduce((s, [u, m]) => s + (!uid || u === uid ? m[month] ?? 0 : 0), 0);
export const savedTotal = (p: Project, uid?: string) => Object.entries(p.saved ?? {}).reduce((s, [u, m]) => s + (!uid || u === uid ? Object.values(m).reduce((x, y) => x + y, 0) : 0), 0);

export function lodge(months: Record<string, Month>, projects: Project[], owned: Owned, now: Date) {
  // Un mois à venir ne compte pas, même marqué comme viré.
  const settled = Object.entries(months).filter(([m, x]) => x.settledAt && m <= monthOf(now)).map(([m, x]) => {
    const [y, mo] = nextMonth(m).split('-').map(Number);
    return { month: m, onTime: x.settledAt! < new Date(y, mo - 1, 6).getTime() };
  });
  // Seuls les projets à deux comptent : ceux d'une seule personne restent privés.
  const shared = projects.filter(p => p.shared), saving = new Set(shared.flatMap(p => Object.values(p.saved ?? {}).flatMap(m => Object.keys(m).filter(k => m[k] > 0 && k <= monthOf(now))))).size;
  const goals = shared.filter(p => p.goal >= REAL_GOAL && savedTotal(p) >= p.goal).length;
  const n = { settled: settled.length, onTime: settled.filter(s => s.onTime).length, saving, goal: goals };
  const earned = (Object.keys(EARN) as (keyof typeof EARN)[]).reduce((s, k) => s + EARN[k] * n[k], 0), spent = ITEMS.reduce((s, i) => s + (i.id in owned ? i.price : 0), 0);
  const level = STEPS.filter(x => settled.length >= x).length;
  return { n, earned, points: Math.max(0, earned - spent), level, toNext: level < STEPS.length ? STEPS[level] - settled.length : 0 };
}
