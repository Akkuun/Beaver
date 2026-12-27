import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Expense, Month } from '../src/calc.ts';
import { forecast, projectEnd, reachedIn } from '../src/forecast.ts';
import { lodge, onBank, type Project, reachedPart, savedIn, savedTotal } from '../src/lodge.ts';
import { place } from '../src/places.ts';
import { reminders } from '../src/reminders.ts';
import { phaseOf, seasonOf, sunAt } from '../src/sky.ts';

const at = (s: string) => new Date(s).getTime(), now = new Date('2026-12-24T12:00');
const base: Month = { salaries: { a: 200000, b: 300000 }, fixed: [{ id: '1', label: 'Loyer', icon: 'home', amount: 100000, paidBy: 'b', split: 'prorata' }] };
const trip: Project = { id: 'p', name: 'Japon', icon: 'airplane', goal: 100000, shared: true, saved: { a: { '2026-11': 60000 }, b: { '2026-11': 40000 } } };

test('points : régler à temps rapporte plus, un mois futur ne rapporte rien', () => {
  const months = { '2026-10': { ...base, settledAt: at('2026-11-05T20:00') }, '2026-11': { ...base, settledAt: at('2026-12-20T10:00') }, '2027-03': { ...base, settledAt: at('2026-12-01T10:00') } };
  const l = lodge(months, [], {}, now);
  assert.deepEqual(l.n, { settled: 2, onTime: 1, saving: 0, step: 0, goal: 0 });
  assert.equal(l.earned, 250); assert.equal(l.level, 1);
  assert.equal(lodge(months, [], { flowers: false }, now).points, 170);
  const big = lodge(months, [trip], { level: 2 }, now);
  assert.deepEqual([big.level, big.earned, big.points], [2, 600, 0]);
  assert.equal(lodge({}, [], { level: 9 }, now).level, 4);
});
test('points : seuls les projets à deux comptent', () => {
  assert.equal(lodge({}, [trip], {}, now).earned, 350);
  assert.equal(lodge({}, [{ ...trip, shared: false }], {}, now).earned, 0);
  assert.equal(lodge({}, [{ ...trip, goal: 100 }], {}, now).earned, 30);
  assert.equal(savedTotal(trip), 100000); assert.equal(savedIn(trip, '2026-11', 'a'), 60000); assert.equal(savedIn(trip, '2026-12'), 0);
});
test('prévisions : charges reprises, quotidien moyen, paiements prévus', () => {
  const e = (x: Partial<Expense>): Expense => ({ id: 'x', label: 'X', source: '', icon: 'tag', amount: 0, category: 'courses', paidBy: 'b', split: 'half', date: '2026-11-02', month: '2026-11', plan: null, ...x });
  const p = forecast({ months: { '2026-10': base, '2026-11': base }, expenses: [e({ amount: 40000 }), e({ amount: 30000, split: 'a', plan: [{ month: '2027-01', amount: 30000 }] })], uid: 'a', other: 'b', now: '2026-12', saved: m => (m === '2026-11' ? 10000 : 0), ahead: 2 });
  assert.deepEqual(p.map(x => [x.month, x.kind]), [['2026-10', 'real'], ['2026-11', 'real'], ['2026-12', 'guess'], ['2027-01', 'guess'], ['2027-02', 'guess']]);
  assert.equal(p[1].rest, 200000 - 40000 - 20000 - 10000);
  assert.deepEqual([p[3].daily, p[3].plan, p[3].saved, p[3].rest], [10000, 30000, 5000, 115000]);
});
test('prévisions : les dépenses perso réduisent ce qui reste', () => {
  const own: Expense = { id: 'x', label: 'X', source: '', icon: 'tag', amount: 6000, category: 'loisirs', paidBy: 'a', split: 'a', date: '2026-11-02', month: '2026-11', plan: null };
  const [p] = forecast({ months: { '2026-11': base }, expenses: [own], uid: 'a', other: 'b', now: '2026-12', saved: () => 0, back: 1 });
  assert.deepEqual([p.daily, p.rest], [6000, 200000 - 40000 - 6000]);
});
test('objectif : estimé au rythme moyen', () => {
  assert.equal(reachedIn(30000, [10000, 10000, 10000], '2026-12'), '2027-03');
  assert.equal(reachedIn(30000, [0, 0, 0], '2026-12'), undefined);
});
test('ciel et saisons', () => {
  assert.deepEqual(['2026-12-24T03:00', '2026-12-24T08:40', '2026-12-24T13:00', '2026-12-24T16:30', '2026-12-24T19:00'].map(s => phaseOf(new Date(s))), ['night', 'dawn', 'day', 'dusk', 'night']);
  assert.equal(phaseOf(new Date('2026-06-24T19:00')), 'day'); assert.equal(sunAt(new Date('2026-12-24T23:00')), 1);
  assert.deepEqual(['2026-01', '2026-04', '2026-07', '2026-10'].map(seasonOf), ['winter', 'spring', 'summer', 'autumn']);
});
const onTime = (...list: string[]) => Object.fromEntries(list.map(m => [m, { ...base, settledAt: at(`${m}-28T10:00`) }]));
test('série : elle monte, s arrête à un mois manqué, et vit jusqu au 5', () => {
  assert.deepEqual([lodge(onTime('2026-09', '2026-10', '2026-11'), [], {}, now)].map(l => [l.streak, l.bonus]), [[3, 60]]);
  assert.deepEqual([lodge(onTime('2026-08', '2026-09', '2026-11'), [], {}, now)].map(l => [l.streak, l.bonus]), [[1, 20]]);
  assert.equal(lodge(onTime('2026-09', '2026-10'), [], {}, now).streak, 0);
  assert.equal(lodge(onTime('2026-09', '2026-10'), [], {}, new Date('2026-12-05T20:00')).streak, 2);
  assert.equal(lodge(onTime('2025-12', '2026-01'), [], {}, new Date('2026-02-10T20:00')).streak, 2);
});
test('carnet : un tampon par mois du calendrier, toutes années confondues', () => {
  const l = lodge(onTime('2025-11', '2026-11', '2026-10'), [], {}, now);
  assert.deepEqual(l.stamps, { 10: ['2026-10'], 11: ['2025-11', '2026-11'] }); assert.equal(l.full, false);
  assert.equal(lodge(onTime(...Array.from({ length: 12 }, (_, i) => `2025-${String(i + 1).padStart(2, '0')}`)), [], {}, now).full, true);
});
test('paliers : 25, 50 et 75 % d un projet à deux', () => {
  assert.deepEqual([240000, 180000, 100000].map(goal => lodge({}, [{ ...trip, goal }], {}, now).n).map(n => [n.step, n.goal]), [[1, 0], [2, 0], [3, 1]]);
});
test('rappels : le dernier jour et le 4, jamais pour un mois réglé', () => {
  const days = (months: Record<string, Month>, d = now) => reminders(months, d).map(r => [r.month, r.kind, r.at.getMonth() + 1, r.at.getDate()]);
  assert.deepEqual(days({ '2026-12': base }).slice(0, 3), [['2026-12', 'end', 12, 31], ['2026-12', 'late', 1, 4], ['2027-01', 'end', 1, 31]]);
  assert.equal(days({ '2026-12': { ...base, settledAt: 1 } })[0][0], '2027-01');
  assert.deepEqual(days({ '2026-12': base }, new Date('2027-01-03T10:00'))[0], ['2026-12', 'late', 1, 4]);
  assert.deepEqual(days({}), []);
});
test('lieux : douze dessins, teintés selon l heure', () => {
  for (let n = 1; n <= 12; n++) for (const s of ['day', 'dusk', 'night', 'paper'] as const) for (const part of [0, 1, 2]) assert.doesNotMatch(place(n, s, part).near + place(n, s, part).mid + place(n, s, part).lamp, /NaN|undefined|true|false/);
  assert.notEqual(place(7, 'night').near, place(7, 'day').near);
});

test('les projets à deux sur la rive : ceux en cours d’abord, jamais 100 % avant l’objectif', () => {
  const p = (id: string, goal: number, put: number, shared = true) => ({ id, name: id, icon: 'airplane', goal, shared, saved: { a: { '2026-01': put } } });
  assert.deepEqual([p('x', 1000, 999), p('x', 1000, 1000), p('x', 1000, 5000), p('x', 0, 50), p('x', 1000, 0)].map(reachedPart), [99, 100, 100, 0, 0]);
  assert.deepEqual(onBank([p('fini', 100, 100), p('seul', 100, 10, false), p('a', 100, 10), p('vide', 0, 0), p('b', 100, 0), p('c', 100, 0)]).map(x => x.id), ['a', 'b', 'c']);
});

test('fin estimée d’un projet d’épargne', () => {
  const p = (goal: number, saved: Record<string, Record<string, number>>) => ({ id: 'p', name: 'Japon', icon: 'airplane', goal, shared: true, saved });
  const both = { a: { '2026-10': 15000, '2026-11': 20000 }, b: { '2026-11': 25000, '2026-12': 30000 } };
  assert.deepEqual(projectEnd(p(180000, both), '2026-12'), { month: '2027-03', wait: 3 });
  assert.equal(projectEnd(p(90000, both), '2026-12'), undefined, 'déjà atteint');
  assert.equal(projectEnd(p(180000, { a: { '2026-01': 50000 } }), '2026-12'), undefined, 'rien mis de côté récemment');
});
