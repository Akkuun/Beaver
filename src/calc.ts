import type { Dict } from './i18n.ts';

// Tous les montants sont en centimes entiers.
export type Split = 'prorata' | 'half' | (string & {}); // sinon : uid de la personne concernée
export type Category = 'courses' | 'maison' | 'loisirs';
export type Part = { month: string; amount: number };
export type Fixed = { id: string; label: string; icon: string; amount: number; paidBy: string; split: Split };
export type Month = { salaries: Record<string, number>; fixed: Fixed[]; settledAt?: number | null; copiedFrom?: string }; // copiedFrom : affichage seulement, mois pas encore enregistré
export type Expense = {
  id: string; label: string; source: string; icon: string; amount: number; category: Category;
  paidBy: string; split: Split; date: string;
  month: string | null; // null : à régler plus tard, sans date
  mine?: boolean; // affichage seulement : rangée dans l'espace privé
  pending?: boolean; // affichage seulement : pas encore envoyée dans le cloud
  plan: Part[] | null; // remboursement en plusieurs fois, somme = part due
};
/** Dépense perso : payée par une personne, pour elle seule. Privée, et sans effet sur le virement. */
export const isOwn = (e: Pick<Expense, 'paidBy' | 'split' | 'plan'>) => !e.plan && e.split === e.paidBy;
export const GROUPS = ['fixed', 'shared', 'leisure', 'plan'] as const;
/** Une dépense du calcul : `amount` est la part due par `from`, `total` le prix payé. */
export type Line = { group: (typeof GROUPS)[number]; label: string; icon: string; total: number; amount: number; from: string };

/** Une dépense qui revient : tout sauf la date. `amount` n'est rempli que si les deux dernières étaient au même prix. */
export type Habit = Pick<Expense, 'label' | 'source' | 'icon' | 'category' | 'split'> & { amount: number | null };
/** Les dépenses que `uid` note le plus souvent, parmi ses 60 dernières. */
export function habits(expenses: Expense[], uid: string, max = 4): Habit[] {
  const seen = new Map<string, Expense[]>();
  for (const e of expenses.filter(x => x.paidBy === uid && !x.plan).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60)) {
    const key = JSON.stringify([e.label.trim().toLowerCase(), e.source, e.split]);
    seen.set(key, [...(seen.get(key) ?? []), e]);
  }
  return [...seen.values()].filter(l => l.length > 1).sort((a, b) => b.length - a.length).slice(0, max)
    .map(([e, before]) => ({ label: e.label, source: e.source, icon: e.icon, category: e.category, split: e.split, amount: e.amount === before.amount ? e.amount : null }));
}

export const nextMonth = (m: string, by = 1) => {
  const [y, mo] = m.split('-').map(Number);
  const n = y * 12 + mo - 1 + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
};

/** Un mois jamais enregistré reprend les salaires et les charges fixes du dernier mois connu avant lui. */
export function monthData(months: Record<string, Month>, month: string): Month | undefined {
  if (months[month]) return months[month];
  const prev = Object.keys(months).filter(m => m < month).sort().at(-1);
  return prev ? { salaries: months[prev].salaries, fixed: months[prev].fixed, copiedFrom: prev } : undefined;
}

/** Part du salaire de `uid` dans le total. 50/50 si aucun salaire n'est connu. */
export const ratio = (m: Month | undefined, uid: string, other: string) => {
  const a = m?.salaries[uid] ?? 0;
  const t = a + (m?.salaries[other] ?? 0);
  return t > 0 ? a / t : 0.5;
};

/** Ce que l'autre doit à celui qui a payé. Le payeur garde l'éventuel centime d'arrondi. */
export const debtOf = (e: { amount: number; paidBy: string; split: Split }, other: string, m?: Month) => {
  if (e.split === 'half') return Math.floor(e.amount / 2);
  if (e.split === 'prorata') return Math.round(e.amount * ratio(m, other, e.paidBy));
  return e.split === other ? e.amount : 0;
};

export type Summary = {
  lines: Line[]; from: string; to: string; transfer: number;
  cost: Record<string, { common: number; leisure: number; plan: number; own: number }>;
  fixedTotal: number;
};

export function summarize(month: string, m: Month | undefined, expenses: Expense[], a: string, b: string): Summary {
  const cost: Summary['cost'] = { [a]: { common: 0, leisure: 0, plan: 0, own: 0 }, [b]: { common: 0, leisure: 0, plan: 0, own: 0 } };
  const lines: Line[] = [];
  const owe = (group: Line['group'], x: { label: string; icon: string; amount: number }, from: string, amount: number, label = x.label) => {
    if (amount) lines.push({ group, label, icon: x.icon, total: x.amount, amount, from });
  };
  const other = (u: string) => (u === a ? b : a);

  for (const f of m?.fixed ?? []) {
    const o = other(f.paidBy), d = debtOf(f, o, m);
    cost[o].common += d; cost[f.paidBy].common += f.amount - d;
    owe('fixed', f, o, d);
  }
  for (const e of expenses) {
    const o = other(e.paidBy);
    if (e.plan) {
      const due = e.plan.reduce((s, p) => s + p.amount, 0);
      if (e.month === month) cost[e.paidBy][e.category === 'loisirs' ? 'leisure' : 'common'] += e.amount - due;
      const i = e.plan.findIndex(p => p.month === month);
      if (i >= 0) {
        cost[o].plan += e.plan[i].amount;
        owe('plan', e, o, e.plan[i].amount, `${e.label}, ${i + 1}/${e.plan.length}`);
      }
    } else if (e.month === month && isOwn(e)) cost[e.paidBy].own += e.amount;
    else if (e.month === month) {
      const d = debtOf(e, o, m), k = e.category === 'loisirs' ? 'leisure' : 'common';
      cost[o][k] += d; cost[e.paidBy][k] += e.amount - d;
      owe(e.category === 'loisirs' ? 'leisure' : 'shared', e, o, d);
    }
  }
  const net = lines.reduce((s, l) => s + (l.from === a ? l.amount : -l.amount), 0);
  return {
    lines, from: net >= 0 ? a : b, to: net >= 0 ? b : a, transfer: Math.abs(net), cost,
    fixedTotal: (m?.fixed ?? []).reduce((s, f) => s + f.amount, 0),
  };
}

/** Découpe `due` selon des pourcentages. La dernière part absorbe l'arrondi. */
export function makePlan(due: number, percents: number[], start: string): Part[] {
  if (!percents.length || percents.some(p => !(p > 0)) || percents.reduce((s, p) => s + p, 0) !== 100)
    throw new Error('bad-percents');
  let left = due;
  return percents.map((p, i) => {
    const amount = i === percents.length - 1 ? left : Math.round((due * p) / 100);
    left -= amount;
    return { month: nextMonth(start, i), amount };
  });
}

/** Regroupe sur `month` tout ce qui n'a pas encore été viré. */
export function settleNow(plan: Part[], month: string, settled: (m: string) => boolean): Part[] {
  const done = plan.filter(p => settled(p.month));
  const rest = plan.filter(p => !settled(p.month)).reduce((s, p) => s + p.amount, 0);
  return rest ? [...done.filter(p => p.month !== month), { month, amount: rest }].sort((x, y) => x.month.localeCompare(y.month)) : done;
}

/** Repart de ce qui reste dû, en gardant les parts déjà virées. */
export function replan(plan: Part[], percents: number[], start: string, settled: (m: string) => boolean): Part[] {
  const done = plan.filter(p => settled(p.month));
  const rest = plan.filter(p => !settled(p.month)).reduce((s, p) => s + p.amount, 0);
  return [...done, ...makePlan(rest, percents, start)];
}

export function parseAmount(s: string): number | null {
  let t = s.replace(/[\s\u00a0\u202f€]/g, '');
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(t)) t = t.replace(/,/g, ''); // 1,412.50 à l'anglaise
  t = t.replace(',', '.');
  return /^\d{1,7}(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : null;
}
export const monthOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const dayOf = (d: Date) => `${monthOf(d)}-${String(d.getDate()).padStart(2, '0')}`;

const ADD = 'beaver://add';
/** Reconnaît une dépense habituelle d'une ouverture à l'autre. */
export const habitKey = (h: Pick<Habit, 'label' | 'source' | 'split'>) => JSON.stringify([h.label.trim().toLowerCase(), h.source, h.split]);
export const addLink = (h: Habit) => `${ADD}?usual=${encodeURIComponent(habitKey(h))}`;
/** Lit un lien d'ajout. `null` : ce n'en est pas un. `usual` : la dépense habituelle à reprendre. */
export function readLink(url?: string | null): { usual?: string } | null {
  if (url === ADD) return {};
  if (!url?.startsWith(`${ADD}?usual=`)) return null;
  try { return { usual: decodeURIComponent(url.slice(ADD.length + 7)) }; } catch { return {}; }
}
/** Un paysage du widget. `ink` : le texte sur le ciel. `on` : le signe plus sur un bouton de cette couleur. */
export type WidgetLook = { night: boolean; sky: string; far: string; water: string; line: string; ink: string; on: string; deep: string };
type WidgetInput = { months: Record<string, Month>; expenses: Expense[]; uid: string; other: string; name: (u: string) => string; now: Date; amounts: boolean; mode: 'auto' | 'light' | 'dark'; light: WidgetLook; dark: WidgetLook };
/** Tout ce que le widget Android affiche, déjà traduit et mis en forme (plugins/quick-add.js le dessine). Comme dans l'app, la nuit tombe sur un mois réglé. */
export function widgetData(L: Dict, { months, expenses, uid, other, name, now, amounts, mode, light, dark }: WidgetInput) {
  const month = monthOf(now), s = summarize(month, monthData(months, month), expenses, uid, other), settled = amounts && !!months[month]?.settledAt;
  const shared = expenses.filter(e => !isOwn(e)), spent = s.fixedTotal + shared.filter(e => e.month === month).reduce((n, e) => n + e.amount, 0), day = L.date(dayOf(now)); // perso : privées, donc jamais sur l'écran d'accueil
  return {
    month: L.month(month), place: now.getMonth() + 1,
    who: !amounts || !s.transfer ? '' : settled ? L.doneShort : L.owes(name(s.from), name(s.to)),
    title: !amounts ? L.widgetHidden : settled || !s.transfer ? L.even : L.euro(s.transfer),
    note: amounts ? L.widgetNote(L.euro(spent), day) : L.widgetUpdated(day),
    add: L.expense, mode, light: settled ? dark : light, dark,
    usual: habits(shared, uid, 3).map(h => ({ label: h.label, hint: L.widgetAdd(h.label), link: addLink(h) })),
  };
}
