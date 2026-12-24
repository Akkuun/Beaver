import { Circle, G, Path, Rect } from 'react-native-svg';

/** Tête du castor, la même que le logo. */
export const BeaverHead = () => (
  <G><Circle cx={332} cy={330} r={62} fill="#3b2418" /><Circle cx={692} cy={330} r={62} fill="#3b2418" /><Path fill="#8a5a3a" d="M512 270c150 0 224 90 236 206 52 30 74 84 58 140-22 80-130 130-294 130s-272-50-294-130c-16-56 6-110 58-140 12-116 86-206 236-206z" />
    <Path fill="#f0c890" d="M512 520c120 0 214 34 214 96s-94 92-214 92-214-30-214-92 94-96 214-96z" /><Circle cx={410} cy={446} r={28} fill="#1b100a" /><Circle cx={614} cy={446} r={28} fill="#1b100a" /><Circle cx={419} cy={437} r={9} fill="#fff" /><Circle cx={623} cy={437} r={9} fill="#fff" />
    <Rect x={442} y={508} width={140} height={84} rx={42} fill="#3b2418" /><Path d="M512 590v52" stroke="#3b2418" strokeWidth={14} /><Path fill="#fff" d="M448 640h60v78q0 20-20 20h-20q-20 0-20-20zM516 640h60v78q0 20-20 20h-20q-20 0-20-20z" /></G>
);
