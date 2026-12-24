import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { ItemId } from './lodge';

// Dessin sur 260 × 170, posé sur l'eau par le bas ; la porte est centrée sur x = 116.
export const HUT_W = 208, HUT_H = 136;
const STICKS = 'M30 142L92 90M52 154L84 116M150 78L204 148M136 70L186 110M20 160L70 128M166 158L212 134M150 116L200 160M66 90L40 124', BIRCH = 'M44 150L76 124M160 96L190 132M100 76L74 106';
const Mound = () => <><Path fill="#6d4426" d="M6 170C22 102 72 62 116 62s92 40 108 108z" /><Path d={STICKS} stroke="#c17c40" strokeWidth={7} strokeLinecap="round" /><Path d={BIRCH} stroke="#f1ede2" strokeWidth={6} strokeLinecap="round" /></>;

/** La hutte du couple. `level` : sa taille, de 1 à 4. */
export function Hut({ level, items, lit, snow, width = HUT_W }: { level: number; items: ItemId[]; lit: boolean; snow?: boolean; width?: number }) {
  const has = (i: ItemId) => items.includes(i), light = lit ? '#ffcf7a' : '#3b2418', top = level >= 3 ? 24 : 64;
  const pane = (x: number, y: number, r: number) => <><Circle cx={x} cy={y} r={r + 3} fill="#4a2c14" /><Circle cx={x} cy={y} r={r} fill={light} /><Path d={`M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`} stroke="#4a2c14" strokeWidth={2} /></>;
  return (
    <Svg width={width} height={(width * 170) / 260} viewBox="0 0 260 170">
      {has('chimney') && <><Rect x={166} y={58} width={17} height={44} fill="#8a8f94" /><Rect x={163} y={54} width={23} height={7} rx={2} fill="#6b7075" />{lit && <G fill="#fff" opacity={0.55}><Circle cx={177} cy={44} r={6} /><Circle cx={185} cy={31} r={8} /><Circle cx={197} cy={15} r={10} /></G>}</>}
      {level >= 4 && <G transform="translate(164 99) scale(0.42)"><Mound /><Path fill={light} d="M92 170c0-28 10-42 24-42s24 14 24 42z" /></G>}
      {level >= 3 && <><G transform="translate(58 -9) scale(0.5)"><Mound /></G>{pane(116, 48, 8)}</>}
      {has('flag') && <><Path d={`M116 ${top + 4}V${top - 22}`} stroke="#4a2c14" strokeWidth={3} strokeLinecap="round" /><Path d={`M117 ${top - 22}l24 7-24 8z`} fill="#d9432f" /></>}
      <Mound />
      {snow && <Path fill="#f4f9fa" d={level >= 3 ? 'M90 38c7-10 16-16 26-16s19 6 26 16c-5-3-8 1-13-2s-8 2-13-1-8 2-13 0-8 0-13 3z' : 'M62 88c14-17 34-27 54-27s40 10 54 27c-10-5-16 3-26-3s-17 4-28 0-18 3-28 1-17-3-26 2z'} />}
      <Path fill={light} d="M92 170c0-28 10-42 24-42s24 14 24 42z" />
      {level >= 2 && <>{pane(64, 134, 8)}{pane(170, 134, 8)}</>}
      {has('garland') && <><Path d="M26 138Q70 108 116 114T206 138" fill="none" stroke="#24150e" strokeWidth={2} />{[[40, 130, '#ff6b5a'], [62, 121, '#ffd35a'], [86, 115.5, '#6fd3c4'], [112, 114.5, '#ff9ac0'], [138, 117, '#ffd35a'], [162, 122.5, '#6fd3c4'], [186, 130.5, '#ff6b5a']].map(([x, y, c]) => <G key={x}>{lit && <Circle cx={x} cy={Number(y) + 4} r={8} fill={c as string} opacity={0.3} />}<Circle cx={x} cy={Number(y) + 4} r={4} fill={c as string} /></G>)}</>}
      {has('telescope') && <><Path d="M58 88l-9 18M58 88l9 14M58 88v16" stroke="#24150e" strokeWidth={3} strokeLinecap="round" /><Path d="M42 94L74 76" stroke="#d8a53a" strokeWidth={8} strokeLinecap="round" /><Path d="M70 78l6-3" stroke="#24150e" strokeWidth={11} /></>}
      {has('lantern') && <>{lit && <Circle cx={152} cy={136} r={17} fill="#ffcf7a" opacity={0.35} />}<Path d="M164 170v-46h-12v5" fill="none" stroke="#24150e" strokeWidth={3.5} strokeLinecap="round" /><Rect x={146.5} y={129} width={11} height={14} rx={3} fill={lit ? '#ffe2a0' : '#e8c26a'} stroke="#24150e" strokeWidth={2} /></>}
      {has('flowers') && <>{[[70, 154, '#ff8fb0'], [79, 147, '#ffd35a'], [87, 156, '#fff'], [196, 153, '#ffd35a'], [205, 147, '#ff8fb0'], [213, 155, '#fff']].map(([x, y, c]) => <G key={x}><Path d={`M${x} 170V${y}`} stroke="#7fbf5a" strokeWidth={2.5} /><Circle cx={x} cy={y} r={5} fill={c as string} /><Circle cx={x} cy={y} r={1.9} fill="#8a5a1a" /></G>)}</>}
      {has('eggs') && <><Path fill="#a8703c" d="M166 158h30l-4 12h-22z" /><Path fill="#c98f55" d="M164 156h34v4h-34z" /><Ellipse cx={173} cy={152} rx={5} ry={6.5} fill="#ff9ac0" /><Ellipse cx={182} cy={150} rx={5} ry={6.5} fill="#ffd35a" /><Ellipse cx={190} cy={152} rx={5} ry={6.5} fill="#6fd3c4" /><Path d="M168 152h10M177 150h10M185 152h10" stroke="#fff" strokeWidth={1.6} /></>}
      {has('parasol') && <><Path d="M192 170V112" stroke="#4a2c14" strokeWidth={3} strokeLinecap="round" /><Path fill="#ff7a5c" d="M160 122Q192 84 224 122z" /><Path fill="#fff" d="M178 122Q182 102 192 103T206 122z" /><Path d="M200 168l10-14 16 10 10 6" stroke="#2f8a9a" strokeWidth={4} fill="none" strokeLinecap="round" /></>}
      {has('pumpkin') && <>{[[172, 158, 11], [190, 161, 8.5]].map(([x, y, r]) => <G key={x}><Path d={`M${x} ${y - r * 0.8}q1-5 5-6`} stroke="#4f7a34" strokeWidth={3} fill="none" strokeLinecap="round" /><Ellipse cx={x} cy={y} rx={r * 1.15} ry={r} fill="#e8822a" /><Ellipse cx={x} cy={y} rx={r * 0.5} ry={r} fill="#f29a45" /></G>)}<Path fill={lit ? '#ffe08a' : '#5a2a0a'} d="M165 155l5 0-2.5-4zM174 155l5 0-2.5-4zM164 160q8 6 16 0l-3 5h-10z" /></>}
      {has('wreath') && <><Circle cx={116} cy={119} r={9} fill="none" stroke="#2f7a45" strokeWidth={6} /><G fill="#e0402f"><Circle cx={108} cy={115} r={1.9} /><Circle cx={124} cy={115} r={1.9} /><Circle cx={116} cy={110} r={1.9} /></G><Path fill="#e0402f" d="M116 127l-8-4v9zM116 127l8-4v9z" /></>}
      {has('dock') && <><Path d="M210 160v10M232 160v10M254 160v10" stroke="#4a2c14" strokeWidth={5} /><Rect x={200} y={155} width={60} height={7} rx={2} fill="#d9a866" /><Path d="M215 155v7M230 155v7M245 155v7" stroke="#9a5b2a" strokeWidth={1.5} /></>}
      {has('boat') && <><Path d="M22 156V112" stroke="#4a2c14" strokeWidth={3} /><Path d="M25 114c13 9 17 22 17 34H25z" fill="#fff" /><Path d="M19 120c-9 8-12 18-12 28h12z" fill="#f2c14e" /><Path d="M0 154h48c-3 10-8 16-14 16H12C6 170 2 164 0 154z" fill="#c2452f" /></>}
      {has('statue') && <><Rect x={226} y={148} width={26} height={22} rx={2} fill="#8a8f94" /><Rect x={223} y={145} width={32} height={5} rx={2} fill="#a9aeb3" /><Path fill="#c98d1c" d="M229 143c-9 1-14-3-15-8 8-1 13 1 17 5z" /><Path fill="#f2c14e" d="M228 145c-3-14 0-23 7-26-1-9 4-14 10-13s8 6 7 12c-1 4-3 5-4 6 4 6 4 14 2 21z" /><Path fill="#ffe08a" d="M238 143c-2-8 0-14 4-17 4 5 5 11 3 17z" /><Circle cx={246} cy={112} r={1.5} fill="#4a2c14" /><Circle cx={239} cy={107} r={2.6} fill="#c98d1c" /></>}
    </Svg>
  );
}
/** Le castor qui nage, avec ce qu'il porte. Son ventre est à 48 sur 64. */
export function Castor({ worn = [], width = 96 }: { worn?: ItemId[]; width?: number }) {
  const has = (i: ItemId) => worn.includes(i);
  return (
    <Svg width={width} height={(width * 86) / 160} viewBox="0 -22 160 86">
      <Path fill="#3b2418" d="M40 47C28 47 12 42 3 33c12-5 28-2 40 7z" /><Path fill="#5f3b26" d="M30 48C42 24 78 16 100 30c3-15 20-22 32-13 9 3 15 9 13 16-2 6-9 8-17 9l-6 6z" /><Path fill="#8a5a3a" d="M52 48c16-9 44-10 70 0z" />
      {has('buoy') && <><Path fill="#e0402f" d="M50 50C46 30 56 15 71 15s27 15 23 35H82c2-14-2-24-11-24s-11 10-9 24z" /><Path stroke="#fff" strokeWidth={7} d="M52 33l12 3M91 33l-11 3" /><Path stroke="#fff" strokeWidth={8} d="M71 15v11" /></>}
      <Circle cx={111} cy={16} r={5.5} fill="#3b2418" /><Circle cx={129} cy={24} r={2.4} fill="#fff" /><Circle cx={129.6} cy={24} r={1.7} fill="#1b100a" /><Ellipse cx={144} cy={28} rx={3.6} ry={3} fill="#1b100a" /><Path d="M118 43L157 32" stroke="#c17c40" strokeWidth={6} strokeLinecap="round" />
      {has('scarf') && <><Path fill="#b8322a" d="M99 45L82 53l5 8 20-9z" /><Path stroke="#f2c14e" strokeWidth={3} d="M88 50l5 9" /><Path fill="#d9432f" d="M97 25c-3 9-1 18 6 25l13-4c-7-6-9-14-8-24z" /><Path stroke="#f2c14e" strokeWidth={3} d="M97 36l12-4" /></>}
      {has('beanie') && <><Path fill="#2f7fa3" d="M104 15C103 0 111-9 121-8s16 9 15 23z" /><Path d="M103 14q17-6 34 1" stroke="#cfe8f2" strokeWidth={7} strokeLinecap="round" fill="none" /><Circle cx={121} cy={-11} r={6} fill="#cfe8f2" /></>}
      {has('glasses') && <><Path d="M121 21l-13-3" stroke="#1b100a" strokeWidth={3} strokeLinecap="round" /><Path fill="#1b100a" d="M120 18h20c1 9-3 14-9 14s-11-5-11-14z" /><Path d="M125 21l3 5" stroke="#8ec5dd" strokeWidth={2.5} strokeLinecap="round" /></>}
    </Svg>
  );
}
