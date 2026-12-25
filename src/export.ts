import { debtOf, type Expense, type Fixed, isOwn, type Month, monthData, type Split, summarize } from './calc.ts';
import type { Dict } from './i18n.ts';
import type { Cell, Sheet } from './xlsx.ts';

/** Les comptes communs en deux feuilles : chaque dépense, puis chaque mois. L'épargne et les dépenses perso n'y figurent jamais. */
export function book(o: { months: Record<string, Month>; expenses: Expense[]; uid: string; other: string; name: (u: string) => string }, L: Dict): Sheet[] {
  const expenses = o.expenses.filter(e => !isOwn(e)); // perso : privées
  const { months, uid, name } = o, X = L.xls, rest = (u: string) => (u === uid ? o.other : uid), title = (m: string) => L.month(m, true);
  const how = (s: Split) => (s === 'half' ? '50/50' : s === 'prorata' ? L.prorata : name(s));
  const parts = (e: { amount: number; paidBy: string }, due: number): Cell[] => [uid, o.other].map(u => ({ eur: u === e.paidBy ? e.amount - due : due }));
  const saved = Object.keys(months).sort();
  const fixed = saved.flatMap(m => months[m].fixed.map((f: Fixed) => ({ at: `${m}-01`, row: [{ day: `${m}-01` }, title(m), f.label, '', L.filters.fixe, { eur: f.amount }, name(f.paidBy), how(f.split), ...parts(f, debtOf(f, rest(f.paidBy), months[m])), ''] as Cell[] })));
  const daily = expenses.map(e => {
    const due = e.plan ? e.plan.reduce((s, p) => s + p.amount, 0) : debtOf(e, rest(e.paidBy), monthData(months, e.month ?? e.date.slice(0, 7)));
    const plan = e.plan ? e.plan.map(p => `${title(p.month)} : ${L.euro(p.amount)}`).join(', ') : '';
    return { at: e.date, row: [{ day: e.date }, e.month ? title(e.month) : L.noDate, e.label, e.source, L.filters[e.category], { eur: e.amount }, name(e.paidBy), how(e.split), ...parts(e, due), plan] as Cell[] };
  });
  const all = [...new Set([...saved, ...expenses.flatMap(e => [e.month, ...(e.plan ?? []).map(p => p.month)])])].filter(m => m !== null).sort();
  const byMonth = all.map((m): Cell[] => {
    const data = monthData(months, m), s = summarize(m, data, expenses, uid, o.other), spent = s.fixedTotal + expenses.filter(e => e.month === m).reduce((x, e) => x + e.amount, 0);
    return [title(m), { eur: spent }, s.transfer ? name(s.from) : '', s.transfer ? name(s.to) : '', { eur: s.transfer }, months[m]?.settledAt ? X.yes : X.no];
  });
  return [
    { name: L.tabs[1], widths: [12, 17, 28, 18, 14, 13, 14, 14, 14, 14, 48], rows: [[X.date, X.month, L.name, L.source, L.category, X.amount, L.paidByField, L.whoFor, X.share(name(uid)), X.share(name(o.other)), L.instalments], ...[...fixed, ...daily].sort((a, b) => a.at.localeCompare(b.at)).map(x => x.row)] },
    { name: X.months, widths: [17, 16, 14, 14, 14, 10], rows: [[X.month, L.spentTogether, X.from, X.to, X.transfer, X.settled], ...byMonth] },
  ];
}
