import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Expense, Month } from '../src/calc.ts';
import { forecast, reachedIn } from '../src/forecast.ts';
import { lodge, type Project, savedIn, savedTotal } from '../src/lodge.ts';
import { phaseOf, seasonOf, sunAt } from '../src/sky.ts';

const at = (s: string) => new Date(s).getTime(), now = new Date('2026-12-24T12:00');
const base: Month = { salaries: { a: 200000, b: 300000 }, fixed: [{ id: '1', label: 'Loyer', icon: 'home', amount: 100000, paidBy: 'b', split: 'prorata' }] };
const trip: Project = { id: 'p', name: 'Japon', icon: 'airplane', goal: 100000, shared: true, saved: { a: { '2026-11': 60000 }, b: { '2026-11': 40000 } } };

test('points : régler à temps rapporte plus, un mois futur ne rapporte rien', () => {
  const months = { '2026-10': { ...base, settledAt: at('2026-11-05T20:00') }, '2026-11': { ...base, settledAt: at('2026-12-20T10:00') }, '2027-03': { ...base, settledAt: at('2026-12-01T10:00') } };
  const l = lodge(months, [], {}, now);
  assert.deepEqual(l.n, { settled: 2, onTime: 1, saving: 0, goal: 0 });
  assert.equal(l.earned, 250); assert.equal(l.level, 1); assert.equal(l.toNext, 1);
  assert.equal(lodge(months, [], { flowers: false }, now).points, 170);
});
test('points : seuls les projets à deux comptent', () => {
  assert.equal(lodge({}, [trip], {}, now).earned, 230);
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
test('objectif : estimé au rythme moyen', () => {
  assert.equal(reachedIn(30000, [10000, 10000, 10000], '2026-12'), '2027-03');
  assert.equal(reachedIn(30000, [0, 0, 0], '2026-12'), undefined);
});
test('ciel et saisons', () => {
  assert.deepEqual(['2026-12-24T03:00', '2026-12-24T08:40', '2026-12-24T13:00', '2026-12-24T16:30', '2026-12-24T19:00'].map(s => phaseOf(new Date(s))), ['night', 'dawn', 'day', 'dusk', 'night']);
  assert.equal(phaseOf(new Date('2026-06-24T19:00')), 'day'); assert.equal(sunAt(new Date('2026-12-24T23:00')), 1);
  assert.deepEqual(['2026-01', '2026-04', '2026-07', '2026-10'].map(seasonOf), ['winter', 'spring', 'summer', 'autumn']);
});
