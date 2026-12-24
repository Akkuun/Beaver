import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { useApp } from './app-context';
import { BeaverHead } from './beaver-head';
import { type Animal, type Face as FaceT, FREE_FACES } from './lodge';

export const ANIMALS: Animal[] = [...FREE_FACES, 'owl', 'deer'];
export const FACE_COLORS = ['#cfe5df', '#f2c14e', '#f7cfd0', '#8ec5dd', '#d9c7ee', '#1d4a2c'];
const D = '#1b100a', eyes = (x: number, y: number, r = 4) => <><Circle cx={50 - x} cy={y} r={r} fill={D} /><Circle cx={50 + x} cy={y} r={r} fill={D} /><Circle cx={51.3 - x} cy={y - 1.3} r={r * 0.32} fill="#fff" /><Circle cx={51.3 + x} cy={y - 1.3} r={r * 0.32} fill="#fff" /></>;
const HEADS: Record<Animal, ReactNode> = {
  beaver: <G transform="translate(50 53) scale(0.118) translate(-512 -506)"><BeaverHead /></G>,
  otter: <><Circle cx={24} cy={36} r={7} fill="#5a4030" /><Circle cx={76} cy={36} r={7} fill="#5a4030" /><Path fill="#7d5c46" d="M50 22c22 0 32 14 32 32S68 82 50 82 18 72 18 54s10-32 32-32z" /><Path fill="#efdcc3" d="M50 50c6-6 24-4 25 9S64 79 50 79 24 72 25 59s19-15 25-9z" />{eyes(14, 45)}<Path fill="#3b2418" d="M43 52h14q3 0 2 3-3 7-9 7t-9-7q-1-3 2-3z" /><Path d="M50 62v5M50 67q-5 5-9 1M50 67q5 5 9 1M30 60l-13-3M30 65l-12 3M70 60l13-3M70 65l12 3" stroke="#3b2418" strokeWidth={2} fill="none" strokeLinecap="round" /></>,
  fox: <><Path fill="#c9551c" d="M18 16l22 14-18 20zM82 16L60 30l18 20z" /><Path fill="#3b2418" d="M23 23l10 7-8 9zM77 23l-10 7 8 9z" /><Path fill="#e27a2f" d="M50 26c20 0 34 12 34 28C78 70 62 84 50 86 38 84 22 70 16 54c0-16 14-28 34-28z" /><Path fill="#fff" d="M16 54c10-2 22 2 28 14l6 18C38 84 22 70 16 54zM84 54c-10-2-22 2-28 14l-6 18c12-2 28-16 34-32z" />{eyes(14, 50)}<Ellipse cx={50} cy={76} rx={7} ry={5.4} fill={D} /></>,
  hedgehog: <><Path fill="#5f4634" d="M50 12l7 8 9-6 3 10 11-2-1 11 10 2-5 10 8 7-8 7 5 10-10 3H21l-10-3 5-10-8-7 8-7-5-10 10-2-1-11 11 2 3-10 9 6z" /><Path fill="#8a6a50" d="M50 24l5 6 7-4 2 8 8-1v9l7 3-5 9H26l-5-9 7-3v-9l8 1 2-8 7 4z" /><Path fill="#f0d6b0" d="M50 42c18-6 30 4 30 18S66 86 50 86 20 74 20 60s12-24 30-18z" />{eyes(13, 58)}<Circle cx={50} cy={69} r={6} fill={D} /><Path d="M42 77q8 6 16 0" stroke="#5f4634" strokeWidth={2.4} fill="none" strokeLinecap="round" /></>,
  duck: <><Path fill="#fff" d="M27 74h46l5 26H22z" /><Path fill="#1f7a55" d="M50 16c20 0 29 14 29 31S70 80 50 80 21 64 21 47s9-31 29-31z" /><Path fill="#2f9a6c" d="M50 16c12 0 19 5 23 12-8-4-14-5-23-5s-15 1-23 5c4-7 11-12 23-12z" />{eyes(15, 42)}<Path fill="#f2a72e" d="M50 48c6 0 8 5 13 7 9 4 12 6 11 10-2 6-14 8-24 8s-22-2-24-8c-1-4 2-6 11-10 5-2 7-7 13-7z" /><Path d="M28 65q22 7 44 0" stroke="#b8721a" strokeWidth={2.4} fill="none" strokeLinecap="round" /><Circle cx={45} cy={55} r={1.5} fill="#7a4a10" /><Circle cx={55} cy={55} r={1.5} fill="#7a4a10" /></>,
  frog: <><Circle cx={31} cy={30} r={14} fill="#5fa646" /><Circle cx={69} cy={30} r={14} fill="#5fa646" /><Path fill="#5fa646" d="M50 32c26 0 37 12 37 27S72 84 50 84 13 74 13 59s11-27 37-27z" /><Path fill="#cfe6a0" d="M50 64c14 0 24 3 24 9S62 84 50 84s-24-5-24-11 10-9 24-9z" /><Circle cx={31} cy={30} r={8.5} fill="#fff" /><Circle cx={69} cy={30} r={8.5} fill="#fff" />{eyes(19, 30, 5)}<Path d="M26 58q24 14 48 0" stroke="#2f5f24" strokeWidth={3} fill="none" strokeLinecap="round" /><Circle cx={22} cy={57} r={4} fill="#f09a8a" /><Circle cx={78} cy={57} r={4} fill="#f09a8a" /></>,
  owl: <><Path fill="#6d4a30" d="M20 14c10 2 18 6 30 6s20-4 30-6c-2 10 3 18 3 36 0 24-14 38-33 38S17 74 17 50c0-18 5-26 3-36z" /><Path fill="#a67c52" d="M50 58c14 0 22 6 22 16-5 9-13 14-22 14s-17-5-22-14c0-10 8-16 22-16z" /><Circle cx={35} cy={45} r={15} fill="#f0dcb8" /><Circle cx={65} cy={45} r={15} fill="#f0dcb8" /><Circle cx={35} cy={45} r={9} fill="#f2a72e" /><Circle cx={65} cy={45} r={9} fill="#f2a72e" />{eyes(15, 45, 5)}<Path fill="#e08a1e" d="M50 50l6 7-6 10-6-10z" /><Path d="M40 74l4 4 4-4M52 74l4 4 4-4" stroke="#6d4a30" strokeWidth={2.4} fill="none" strokeLinecap="round" /></>,
  deer: <><Path d="M37 32C32 24 28 18 28 8M31 21l-11-5M29 14l7-5M63 32c5-8 9-14 9-24M69 21l11-5M71 14l-7-5" stroke="#6d4a30" strokeWidth={4.5} fill="none" strokeLinecap="round" /><Path fill="#a86b3c" d="M34 40C26 32 14 32 9 37c4 9 14 13 25 11zM66 40c8-8 20-8 25-3-4 9-14 13-25 11z" /><Path fill="#c48a56" d="M50 28c15 0 22 10 21 23-1 9-6 14-7 23-1 9-7 14-14 14s-13-5-14-14c-1-9-6-14-7-23-1-13 6-23 21-23z" /><Path fill="#f3e2c6" d="M50 64c9 0 14 5 14 11-1 8-7 13-14 13s-13-5-14-13c0-6 5-11 14-11z" />{eyes(13, 50)}<Ellipse cx={50} cy={72} rx={7} ry={5} fill={D} /><Circle cx={45} cy={36} r={2} fill="#f3e2c6" /><Circle cx={55} cy={36} r={2} fill="#f3e2c6" /><Circle cx={50} cy={41} r={2} fill="#f3e2c6" /></>,
};
export function Face({ face: { animal, color }, size = 32, label }: { face: FaceT; size?: number; label?: string }) {
  return <View accessible={!!label} accessibilityLabel={label} aria-hidden={!label} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: color }}><Svg width={size} height={size} viewBox="0 0 100 100"><G transform="translate(50 52) scale(0.86) translate(-50 -50)">{HEADS[animal] ?? HEADS.beaver}</G></Svg></View>;
}
/** L'icône d'une personne. Sans choix, la première du couple est un castor, l'autre une loutre. */
export function useFace() {
  const { owned, couple } = useApp();
  return (uid: string): FaceT => owned.faces?.[uid] ?? (couple.members[0] === uid ? { animal: 'beaver', color: FACE_COLORS[0] } : { animal: 'otter', color: FACE_COLORS[2] });
}
/** `ring` : un liseré blanc, pour se détacher du ciel. */
export function FaceOf({ uid, size = 32, ring }: { uid: string; size?: number; ring?: boolean }) {
  const face = <Face face={useFace()(uid)} size={size} />;
  return ring ? <View style={{ padding: 2, borderRadius: size, backgroundColor: '#fff' }}>{face}</View> : face;
}
