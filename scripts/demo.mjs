// Lancé par `npm run demo` : remplit l'émulateur Firebase avec un faux couple, puis ouvre l'app web.
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { makePlan, monthOf, nextMonth } from '../src/calc.ts';

const post = async (url, body, method = 'POST') => {
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${url} : ${await r.text()}`);
  return r.json();
};
const enc = v => v === null ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } }
  : typeof v === 'object' ? { mapValue: { fields: fields(v) } } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const put = (path, o) => post(`http://127.0.0.1:8080/v1/projects/demo-beaver/databases/(default)/documents/${path}`, { fields: fields(o) }, 'PATCH');
const account = async email => (await post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo', { email, password: 'beaver' })).localId;

const A = await account('alex@demo.fr'), C = await account('camille@demo.fr');
const now = monthOf(new Date()), m1 = nextMonth(now, -1), m2 = nextMonth(now, -2);
await put('couples/demo', { members: [A, C], names: { [A]: 'Alex', [C]: 'Camille' } });
for (const [u, name] of [[A, 'Alex'], [C, 'Camille']]) await put(`users/${u}`, { name, coupleId: 'demo' });
const fix = (id, label, icon, amount) => ({ id, label, icon, amount, paidBy: C, split: 'prorata' });
for (const [m, salary, edf] of [[m2, 190000, 6800], [m1, 200000, 7000], [now, 200000, 7000]])
  await put(`couples/demo/months/${m}`, { salaries: { [A]: salary, [C]: 300000 }, fixed: [fix('loyer', 'Rent', 'home', 90000), fix('edf', 'Electricity', 'flash', edf), fix('net', 'Internet', 'wifi', 3000)], settledAt: m === now ? null : Date.now() });

let n = 0;
const add = (month, day, label, source, icon, category, amount, paidBy, split, plan = null) =>
  put(`couples/demo/expenses/e${++n}`, { label, source, icon, category, amount, paidBy, split, plan, month, date: `${month ?? now}-${String(day).padStart(2, '0')}` });
for (const [m, a, b] of [[m2, 8840, 10215], [m1, 9675, 7430], [now, 11250, 6820]]) {
  await add(m, 5, 'Groceries', 'Monoprix', 'cart', 'courses', a, C, 'half');
  await add(m, 14, 'Groceries', 'Auchan', 'store', 'courses', b, A, 'half');
}
await add(m2, 20, 'Restaurant', 'Restaurant', 'silverware-fork-knife', 'loisirs', 5600, A, 'half');
await add(m1, 9, 'Bookshelf', 'Ikea', 'sofa', 'maison', 7990, C, 'half');
await add(now, 11, 'Camille’s concert', 'Concert', 'ticket-confirmation', 'loisirs', 4500, A, C);
await put(`users/${A}/expenses/shoes`, { label: 'Running shoes', source: 'Clothes', icon: 'tshirt-crew', category: 'loisirs', amount: 8500, paidBy: A, split: A, plan: null, month: now, date: `${now}-06` });
await add(m1, 3, 'Console', 'Fnac', 'gamepad-variant', 'loisirs', 47000, C, A, makePlan(47000, [25, 35, 40], m1));
await add(null, 8, 'Vinyl records', 'Vinyl', 'album', 'loisirs', 4200, C, A);
await add(null, 10, 'Train tickets', 'Train', 'train', 'loisirs', 9800, A, 'half');
for (const [u, v] of [[A, 15000], [C, 40000]]) for (const m of [m2, m1, now]) await put(`users/${u}/vault/${m}`, { amount: v });

await put('couples/demo/projects/japan', { name: 'Trip to Japan', icon: 'airplane', goal: 300000, saved: { [A]: { [m2]: 15000, [m1]: 20000 }, [C]: { [m1]: 25000, [now]: 25000 } } });
await put('couples/demo/hut/main', { flowers: true });

const lan = process.argv.includes('--wifi');
const ips = Object.values(networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal).map(i => i.address);
const urls = ['localhost', ...(lan ? ips : [])].map(h => `http://${h}:8081`).join('  ');
console.log(`\n  Beaver, démo locale : ${urls}\n  alex@demo.fr ou camille@demo.fr, mot de passe : beaver\n  Ctrl+C pour arrêter. Les données repartent à zéro à chaque lancement.\n`);
const app = spawn(process.execPath, ['node_modules/expo/bin/cli', 'start', '--web', lan ? '--lan' : '--localhost', '--port', '8081'], { stdio: 'inherit', env: { ...process.env, BROWSER: 'none' } });
app.on('exit', c => process.exit(c ?? 0));
