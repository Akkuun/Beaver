// Le ciel suit l'heure de l'appareil, la végétation suit la saison du mois affiché.
import type { Land } from './theme';

export type Phase = 'dawn' | 'day' | 'dusk' | 'night';
export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export const NIGHT: Land = { sky: '#17324a', far: '#23506a', mid: '#1b4256', fir: '#0f2c38', water: '#0d3f4c', line: '#2f7682' };
// Lever et coucher approximatifs en France, de janvier à décembre.
const SUN = [[8.6, 17.4], [8, 18.2], [7, 19], [7, 20.6], [6.2, 21.3], [5.8, 21.9], [6, 21.8], [6.7, 21], [7.4, 20], [8.1, 19], [7.8, 17.2], [8.5, 16.9]];
export const sunTimes = (d: Date) => SUN[d.getMonth()];
export function phaseOf(d: Date): Phase {
  const h = d.getHours() + d.getMinutes() / 60, [up, down] = sunTimes(d);
  return h < up - 0.6 || h > down + 0.8 ? 'night' : h < up + 1.2 ? 'dawn' : h > down - 1.4 ? 'dusk' : 'day';
}
/** Avancée du soleil dans la journée, de 0 (lever) à 1 (coucher). */
export const sunAt = (d: Date) => { const [up, down] = sunTimes(d); return Math.min(1, Math.max(0, (d.getHours() + d.getMinutes() / 60 - up) / (down - up))); };
/** `month` au format 2026-12. */
export const seasonOf = (month: string): Season => (['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'] as const)[Number(month.slice(5, 7)) - 1];

const LEAF: Record<Season, [string, number, number]> = { winter: ['#e8f1f3', 0.42, 0.12], spring: ['#9cc65a', 0.3, 0.08], summer: ['#2f8a4a', 0.12, 0], autumn: ['#d9792b', 0.68, 0.14] };
export function landOf(p: Land, phase: Phase, season: Season, mix: (a: string, b: string, x: number) => string): Land {
  if (phase === 'night') return NIGHT;
  const [leaf, m, f] = LEAF[season], c = { ...p, far: season === 'winter' ? mix(p.far, '#f4f9fa', 0.6) : p.far, mid: mix(p.mid, leaf, m), fir: mix(p.fir, leaf, f) };
  if (phase === 'day') return c;
  const [sky, glow, x] = phase === 'dawn' ? ['#ffd9c4', '#f3b9a8', 0.3] as const : ['#ffb98a', '#c9788a', 0.42] as const;
  return { sky: mix(c.sky, sky, 0.72), far: mix(c.far, glow, x + 0.2), mid: mix(c.mid, glow, x * 0.6), fir: mix(c.fir, '#3a2a4a', x * 0.6), water: mix(c.water, '#3a3a66', x * 0.6), line: mix(c.line, sky, x) };
}
