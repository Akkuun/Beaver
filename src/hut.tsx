import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { ItemId } from './lodge';

// Dessin sur 260 × 170, posé sur l'eau par le bas ; la porte est centrée sur x = 116.
export const HUT_W = 208, HUT_H = 136;
const STICKS = 'M30 142L92 90M52 154L84 116M150 78L204 148M136 70L186 110M20 160L70 128M166 158L212 134M150 116L200 160M66 90L40 124', BIRCH = 'M44 150L76 124M160 96L190 132M100 76L74 106';
const Mound = () => <><Path fill="#6d4426" d="M6 170C22 102 72 62 116 62s92 40 108 108z" /><Path d={STICKS} stroke="#c17c40" strokeWidth={7} strokeLinecap="round" /><Path d={BIRCH} stroke="#f1ede2" strokeWidth={6} strokeLinecap="round" /></>;

/** La hutte du couple. `level` va de 0 (un tas de branches) à 4. */
export function Hut({ level, items, lit, snow, width = HUT_W }: { level: number; items: ItemId[]; lit: boolean; snow?: boolean; width?: number }) {
  const has = (i: ItemId) => items.includes(i), light = lit ? '#ffcf7a' : '#3b2418', top = level >= 3 ? 24 : level ? 64 : 116;
  const pane = (x: number, y: number, r: number) => <><Circle cx={x} cy={y} r={r + 3} fill="#4a2c14" /><Circle cx={x} cy={y} r={r} fill={light} /><Path d={`M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`} stroke="#4a2c14" strokeWidth={2} /></>;
  return (
    <Svg width={width} height={(width * 170) / 260} viewBox="0 0 260 170">
      {level > 0 && has('chimney') && <><Rect x={166} y={58} width={17} height={44} fill="#8a8f94" /><Rect x={163} y={54} width={23} height={7} rx={2} fill="#6b7075" />{lit && <G fill="#fff" opacity={0.55}><Circle cx={177} cy={44} r={6} /><Circle cx={185} cy={31} r={8} /><Circle cx={197} cy={15} r={10} /></G>}</>}
      {level >= 4 && <G transform="translate(164 99) scale(0.42)"><Mound /><Path fill={light} d="M92 170c0-28 10-42 24-42s24 14 24 42z" /></G>}
      {level >= 3 && <><G transform="translate(58 -9) scale(0.5)"><Mound /></G>{pane(116, 48, 8)}</>}
      {has('flag') && <><Path d={`M116 ${top + 4}V${top - 22}`} stroke="#4a2c14" strokeWidth={3} strokeLinecap="round" /><Path d={`M117 ${top - 22}l24 7-24 8z`} fill="#d9432f" /></>}
      {level === 0 ? <G transform="translate(52 76) scale(0.55)"><Mound /></G> : <Mound />}
      {snow && level > 0 && <Path fill="#f4f9fa" d={level >= 3 ? 'M90 38c7-10 16-16 26-16s19 6 26 16c-5-3-8 1-13-2s-8 2-13-1-8 2-13 0-8 0-13 3z' : 'M62 88c14-17 34-27 54-27s40 10 54 27c-10-5-16 3-26-3s-17 4-28 0-18 3-28 1-17-3-26 2z'} />}
      {level > 0 && <Path fill={light} d="M92 170c0-28 10-42 24-42s24 14 24 42z" />}
      {level >= 2 && <>{pane(64, 134, 8)}{pane(170, 134, 8)}</>}
      {has('garland') && level > 0 && <><Path d="M26 138Q70 108 116 114T206 138" fill="none" stroke="#24150e" strokeWidth={2} />{[[40, 130, '#ff6b5a'], [62, 121, '#ffd35a'], [86, 115.5, '#6fd3c4'], [112, 114.5, '#ff9ac0'], [138, 117, '#ffd35a'], [162, 122.5, '#6fd3c4'], [186, 130.5, '#ff6b5a']].map(([x, y, c]) => <G key={x}>{lit && <Circle cx={x} cy={Number(y) + 4} r={8} fill={c as string} opacity={0.3} />}<Circle cx={x} cy={Number(y) + 4} r={4} fill={c as string} /></G>)}</>}
      {has('telescope') && level > 0 && <><Path d="M58 88l-9 18M58 88l9 14M58 88v16" stroke="#24150e" strokeWidth={3} strokeLinecap="round" /><Path d="M42 94L74 76" stroke="#d8a53a" strokeWidth={8} strokeLinecap="round" /><Path d="M70 78l6-3" stroke="#24150e" strokeWidth={11} /></>}
      {has('lantern') && <>{lit && <Circle cx={152} cy={136} r={17} fill="#ffcf7a" opacity={0.35} />}<Path d="M164 170v-46h-12v5" fill="none" stroke="#24150e" strokeWidth={3.5} strokeLinecap="round" /><Rect x={146.5} y={129} width={11} height={14} rx={3} fill={lit ? '#ffe2a0' : '#e8c26a'} stroke="#24150e" strokeWidth={2} /></>}
      {has('flowers') && <>{[[70, 154, '#ff8fb0'], [79, 147, '#ffd35a'], [87, 156, '#fff'], [196, 153, '#ffd35a'], [205, 147, '#ff8fb0'], [213, 155, '#fff']].map(([x, y, c]) => <G key={x}><Path d={`M${x} 170V${y}`} stroke="#7fbf5a" strokeWidth={2.5} /><Circle cx={x} cy={y} r={5} fill={c as string} /><Circle cx={x} cy={y} r={1.9} fill="#8a5a1a" /></G>)}</>}
      {has('dock') && <><Path d="M210 160v10M232 160v10M254 160v10" stroke="#4a2c14" strokeWidth={5} /><Rect x={200} y={155} width={60} height={7} rx={2} fill="#d9a866" /><Path d="M215 155v7M230 155v7M245 155v7" stroke="#9a5b2a" strokeWidth={1.5} /></>}
      {has('boat') && <><Path d="M22 156V112" stroke="#4a2c14" strokeWidth={3} /><Path d="M25 114c13 9 17 22 17 34H25z" fill="#fff" /><Path d="M19 120c-9 8-12 18-12 28h12z" fill="#f2c14e" /><Path d="M0 154h48c-3 10-8 16-14 16H12C6 170 2 164 0 154z" fill="#c2452f" /></>}
    </Svg>
  );
}
