import { createContext, useContext } from 'react';

export type Land = { sky: string; far: string; mid: string; fir: string; water: string; line: string };
const rgb = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** Mélange deux couleurs : 0 donne `a`, 1 donne `b`. */
export const mix = (a: string, b: string, x: number) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * x).toString(16).padStart(2, '0')).join(''); };

// `deep` reste la couleur foncée de la palette : textes sur un ciel clair et sur les boutons blancs, même en mode sombre.
const make = (key: string, deep: string, accent: string, surface: string, muted: string, chart: string[], scene: Land) => ({
  key, dark: false, deep, accent, scene, chart, primary: deep, on: '#ffffff', ink: deep, bg: '#ffffff', surface, muted, line: '#8b7a6f', soft: '#d3ccc6', danger: '#a8231c', rest: '#ecdcc2',
});
export type Palette = ReturnType<typeof make>;
// Couleurs du camembert dans l'ordre : charges, loisirs, plusieurs fois, perso, coffre. Puis le paysage : forêt, automne, rivière, crépuscule.
export const PALETTES: Record<string, Palette> = {
  foret: make('foret', '#1d4a2c', '#f2c14e', '#edf3e6', '#56645a', ['#2f7a45', '#e0a21b', '#3c6fb0', '#7800c0', '#b84f3a'], { sky: '#cfe5df', far: '#a3c8bb', mid: '#4f8a75', fir: '#24594a', water: '#17606a', line: '#4b98a0' }),
  ecorce: make('ecorce', '#2b1a12', '#ff9a3d', '#f7ede6', '#6b574b', ['#9a5024', '#ff9a3d', '#008fa3', '#a80060', '#7a5bb5'], { sky: '#f6dcb8', far: '#e0b183', mid: '#c8752f', fir: '#8a3f1c', water: '#2f5560', line: '#7399a0' }),
  riviere: make('riviere', '#0b4650', '#ff9a3d', '#e7f2f2', '#4f6468', ['#007c99', '#ff9a3d', '#7a5bb5', '#a80078', '#c24d3f'], { sky: '#cdeaf2', far: '#9fd0da', mid: '#3f9a9a', fir: '#0f5c63', water: '#0b5a78', line: '#4b9ab5' }),
  baies: make('baies', '#5c1533', '#ffb0a3', '#fbecee', '#705560', ['#a3264f', '#e88a2e', '#4a63b8', '#6000d8', '#0f9a78'], { sky: '#f7cfd0', far: '#dba0b4', mid: '#9c5480', fir: '#5c1f4a', water: '#4a2a5c', line: '#8f6aa0' }),
};
const DARK = Object.fromEntries(Object.entries(PALETTES).map(([k, p]): [string, Palette] => [k, {
  ...p, dark: true, primary: mix(p.scene.sky, '#ffffff', 0.15), on: p.deep, ink: '#eef3f0', bg: mix(p.deep, '#0b0f0e', 0.74), surface: mix(p.deep, '#0b0f0e', 0.45), muted: '#b4c0bb',
  line: '#87958f', soft: '#4c5a55', danger: '#ffa79e', rest: '#cdb58d', chart: p.chart.map(c => mix(c, '#ffffff', 0.28)),
}]));
export const paletteOf = (k?: string, dark = false) => (dark ? DARK : PALETTES)[k ?? ''] ?? (dark ? DARK : PALETTES).foret;
export const ThemeContext = createContext<Palette>(PALETTES.foret);
export const useTheme = () => useContext(ThemeContext);
/** Un écran qui commence par un ciel y dépose sa couleur, pour la zone de l'heure et de la batterie. */
export const SkyContext = createContext<(c: { bg: string; light: boolean } | null) => void>(() => {});
export const DANGER = '#a8231c';
export const FONT = { text: 'Onest_400Regular', strong: 'Onest_600SemiBold', title: 'Onest_800ExtraBold' };
