// Les points se déduisent de l'historique du couple : rien n'est stocké, donc rien ne peut être compté deux fois.
import { type Month, monthOf, nextMonth } from './calc.ts';

export type Project = { id: string; name: string; icon: string; goal: number; shared: boolean; saved: Record<string, Record<string, number>> };
/** `hut` : sur la hutte. `wear` : porté par le castor. `face` : animal de profil. `season` : sur la hutte, seulement pendant ses mois. */
type Kind = 'hut' | 'wear' | 'face' | 'season';
type Item = { id: string; kind: Kind; icon: string; price: number; months?: readonly number[] };
export const ITEMS = [
  { id: 'flowers', kind: 'hut', icon: 'flower', price: 80 }, { id: 'lantern', kind: 'hut', icon: 'lamp', price: 120 }, { id: 'flag', kind: 'hut', icon: 'flag-variant', price: 150 }, { id: 'garland', kind: 'hut', icon: 'string-lights', price: 200 },
  { id: 'dock', kind: 'hut', icon: 'waves', price: 250 }, { id: 'chimney', kind: 'hut', icon: 'fireplace', price: 300 }, { id: 'boat', kind: 'hut', icon: 'sail-boat', price: 400 }, { id: 'telescope', kind: 'hut', icon: 'telescope', price: 600 },
  { id: 'scarf', kind: 'wear', icon: 'snowflake', price: 60 }, { id: 'beanie', kind: 'wear', icon: 'hat-fedora', price: 90 }, { id: 'glasses', kind: 'wear', icon: 'sunglasses', price: 110 }, { id: 'buoy', kind: 'wear', icon: 'lifebuoy', price: 140 },
  { id: 'owl', kind: 'face', icon: 'owl', price: 150 }, { id: 'deer', kind: 'face', icon: 'pine-tree', price: 200 },
  { id: 'eggs', kind: 'season', icon: 'egg-easter', price: 100, months: [3, 4] }, { id: 'parasol', kind: 'season', icon: 'umbrella-beach', price: 120, months: [7, 8] }, { id: 'pumpkin', kind: 'season', icon: 'halloween', price: 100, months: [10] }, { id: 'wreath', kind: 'season', icon: 'pine-tree', price: 120, months: [12] },
] as const satisfies readonly Item[];
export type ItemId = (typeof ITEMS)[number]['id'] | 'statue'; // la statue ne s'achète pas : c'est la récompense du carnet complet
export const monthsOf = (i: Item) => i.months;
/** Prix de chaque taille de hutte. La première est offerte, les suivantes s'achètent dans l'ordre. */
export const SIZES = [0, 600, 1400, 2800];
export const FREE_FACES = ['beaver', 'otter', 'fox', 'hedgehog', 'duck', 'frog'] as const;
export type Animal = (typeof FREE_FACES)[number] | 'owl' | 'deer';
export type Face = { animal: Animal; color: string };
/** Objet possédé : la clé existe, et sa valeur dit s'il est affiché. `level` : la taille de la hutte, de 1 à 4. `faces` : l'icône de chacun. */
export type Owned = Partial<Record<ItemId, boolean>> & { level?: number; faces?: Record<string, Face> };
export const EARN = { settled: 100, onTime: 50, saving: 30, step: 40, goal: 200 };
/** Bonus du n-ième mois de suite réglé à temps : 20, 40... jusqu'à 100. */
export const streakBonus = (n: number) => (n < 2 ? 0 : Math.min(100, 20 * (n - 1)));
export const STEPS = [0.25, 0.5, 0.75];
export const REAL_GOAL = 10000; // sous 100 €, un projet ne rapporte rien

export const savedIn = (p: Project, month: string, uid?: string) => Object.entries(p.saved ?? {}).reduce((s, [u, m]) => s + (!uid || u === uid ? m[month] ?? 0 : 0), 0);
export const savedTotal = (p: Project, uid?: string) => Object.entries(p.saved ?? {}).reduce((s, [u, m]) => s + (!uid || u === uid ? Object.values(m).reduce((x, y) => x + y, 0) : 0), 0);

/** Part de l'objectif atteinte, de 0 à 100, arrondie vers le bas : 100 veut dire atteint. */
export const reachedPart = (p: Project) => (p.goal > 0 ? Math.max(0, Math.min(100, Math.floor((savedTotal(p) / p.goal) * 100))) : 0);
/** Les projets à deux posés sur la rive, un par horizon : ceux en cours d'abord. */
export const onBank = (projects: Project[], max = 3) => projects.filter(p => p.shared && p.goal > 0).sort((a, b) => Number(reachedPart(a) === 100) - Number(reachedPart(b) === 100)).slice(0, max);

export function lodge(months: Record<string, Month>, projects: Project[], owned: Owned, now: Date) {
  const current = monthOf(now);
  // Un mois à venir ne compte pas, même marqué comme viré.
  const settled = Object.entries(months).filter(([m, x]) => x.settledAt && m <= current).sort(([a], [b]) => a.localeCompare(b)).map(([m, x]) => {
    const [y, mo] = nextMonth(m).split('-').map(Number);
    return { month: m, onTime: x.settledAt! < new Date(y, mo - 1, 6).getTime() };
  });
  let run = 0, last = '', bonus = 0;
  for (const s of settled) {
    run = !s.onTime ? 0 : last && nextMonth(last) === s.month ? run + 1 : 1;
    last = s.onTime ? s.month : ''; bonus += streakBonus(run);
  }
  // La série tient tant que le dernier mois à régler est encore dans les temps.
  const alive = last === current || last === nextMonth(current, -1) || (last === nextMonth(current, -2) && now.getDate() <= 5), streak = alive ? run : 0;
  const stamps: Record<number, string[]> = {};
  for (const s of settled) (stamps[Number(s.month.slice(5, 7))] ??= []).push(s.month);
  // Seuls les projets à deux comptent : ceux d'une seule personne restent privés.
  const shared = projects.filter(p => p.shared), real = shared.filter(p => p.goal >= REAL_GOAL), saving = new Set(shared.flatMap(p => Object.values(p.saved ?? {}).flatMap(m => Object.keys(m).filter(k => m[k] > 0 && k <= current)))).size;
  const n = { settled: settled.length, onTime: settled.filter(s => s.onTime).length, saving, step: real.reduce((s, p) => s + STEPS.filter(x => savedTotal(p) >= p.goal * x).length, 0), goal: real.filter(p => savedTotal(p) >= p.goal).length };
  const earned = (Object.keys(EARN) as (keyof typeof EARN)[]).reduce((s, k) => s + EARN[k] * n[k], bonus);
  const level = Math.min(SIZES.length, Math.max(1, owned.level ?? 1)), spent = ITEMS.reduce((s, i) => s + (i.id in owned ? i.price : 0), SIZES.slice(0, level).reduce((s, p) => s + p, 0));
  return { n, earned, points: Math.max(0, earned - spent), level, streak, bonus, stamps, full: Object.keys(stamps).length === 12 };
}
