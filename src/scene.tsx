import { type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { AppContext } from './app-context';
import { Hut, HUT_W } from './hut';
import { type ItemId, lodge } from './lodge';
import { landOf, NIGHT, type Phase, phaseOf, type Season, seasonOf, sunAt } from './sky';
import { type Land as Colors, mix, type Palette, SkyContext, useTheme } from './theme';
import { Icon, T } from './ui';

// Les dessins sont fixes ; seuls leurs calques bougent (déplacement, rotation, opacité). C'est ce qui garde l'animation fluide.
export { NIGHT };
export const SCENE_H = 240, HUT_X = 128;
/** Styles d'animation de Reanimated, que les types de React Native ne connaissent pas. */
export const css = (s: object) => s as ViewStyle;
const loop = (from: object, to: object, seconds: number, delay = 0, alternate = true) => css({ animationName: { from, to }, animationDuration: `${seconds}s`, animationDelay: `${delay}s`, animationIterationCount: 'infinite', animationDirection: alternate ? 'alternate' : 'normal', animationTimingFunction: alternate ? 'ease-in-out' : 'linear' });

/** L'heure, relue toutes les cinq minutes et au retour dans l'app. */
export function useNow() {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const go = () => set(new Date()), h = setInterval(go, 300000), s = AppState.addEventListener('change', x => { if (x === 'active') go(); });
    return () => { clearInterval(h); s.remove(); };
  }, []);
  return now;
}
export type Look = { colors: Colors; phase: Phase; season: Season; sun: number; night: boolean; ink: string };
/** Le ciel du moment. `night` : le mois est réglé, la grande nuit remplace l'heure réelle. */
export function useLook(night = false, month?: string): Look {
  const t = useTheme(), now = useNow(), app = useContext(AppContext), phase = phaseOf(now), season = seasonOf(month ?? app?.month ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const colors = useMemo(() => landOf(t.scene, phase, season, mix), [t, phase, season]);
  return { colors, phase, season, sun: sunAt(now), night, ink: night || phase === 'night' ? '#ffffff' : t.deep };
}
/** Points, niveau et objets de la hutte du couple. */
export function useLodge() {
  const { months, ours, owned } = useContext(AppContext)!, now = useNow();
  return useMemo(() => ({ ...lodge(months, ours, owned, now), shown: (Object.keys(owned) as ItemId[]).filter(k => owned[k]) }), [months, ours, owned, now]);
}

/** Calque qui défile plus ou moins vite que les autres quand on change de mois. */
function Depth({ off, by, children }: { off: SharedValue<number>; by: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: off.value * by }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

function Fir({ x, h, color, i, still, snow }: { x: number; h: number; color: string; i: number; still: boolean; snow?: boolean }) {
  const w = h * 0.42;
  return (
    <Animated.View style={[{ position: 'absolute', bottom: 0, left: x - w / 2, width: w, height: h, transformOrigin: '50% 100%' }, !still && loop({ transform: [{ rotate: '-1.3deg' }] }, { transform: [{ rotate: '1.5deg' }] }, 4 + (i % 4) * 0.9, -i * 1.3)]}>
      <Svg width={w} height={h} viewBox="0 0 42 100"><Path fill={color} d="M21 0C29 30 35 65 42 100H0C7 65 13 30 21 0z" />{snow && <Path fill="#f4f9fa" d="M21 0C25 15 28 27 32 41c-4 4-6-3-10 1s-7-4-12 0C14 27 17 15 21 0z" />}</Svg>
    </Animated.View>
  );
}

function Land({ c, w, k, off, still, sky, snow }: { snow?: boolean; c: Colors; w: number; k: number; off: SharedValue<number>; still: boolean; sky?: ReactNode }) {
  // Sur un écran large, un second bosquet comble le milieu.
  const mid = [[0.38, 46], [0.46, 62], [0.53, 50], [0.61, 70], [0.68, 52]].map(([x, h]) => [x * w, h * k]);
  const near = [[w - 98, 82], [w - 68, 112], [w - 38, 92], [w - 8, 124], [8, 64], [-10, 90], ...(w > 560 ? [[w - 190, 70], [w - 160, 96], [w - 128, 78]] : [])].map(([x, h]) => [x, h * k]);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.sky }]}>
      {sky}
      <Depth off={off} by={50}><Svg style={{ position: 'absolute', bottom: 0, left: -60 }} width={w + 120} height={100 * k} viewBox="0 0 510 100" preserveAspectRatio="none"><Path fill={c.far} d="M0 100V78C20 74 40 66 60 60C130 20 190 28 250 58S380 6 450 28S490 34 510 30V100z" /></Svg></Depth>
      {[[146, 150, 26, 0], [172, 210, 38, -19]].map(([top, size, s, d]) => <Animated.View key={top} style={[{ position: 'absolute', top: top * k, left: 0, width: size, height: 26 * k, borderRadius: 13, backgroundColor: '#fff', opacity: c === NIGHT ? 0.07 : 0.36 }, still ? { transform: [{ translateX: top }] } : loop({ transform: [{ translateX: -230 }] }, { transform: [{ translateX: w + 60 }] }, (s * w) / 390, d, false)]} />)}
      <Depth off={off} by={150}>{mid.map(([x, h], i) => <Fir key={i} x={x} h={h} color={c.mid} i={i} still={still} snow={snow} />)}</Depth>
      <Depth off={off} by={300}>{near.map(([x, h], i) => <Fir key={i} x={x} h={h} color={c.fir} i={i + 3} still={still} snow={snow} />)}</Depth>
    </View>
  );
}

const SUNK = 12; // hauteur du castor cachée sous l'eau
const Castor = () => (
  <Svg width={96} height={38} viewBox="0 0 160 64">
    <Path fill="#3b2418" d="M40 47C28 47 12 42 3 33c12-5 28-2 40 7z" /><Path fill="#5f3b26" d="M30 48C42 24 78 16 100 30c3-15 20-22 32-13 9 3 15 9 13 16-2 6-9 8-17 9l-6 6z" /><Path fill="#8a5a3a" d="M52 48c16-9 44-10 70 0z" />
    <Circle cx={111} cy={16} r={5.5} fill="#3b2418" /><Circle cx={129} cy={24} r={2.4} fill="#fff" /><Circle cx={129.6} cy={24} r={1.7} fill="#1b100a" /><Ellipse cx={144} cy={28} rx={3.6} ry={3} fill="#1b100a" /><Path d="M118 43L157 32" stroke="#c17c40" strokeWidth={6} strokeLinecap="round" />
  </Svg>
);
const Stars = ({ w }: { w: number }) => <Svg width={w} height={SCENE_H}>{[[0.06, 150], [0.15, 138], [0.57, 142], [0.74, 150], [0.86, 120], [0.77, 176], [0.97, 98], [0.42, 122]].map(([x, y]) => <Circle key={x} cx={x * w} cy={y} r={1.7} fill="#f6ecd0" />)}</Svg>;

const Moon = () => <Svg width={44} height={44} viewBox="232 144 44 44"><Path fill="#f6ecd0" d="M254 146a20 20 0 1 0 20 25a17 17 0 0 1-20-25z" /></Svg>;
/** Le soleil monte puis redescend au fil de la journée, dans la moitié droite pour ne pas gêner le texte. */
const Sun = ({ w, k, at, phase }: { w: number; k: number; at: number; phase: Phase }) => <View style={{ position: 'absolute', left: w * (0.58 + at * 0.27), top: k * (66 + 100 * (2 * at - 1) ** 2), width: 46 * k, height: 46 * k, borderRadius: 23, backgroundColor: phase === 'day' ? '#fff6da' : phase === 'dusk' ? '#ffdf9e' : '#fff0cf' }} />;
/** Neige, pétales, feuilles ou lucioles selon la saison. */
function Drift({ w, season, dark }: { w: number; season: Season; dark: boolean }) {
  if (season === 'summer') return dark ? <>{[[0.5, 196, 0], [0.58, 212, 1.1], [0.66, 188, 0.5], [0.74, 206, 1.7], [0.44, 215, 0.8]].map(([x, y, d]) => <Animated.View key={x} style={[{ position: 'absolute', left: x * w, top: y, width: 5, height: 5, borderRadius: 3, backgroundColor: '#ffe88a' }, loop({ opacity: 0.1, transform: [{ translateY: 5 }] }, { opacity: 1, transform: [{ translateY: -7 }] }, 1.9, -d)]} />)}</> : null;
  const n = season === 'winter' ? 14 : 7, color = season === 'winter' ? ['#ffffff'] : season === 'spring' ? ['#ffc2d4', '#ffffff'] : ['#d9792b', '#b8502a', '#e8a53a'];
  return <>{Array.from({ length: n }, (_, i) => {
    const size = season === 'winter' ? 3 + (i % 3) * 1.4 : 6, x = ((i * 0.618) % 1) * w, s = (season === 'winter' ? 8 : 11) + (i % 4) * 1.7, wind = season === 'winter' ? 22 : 60;
    return <Animated.View key={i} style={[{ position: 'absolute', left: x, top: 0, width: size, height: season === 'winter' ? size : 4, borderRadius: 3, opacity: 0.85, backgroundColor: color[i % color.length] }, loop({ transform: [{ translateX: 0 }, { translateY: -10 }, { rotate: '0deg' }] }, { transform: [{ translateX: wind }, { translateY: SCENE_H + 6 }, { rotate: season === 'winter' ? '0deg' : '300deg' }] }, s, -i * 1.37, false)]} />;
  })}</>;
}

/** Le paysage. Le jour et la nuit sont superposés : on passe de l'un à l'autre en fondu, bref (`quick`) quand on change de mois. */
export function Scene({ w, h = SCENE_H, beaver = true, hut, look, night, quick, off, still }: { w: number; h?: number; beaver?: boolean; hut?: { level: number; shown: ItemId[] }; look: Look; night: boolean; quick: boolean; off: SharedValue<number>; still: boolean }) {
  const ease = (property: string | string[], s: number, delay = 0) => (still ? {} : css({ transitionProperty: property, transitionDuration: `${quick ? 0.15 : s}s`, transitionDelay: `${night && !quick ? delay : 0}s`, transitionTimingFunction: 'ease-out' }));
  const fill = StyleSheet.absoluteFill, k = h / SCENE_H, { colors, phase, season } = look, dark = phase === 'night', snow = season === 'winter';
  const swim = still ? { left: w * 0.36 } : css({ animationName: { '0%': { transform: [{ translateX: -110 }] }, '70%': { transform: [{ translateX: w + 20 }] }, '100%': { transform: [{ translateX: w + 20 }] } }, animationDuration: `${(24 * w) / 390}s`, animationDelay: '-6s', animationIterationCount: 'infinite', animationTimingFunction: 'linear' });
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: h + 26 }}>
      <View style={{ height: h, overflow: 'hidden' }}>
        <Land c={colors} w={w} k={k} off={off} still={still || night} snow={snow} sky={dark ? <View style={{ position: 'absolute', left: w * 0.8, top: 64 * k }}><Moon /></View> : <Sun w={w} k={k} at={look.sun} phase={phase} />} />
        <Animated.View style={[fill, { opacity: night ? 1 : 0 }, ease('opacity', 1.4)]}>
          <Land c={NIGHT} w={w} k={k} off={off} still={still || !night} snow={snow} sky={<>
            <Animated.View style={[fill, night && !still && loop({ opacity: 0.35 }, { opacity: 1 }, 2.6)]}><Stars w={w} /></Animated.View>
            <Animated.View style={[{ position: 'absolute', left: w * 0.6, top: 144 * k, transform: [{ translateY: night ? 0 : 70 }] }, ease('transform', 1.8, 0.2)]}><Moon /></Animated.View>
          </>} />
        </Animated.View>
        {hut && <Depth off={off} by={300}><Animated.View style={[{ position: 'absolute', left: HUT_X - (HUT_W * 116) / 260, bottom: -2, transformOrigin: '44.6% 100%', transform: [{ scale: night ? 0.86 : 0.6 }] }, ease('transform', 0.6, 0.35)]}><Hut level={hut.level} items={hut.shown} lit={night || dark || phase === 'dusk'} snow={snow} /></Animated.View></Depth>}
        {beaver && !night && <Animated.View style={[{ position: 'absolute', bottom: -SUNK, left: 0 }, swim]}>
          <Animated.View style={!still && loop({ transform: [{ translateY: -1 }, { rotate: '-1deg' }] }, { transform: [{ translateY: 2 }, { rotate: '1.5deg' }] }, 1.6)}><Castor /></Animated.View>
        </Animated.View>}
      </View>
      {hut && !still && <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: h, overflow: 'hidden' }}><Drift w={w} season={season} dark={dark || night || phase === 'dusk'} /></View>}
      <View style={{ height: 4, backgroundColor: night ? NIGHT.line : colors.line }} />
      {beaver && !night && <Animated.View style={[{ position: 'absolute', top: h + 7, left: 0 }, swim]}>
        <View style={{ marginLeft: 10, width: 74, height: 3, borderRadius: 2, backgroundColor: colors.line }} /><View style={{ marginLeft: -14, marginTop: 4, width: 44, height: 3, borderRadius: 2, backgroundColor: colors.line, opacity: 0.6 }} />
      </Animated.View>}
      {[[0.14, 36, 9, 12], [0.6, 52, 7, 16]].map(([x, size, s, top]) => <Animated.View key={x} style={[{ position: 'absolute', top: h + top, left: x * w, width: size, height: 3, borderRadius: 2, backgroundColor: night ? NIGHT.line : colors.line }, !still && loop({ transform: [{ translateX: -26 }] }, { transform: [{ translateX: 30 }] }, s)]} />)}
      {hut && night && [[64, 11, 0], [40, 22, -1]].map(([size, top, d]) => <Animated.View key={size} style={[{ position: 'absolute', top: h + top, left: HUT_X - size / 2, width: size, height: 4, borderRadius: 2, backgroundColor: '#ffcf7a' }, !still && loop({ transform: [{ scaleX: 0.7 }] }, { transform: [{ scaleX: 1.15 }] }, 2.4, d)]} />)}
    </View>
  );
}

const OAK = ['#c17c40', '#9a5b2a', '#f0c890', '#fff'], BIRCH = ['#f1ede2', '#cfc8b8', '#dcc09a', '#3d3a33'], LOG_H = 34;
/** `enter` : arrive par la gauche. `fall` : tombe à l'eau. `fly` : part vers la hutte, `rise` pixels plus haut. */
export type LogMove = { k: 'enter'; i: number } | { k: 'fall' } | { k: 'fly'; i: number; rise: number } | null;
export function Log({ width, birch, icon, move, still }: { width: number; birch: boolean; icon: string; move: LogMove; still: boolean }) {
  const w = Math.round(width), h = LOG_H, r = h / 2, rx = 11, [bark, dark, wood, ink] = birch ? BIRCH : OAK;
  const once = (animationName: object, animationDuration: string, animationDelay: string, animationTimingFunction = 'ease-in-out') => css({ animationName, animationDuration, animationDelay, animationTimingFunction, animationFillMode: 'both' });
  const none = [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }, { scale: 1 }];
  const at = (x: number, y: number, deg: number, scale = 1) => [{ translateX: x }, { translateY: y }, { rotate: `${deg}deg` }, { scale }];
  let act: ViewStyle | false = false;
  if (!still && move?.k === 'enter') act = once({ '0%': { transform: at(-w - 40, 0, 0) }, '80%': { transform: at(7, 0, 0) }, '100%': { transform: none } }, '750ms', `${move.i * 80}ms`, 'ease-out');
  if (!still && move?.k === 'fall') act = once({ '0%': { transform: at(110, -480, -55), animationTimingFunction: 'ease-in' }, '55%': { transform: at(0, 10, 9), animationTimingFunction: 'ease-out' }, '75%': { transform: at(0, -7, -5) }, '100%': { transform: none } }, '1150ms', '250ms');
  if (!still && move?.k === 'fly') { const dx = HUT_X - 20 - w / 2, turn = (move.i % 2 ? -1 : 1) * (24 + move.i * 7); act = once({ '0%': { transform: none, opacity: 1 }, '60%': { transform: at(dx / 2, -move.rise - 46, turn * 0.6), opacity: 1 }, '100%': { transform: at(dx, -move.rise, turn, 0.45), opacity: 0 } }, '900ms', `${Math.min(move.i, 6) * 60}ms`); }
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: w, height: h }}>
      <Animated.View key={move?.k ?? 'none'} style={act}>
        <Animated.View style={!still && loop({ transform: [{ translateY: -1.5 }] }, { transform: [{ translateY: 1.5 }, { rotate: '0.5deg' }] }, 3.4, -(w % 34) / 10)}>
          <Svg width={w} height={h}>
            <Rect width={w} height={h} rx={r} fill={bark} /><Path fill={dark} d={`M.8 ${h * 0.64}H${w - rx}V${h}H${r}A${r} ${r} 0 0 1 .8 ${h * 0.64}z`} />
            {w > 100 && <Path d={`M46 ${h * 0.32}h${(w - 80) * 0.4}M${w * 0.66} ${h * 0.46}h${w * 0.11}`} stroke={birch ? '#4a4a42' : dark} strokeWidth={2} strokeLinecap="round" />}
            <Ellipse cx={w - rx} cy={r} rx={rx} ry={r} fill={wood} /><Ellipse cx={w - rx} cy={r} rx={5.6} ry={9.5} fill="none" stroke={dark} strokeWidth={1.6} />
          </Svg>
          <View style={{ position: 'absolute', left: 11, top: (h - 19) / 2 }}><Icon name={icon} size={19} color={ink} /></View>
        </Animated.View>
      </Animated.View>
      {move?.k === 'fall' && !still && [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => <Animated.View key={i} style={[{ position: 'absolute', left: w / 2, top: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: '#bfe3e3', opacity: 0 }, once({ '0%': { transform: at(0, 0, 0), opacity: 0 }, '5%': { transform: at(0, 0, 0), opacity: 1 }, '45%': { transform: at(i * 11, -44 - (Math.abs(i) % 3) * 18, 0), opacity: 1 }, '100%': { transform: at(i * 19, 16, 0, 0.4), opacity: 0 } }, '680ms', '870ms', 'ease-out')]} />)}
    </View>
  );
}

/** Couleur de la zone de l'heure et de la batterie, pour que le ciel aille jusqu'en haut de l'écran. */
export function useSky(on: boolean, look: Look) {
  const set = useContext(SkyContext), bg = look.night ? NIGHT.sky : look.colors.sky, light = look.night || look.phase === 'night';
  useEffect(() => { set(on ? { bg, light } : null); }, [on, bg, light, set]);
  useEffect(() => () => set(null), [set]);
}

/** Paysage en tête de page, avec son texte par-dessus. */
export function Banner({ h = 176, night = false, beaver = false, children }: { h?: number; night?: boolean; beaver?: boolean; children: ReactNode }) {
  const look = useLook(night), still = useReducedMotion(), off = useSharedValue(0), [w, setW] = useState(390), wide = !!useContext(AppContext)?.wide;
  useSky(!wide, look);
  return (
    <View onLayout={e => setW(Math.round(e.nativeEvent.layout.width))} style={{ minHeight: h + 20, overflow: 'hidden', backgroundColor: night ? NIGHT.water : look.colors.water }}>
      <Scene w={w} h={h} beaver={beaver} look={look} night={night} quick off={off} still={still} />
      <View style={{ width: '100%', maxWidth: 620, alignSelf: 'center' }}>{children}</View>
    </View>
  );
}

type Piece = { size: number; kind: 'oak' | 'birch' | 'wood' | 'empty' };
/** Un rondin scié en morceaux, chacun proportionnel à `size`. */
export function CutLog({ parts, h = 40 }: { parts: Piece[]; h?: number }) {
  const t = useTheme(), list = parts.filter(p => p.size > 0), colors = { oak: OAK, birch: BIRCH, wood: ['#f0c890', '#d9a866', '#fbe6c3'], empty: [t.bg, t.bg, t.bg] };
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 4, height: h }}>
      {list.map((p, i) => {
        const [bark, dark, wood] = colors[p.kind], last = i === list.length - 1, left = i ? 3 : h / 2, right = last ? h / 2 : 3;
        return (
          <View key={i} style={{ flexGrow: p.size, flexBasis: 0, minWidth: last ? h * 0.8 : 14, overflow: 'hidden', backgroundColor: bark, borderTopLeftRadius: left, borderBottomLeftRadius: left, borderTopRightRadius: right, borderBottomRightRadius: right, borderWidth: p.kind === 'empty' ? 1.5 : 0, borderStyle: 'dashed', borderColor: '#9a5b2a' }}>
            {p.kind !== 'empty' && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h * 0.36, backgroundColor: dark }} />}
            {last && p.kind !== 'empty' && <Svg style={{ position: 'absolute', right: 0, top: 0 }} width={h * 0.66} height={h} viewBox="0 0 26 40"><Ellipse cx={13} cy={20} rx={13} ry={20} fill={wood} /><Ellipse cx={13} cy={20} rx={6.6} ry={11} fill="none" stroke={dark} strokeWidth={1.8} /></Svg>}
          </View>
        );
      })}
    </View>
  );
}
/** Aperçu d'une palette : son paysage dans un rond. */
export function Sample({ p, size = 54 }: { p: Palette; size?: number }) {
  const c = p.scene;
  return <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}><Svg width={size} height={size} viewBox="0 0 54 54"><Rect width={54} height={54} fill={c.sky} /><Path fill={c.far} d="M0 32C12 18 24 22 32 28S46 20 54 22V40H0z" /><Path fill={c.mid} d="M16 18l7 20H9z" /><Path fill={c.fir} d="M36 10l10 28H26z" /><Rect y={37} width={54} height={17} fill={c.water} /></Svg></View>;
}
/** Le code du couple, gravé sur un rondin. */
export const CodeLog = ({ code }: { code: string }) => <View><CutLog h={84} parts={[{ size: 1, kind: 'oak' }]} /><View style={{ position: 'absolute', left: 22, right: 62, top: 0, bottom: 0, justifyContent: 'center' }}><T k="big" color="#fff" lines={1} fit style={{ letterSpacing: 3, fontSize: 36 }}>{code}</T></View></View>;
