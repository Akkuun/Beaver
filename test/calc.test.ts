import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addLink, monthData, summarize, makePlan, settleNow, replan, parseAmount, nextMonth, debtOf, habitKey, habits, readLink, widgetData, type Expense, type Month, type WidgetLook } from '../src/calc.ts';
import { LANGS } from '../src/i18n.ts';
import { isNewer, readRelease } from '../src/version.ts';

const f = (id: string, amount: number) => ({ id, label: id, icon: 'home', amount, paidBy: 'L', split: 'prorata' });
const nov: Month = { salaries: { M: 200000, L: 300000 }, fixed: [f('loyer', 90000), f('edf', 7000), f('net', 3000)] };
const e = (o: Partial<Expense>): Expense => ({ id: 'x', label: 'X', source: '', icon: '', amount: 0, category: 'loisirs', paidBy: 'L', split: 'half', date: '2026-11-01', month: '2026-11', plan: null, ...o });

test('un mois complet, courses au prorata', () => {
  const s = summarize('2026-11', nov, [
    e({ amount: 50000, category: 'courses', split: 'prorata' }),
    e({ amount: 6000 }), e({ amount: 1500, split: 'M' }), e({ amount: 7500, paidBy: 'M', split: 'L' }),
  ], 'M', 'L');
  assert.deepEqual([s.from, s.transfer], ['M', 40000 + 20000 + 3000 + 1500 - 7500]);
});
test('courses à 50/50, fixes au prorata', () => {
  const s = summarize('2026-11', nov, [e({ amount: 50000, category: 'courses' })], 'M', 'L');
  assert.equal(s.transfer, 40000 + 25000);
});
test('les coûts des deux font le total dépensé', () => {
  const s = summarize('2026-11', nov, [e({ amount: 48901, category: 'courses' }), e({ amount: 6501, paidBy: 'M' })], 'M', 'L');
  const t = Object.values(s.cost).reduce((x, c) => x + c.common + c.leisure + c.plan, 0);
  assert.equal(t, 100000 + 48901 + 6501);
});
test('dépense perso : déduite du mois de la personne, jamais du virement', () => {
  const s = summarize('2026-11', nov, [e({ amount: 4500, paidBy: 'M', split: 'M' }), e({ amount: 1000, category: 'courses', split: 'L' })], 'M', 'L'), without = summarize('2026-11', nov, [], 'M', 'L');
  assert.deepEqual([s.transfer, s.lines.length], [without.transfer, without.lines.length]);
  assert.deepEqual(s.cost.M, { ...without.cost.M, own: 4500 }); assert.deepEqual(s.cost.L, { ...without.cost.L, own: 1000 });
  assert.equal(summarize('2026-11', nov, [e({ amount: 4500, paidBy: 'L', split: 'M' })], 'M', 'L').cost.M.own, 0); // avancée par l'autre : à rembourser
});
test('le sens du virement s’inverse', () => {
  const s = summarize('2026-11', undefined, [e({ amount: 1000, paidBy: 'M', split: 'L' })], 'M', 'L');
  assert.deepEqual([s.from, s.to, s.transfer], ['L', 'M', 1000]);
});
test('le calcul liste chaque dépense, et la somme des lignes fait le virement', () => {
  const s = summarize('2026-11', nov, [e({ label: 'Monoprix', icon: 'cart', amount: 8000, category: 'courses' }), e({ label: 'Concert', amount: 3000, paidBy: 'M', split: 'L' })], 'M', 'L');
  assert.deepEqual(s.lines.map(l => l.label), ['loyer', 'edf', 'net', 'Monoprix', 'Concert']);
  assert.deepEqual(s.lines[3], { group: 'shared', label: 'Monoprix', icon: 'cart', total: 8000, amount: 4000, from: 'M' });
  assert.equal(s.lines.reduce((t, l) => t + (l.from === s.from ? l.amount : -l.amount), 0), s.transfer);
});
test('un nouveau mois reprend les charges du dernier mois connu, sans son virement', () => {
  const months = { '2026-09': { salaries: { M: 1 }, fixed: [] }, '2026-11': { ...nov, settledAt: 5 } };
  assert.deepEqual(monthData(months, '2027-01'), { salaries: nov.salaries, fixed: nov.fixed, copiedFrom: '2026-11' });
  assert.equal(monthData(months, '2026-11'), months['2026-11']);
  assert.equal(monthData(months, '2026-10')!.copiedFrom, '2026-09');
  assert.equal(monthData(months, '2026-08'), undefined);
});
test('sans date : ne compte dans aucun mois', () => {
  assert.equal(summarize('2026-11', nov, [e({ amount: 5000, month: null })], 'M', 'L').transfer, summarize('2026-11', nov, [], 'M', 'L').transfer);
});
test('25/35/40 puis solde anticipé', () => {
  const p = makePlan(47000, [25, 35, 40], '2026-11');
  assert.deepEqual(p, [{ month: '2026-11', amount: 11750 }, { month: '2026-12', amount: 16450 }, { month: '2027-01', amount: 18800 }]);
  const done = (m: string) => m === '2026-11';
  assert.deepEqual(settleNow(p, '2026-12', done), [{ month: '2026-11', amount: 11750 }, { month: '2026-12', amount: 35250 }]);
  const r = replan(p, [50, 50], '2026-12', done);
  assert.deepEqual(r.map(x => x.amount), [11750, 17625, 17625]);
  const s = summarize('2026-12', undefined, [e({ amount: 47000, split: 'M', plan: p })], 'M', 'L');
  assert.equal(s.transfer, 16450); assert.equal(s.lines[0].label, 'X, 2/3');
});
test('arrondis : aucune part ne perd de centime', () => {
  for (const due of [1, 99, 10001, 33333]) assert.equal(makePlan(due, [33, 33, 34], '2026-01').reduce((s, p) => s + p.amount, 0), due);
  assert.throws(() => makePlan(100, [50, 40], '2026-01'));
  assert.equal(debtOf({ amount: 101, paidBy: 'L', split: 'half' }, 'M'), 50);
});
test('saisie et formats', () => {
  assert.equal(LANGS.fr.month('2026-12-24'), 'Décembre'); assert.equal(LANGS.en.month('2026-02', true), 'February 2026'); assert.equal(LANGS.fr.date('2026-12-04'), '4 décembre');
  assert.equal(parseAmount('1 412,50 €'), 141250); assert.equal(parseAmount('19.9'), 1990); assert.equal(parseAmount('12,345'), null); assert.equal(parseAmount(''), null);
  assert.equal(LANGS.fr.euro(141250), '1\u00a0412,50\u00a0€'); assert.equal(LANGS.en.euro(-141250), '−€1,412.50'); assert.equal(parseAmount('€1,412.50'), 141250); assert.equal(parseAmount('1,412'), null); assert.equal(nextMonth('2026-12'), '2027-01'); assert.equal(nextMonth('2026-01', -1), '2025-12');
});
test('les deux langues ont les mêmes clés, sans texte vide', () => {
  const keys = (o: object, p = ''): string[] => Object.entries(o).flatMap(([k, v]) => { assert.notEqual(v, '', p + k); return typeof v === 'object' ? keys(v, `${p}${k}.`) : [p + k]; }).sort();
  assert.deepEqual(keys(LANGS.fr), keys(LANGS.en));
});
test('une mise à jour n’est proposée que si la version est plus récente', () => {
  for (const [a, b] of [['1.0.1', '1.0.0'], ['1.10.0', '1.9.9'], ['2.0.0', '1.99.99']]) { assert.ok(isNewer(a, b)); assert.ok(!isNewer(b, a)); }
  assert.ok(!isNewer('1.0.0', '1.0.0'));
});
test('seul l’APK d’une version numérotée de ce dépôt est accepté', () => {
  const url = 'https://github.com/Akkuun/Beaver/releases/download/v1.2.0/beaver.apk', ok = { tag_name: 'v1.2.0', body: '### Added\n\n- One\n- Two\n', assets: [{ name: 'beaver.apk', browser_download_url: url }] };
  assert.deepEqual(readRelease(ok), { version: '1.2.0', url, notes: ['One', 'Two'] });
  assert.equal(readRelease({ ...ok, tag_name: 'latest-build' }), null);
  assert.equal(readRelease({ ...ok, assets: [{ name: 'beaver.apk', browser_download_url: 'https://example.com/beaver.apk' }] }), null);
  assert.equal(readRelease({ ...ok, assets: [] }), null); assert.equal(readRelease(null), null);
});

const shop = (o: Partial<Expense>) => e({ label: 'Courses', source: 'Monoprix', icon: 'cart', amount: 1000, category: 'courses', paidBy: 'M', date: '2026-12-01', month: '2026-12', ...o });
const look = (night: boolean): WidgetLook => ({ night, sky: '#1', far: '#2', water: '#3', line: '#4', ink: '#5', on: '#6', deep: '#7' });
const dec: Month = { salaries: { M: 200000, L: 300000 }, fixed: [f('loyer', 90000)], settledAt: null };
const seen = { months: { '2026-12': dec } as Record<string, Month>, expenses: [shop({}), shop({ date: '2026-12-08' })], uid: 'M', other: 'L', name: (u: string) => ({ M: 'Alex', L: 'Camille' })[u] ?? '?', now: new Date(2026, 11, 31), amounts: true, mode: 'auto' as const, light: look(false), dark: look(true) };
test('widget : le même virement que l’écran du mois', () => {
  const w = widgetData(LANGS.en, seen);
  // 40 % du loyer, moins la moitié des courses
  assert.deepEqual([w.month, w.place, w.who, w.title, w.light.night], ['December', 12, 'Alex owes Camille', '€350.00', false]);
  assert.equal(w.note, '€920.00 together · as of 31 December');
  const done = widgetData(LANGS.fr, { ...seen, months: { '2026-12': { ...dec, settledAt: 1 } } });
  assert.deepEqual([done.who, done.title, done.light.night], ['C’est viré', 'Vous êtes quittes', true]);
  const even = widgetData(LANGS.en, { ...seen, months: {}, expenses: [] });
  assert.deepEqual([even.who, even.title, even.usual], ['', 'You are even', []]);
});
test('widget : montants masqués, rien du solde ne sort de l’app', () => {
  const hidden = (settledAt: number | null) => widgetData(LANGS.en, { ...seen, amounts: false, months: { '2026-12': { ...dec, settledAt } } }), w = hidden(null);
  assert.deepEqual([w.who, w.title, w.note], ['', 'Amounts hidden', 'Updated 31 December']);
  assert.ok(!JSON.stringify(w).includes('€')); assert.deepEqual(hidden(1), w);
});
test('widget : les dépenses perso n’apparaissent jamais', () => {
  const own = shop({ label: 'Cadeau', split: 'M', amount: 7700 }), w = widgetData(LANGS.en, { ...seen, expenses: [...seen.expenses, own, own] });
  assert.deepEqual(w.usual.map(u => u.label), ['Courses']); assert.equal(w.note, widgetData(LANGS.en, seen).note);
});
test('lien du widget : retrouve la dépense habituelle', () => {
  const list = [shop({ label: 'Café & thé', source: 'L’épicerie' }), shop({ label: 'Café & thé', source: 'L’épicerie' })], [h] = habits(list, 'M');
  assert.deepEqual(readLink(addLink(h)), { usual: habitKey(h) });
  assert.deepEqual(readLink('beaver://add'), {}); assert.deepEqual(readLink('beaver://add?usual=%E0'), {});
  assert.equal(readLink('beaver://other'), null); assert.equal(readLink(null), null);
});
