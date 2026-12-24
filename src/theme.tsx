import { createContext, useContext } from 'react';

const make = (primary: string, accent: string, surface: string, muted: string, ink: string, chart: string[]) => ({ primary, accent, surface, muted, ink, chart });
export type Palette = ReturnType<typeof make>;
// Couleurs du camembert dans l'ordre : charges, loisirs, plusieurs fois, coffre.
export const PALETTES: Record<string, Palette> = {
  foret: make('#1d4a2c', '#f2c14e', '#edf3e6', '#56645a', '#1d4a2c', ['#2f7a45', '#e0a21b', '#3c6fb0', '#b84f3a']),
  ecorce: make('#2b1a12', '#ff9a3d', '#f7ede6', '#6b574b', '#2b1a12', ['#9a5024', '#ff9a3d', '#008fa3', '#7a5bb5']),
  riviere: make('#0b4650', '#ff9a3d', '#e7f2f2', '#4f6468', '#0b4650', ['#007c99', '#ff9a3d', '#7a5bb5', '#c24d3f']),
  baies: make('#5c1533', '#ffb0a3', '#fbecee', '#705560', '#5c1533', ['#a3264f', '#e88a2e', '#4a63b8', '#0f9a78']),
};
export const paletteOf = (k?: string) => PALETTES[k ?? ''] ?? PALETTES.foret;
export const ThemeContext = createContext<Palette>(PALETTES.foret);
export const useTheme = () => useContext(ThemeContext);
export const LINE = '#8b7a6f', SOFT_LINE = '#d3ccc6', ON_ACCENT = '#24150e', DANGER = '#a8231c', REST = '#d8d0ca';
export const FONT = { text: 'Figtree_400Regular', strong: 'Figtree_600SemiBold', title: 'Gabarito_700Bold' };
