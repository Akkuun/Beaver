// npm run scenery : transforme les dessins de src/places.ts en images prêtes à afficher. À relancer après chaque retouche d'un lieu.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { HORIZONS, place, PLACE_BOX, STAMP_BOX, stampArt } from '../src/places.ts';

const SCALE = 3, DIR = 'assets/scenery', { x, y, w, h } = PLACE_BOX; // SCALE : pixels par unité, pour rester net sur les écrans denses
rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true });
const draw = (box, body, width) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${width}">${body}</svg>`));
const webp = img => img.webp({ lossless: true, effort: 6 }).toBuffer();
const art = [], stamps = [];

async function one(key, body) {
  if (!body) return;
  const { data, info } = await draw(`${x} ${y} ${w} ${h}`, body, w * SCALE).raw().toBuffer({ resolveWithObject: true });
  // Ne garder que la partie dessinée : moins de mémoire, moins de vide à superposer.
  let l = info.width, t = info.height, r = -1, b = -1;
  for (let i = 3, n = 0; i < data.length; i += 4, n++) if (data[i]) { const px = n % info.width, py = (n - px) / info.width; if (px < l) l = px; if (px > r) r = px; if (py < t) t = py; if (py > b) b = py; }
  if (r < 0) return;
  const box = { left: l, top: t, width: r - l + 1, height: b - t + 1 };
  writeFileSync(`${DIR}/${key}.webp`, await webp(sharp(data, { raw: info }).extract(box)));
  art.push([key, [box.left, box.top, box.width, box.height].map(v => Math.round((v / SCALE) * 1000) / 1000)]);
}
const jobs = [];
for (let n = 1; n <= 12; n++) {
  for (const shade of ['dawn', 'day', 'dusk', 'night']) for (let j = 0; j < HORIZONS; j++) {
    const p = place(n, shade, j);
    jobs.push(() => one(`m${n}_${shade}_${j}_mid`, p.mid), () => one(`m${n}_${shade}_${j}_near`, p.near + (shade === 'dusk' || shade === 'night' ? p.lamp : '')));
  }
  for (const on of [true, false]) jobs.push(async () => { const key = `stamp${n}_${on ? 'on' : 'off'}`; writeFileSync(`${DIR}/${key}.webp`, await webp(draw(STAMP_BOX, stampArt(n, on), 300))); stamps.push(key); });
}
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await jobs.shift()(); }));
art.sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })); stamps.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
writeFileSync('src/scenery.ts', `// Généré par \`npm run scenery\`, ne pas modifier. Pour chaque dessin : l'image, puis sa place (gauche, haut, largeur, hauteur) dans PLACE_BOX.
import type { ImageSourcePropType } from 'react-native';
export const SCENERY: Record<string, [ImageSourcePropType, number, number, number, number]> = {
${art.map(([k, b]) => `  ${k}: [require('../${DIR}/${k}.webp'), ${b.join(', ')}],`).join('\n')}
};
export const STAMPS: Record<string, ImageSourcePropType> = {
${stamps.map(k => `  ${k}: require('../${DIR}/${k}.webp'),`).join('\n')}
};
`);
console.log(`${art.length} décors et ${stamps.length} tampons dans ${DIR}`);
