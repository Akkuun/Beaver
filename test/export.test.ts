import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Expense, habits, type Month } from '../src/calc.ts';
import { book } from '../src/export.ts';
import { LANGS } from '../src/i18n.ts';
import { base64, xlsx } from '../src/xlsx.ts';

const e = (o: Partial<Expense>): Expense => ({ id: 'x', label: 'Courses', source: 'Monoprix', icon: 'cart', amount: 1000, category: 'courses', paidBy: 'a', split: 'half', date: '2026-12-01', month: '2026-12', plan: null, ...o });
const months: Record<string, Month> = { '2026-12': { salaries: { a: 200000, b: 300000 }, fixed: [{ id: 'l', label: 'Loyer', icon: 'home', amount: 90000, paidBy: 'b', split: 'prorata' }], settledAt: null } };
const name = (u: string) => ({ a: 'Alex', b: 'Camille' })[u] ?? '?';

test('habitudes : seulement mes dépenses répétées, les plus fréquentes d’abord', () => {
  const list = [e({}), e({ amount: 2000, date: '2026-12-08' }), e({ date: '2026-12-15' }), e({ label: 'Netflix', source: 'Netflix', amount: 1399 }), e({ label: 'Netflix', source: 'Netflix', amount: 1399, date: '2026-11-01' }), e({ label: 'Pain' }), e({ label: 'Gaz', paidBy: 'b' }), e({ label: 'Gaz', paidBy: 'b' }), e({ label: 'Console', plan: [] }), e({ label: 'Console', plan: [] })];
  assert.deepEqual(habits(list, 'a').map(h => [h.label, h.amount]), [['Courses', null], ['Netflix', 1399]]);
  assert.equal(habits(list, 'a', 1).length, 1);
});

test('export : parts, virement et mois d’un remboursement en plusieurs fois', () => {
  const [all, byMonth] = book({ months, expenses: [e({ amount: 1001 }), e({ label: 'Vinyle', month: null }), e({ label: 'Console', amount: 5000, split: 'b', plan: [{ month: '2026-12', amount: 2000 }, { month: '2027-01', amount: 3000 }] })], uid: 'a', other: 'b', name }, LANGS.fr);
  const row = (label: string) => all.rows.find(r => r[2] === label)!;
  assert.deepEqual(row('Loyer').slice(8, 10), [{ eur: 36000 }, { eur: 54000 }]);
  assert.deepEqual(row('Courses').slice(8, 10), [{ eur: 501 }, { eur: 500 }]);
  assert.deepEqual(row('Console').slice(8, 10), [{ eur: 0 }, { eur: 5000 }]);
  assert.equal(row('Vinyle')[1], LANGS.fr.noDate);
  assert.deepEqual(byMonth.rows.slice(1).map(r => [r[0], r[2], r[4], r[5]]), [['Décembre 2026', 'Alex', { eur: 33500 }, 'Non'], ['Janvier 2027', 'Alex', { eur: 33000 }, 'Non']]);
  for (const s of [all, byMonth]) for (const r of s.rows) assert.equal(r.length, s.widths.length);
});

test('export : une dépense perso, privée, n’y figure jamais', () => {
  const [all, byMonth] = book({ months, expenses: [e({}), e({ label: 'Jeu', amount: 5000, split: 'a' })], uid: 'a', other: 'b', name }, LANGS.fr);
  assert.ok(!all.rows.some(r => r[2] === 'Jeu'));
  assert.deepEqual(byMonth.rows[1][1], { eur: 91000 });
});
test('fichier Excel : archive zip, caractères spéciaux protégés, base64 juste', () => {
  const b = xlsx([{ name: 'A & B', widths: [10], rows: [['T'], ['<é> & "x"\u0001'], [{ day: '2026-12-24' }], [{ eur: -1250 }]] }]), text = new TextDecoder().decode(b);
  assert.equal(text.slice(0, 2), 'PK');
  assert.ok(text.includes('&lt;é&gt; &amp; &quot;x&quot;</t>') && text.includes('<v>46380</v>') && text.includes('<v>-12.5</v>'));
  for (const n of [0, 1, 2, 3, 255]) { const x = b.slice(0, n); assert.equal(base64(x), Buffer.from(x).toString('base64')); }
});
