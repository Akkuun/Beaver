// npm run release -- patch|minor|major|X.Y.Z : met à jour les versions et le changelog, puis commit et tag. Ne pousse rien.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const stop = m => { console.error(m); process.exit(1); };
const read = f => JSON.parse(readFileSync(f, 'utf8')), write = (f, o) => writeFileSync(f, JSON.stringify(o, null, 2) + '\n');

const kind = process.argv[2] ?? '', app = read('app.json'), [a, b, c] = app.expo.version.split('.').map(Number);
const next = { major: `${a + 1}.0.0`, minor: `${a}.${b + 1}.0`, patch: `${a}.${b}.${c + 1}` }[kind] ?? kind;
if (!/^\d+\.\d+\.\d+$/.test(next)) stop('Usage: npm run release -- patch|minor|major|X.Y.Z');
if (git('branch', '--show-current') !== 'master') stop('Releases are made from master.');
if (git('status', '--porcelain')) stop('Commit your changes first.');
if (git('tag', '--list', `v${next}`)) stop(`v${next} already exists.`);

const log = readFileSync('CHANGELOG.md', 'utf8'), [, notes] = log.match(/## \[Unreleased\]\n([\s\S]*?)(?=\n## \[|$)/) ?? [];
if (!notes?.trim()) stop('Nothing under "Unreleased" in CHANGELOG.md.');
const d = new Date(), date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
writeFileSync('CHANGELOG.md', log.replace('## [Unreleased]\n', () => `## [Unreleased]\n\n## [${next}] - ${date}\n`));

const [x, y, z] = next.split('.').map(Number);
app.expo.version = next;
app.expo.android.versionCode = x * 10000 + y * 100 + z; // Android exige un entier qui augmente
write('app.json', app);
const pkg = read('package.json'), lock = read('package-lock.json');
pkg.version = lock.version = lock.packages[''].version = next;
write('package.json', pkg); write('package-lock.json', lock);

git('add', 'CHANGELOG.md', 'app.json', 'package.json', 'package-lock.json');
git('commit', '-m', `Release v${next}`);
git('tag', '-a', `v${next}`, '-m', `Beaver v${next}`);
console.log(`v${next} committed and tagged on master.`);
