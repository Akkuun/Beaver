import { memo, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, type SharedValue, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { AppContext, LiveContext } from './app-context';
import { useMoving } from './hold';
import { Castor, Hut, HUT_W } from './hut';
import { useL } from './lang';
import { type ItemId, ITEMS, lodge, monthsOf, type Project, reachedPart } from './lodge';
import { HORIZONS, monthNumber, place, PLACE_BOX, type Shade } from './places';
import { SCENERY, STAMPS } from './scenery';
import { landOf, NIGHT, type Phase, phaseOf, type Season, seasonOf, sunAt } from './sky';
import { FONT, type Land as Colors, mix, type Palette, SkyContext, useTheme } from './theme';
import { Icon, T } from './ui';

// Les dessins sont fixes ; seuls leurs calques bougent (déplacement, rotation, opacité). C'est ce qui garde l'animation fluide.
export { NIGHT };
export const SCENE_H = 240, HUT_X = 128;
/** Styles d'animation de Reanimated, que les types de React Native ne connaissent pas. */
export const css = (s: object) => s as ViewStyle;
const loop = (from: object, to: object, seconds: number, delay = 0, alternate = true) => css({ animationName: { from, to }, animationDuration: `${seconds}s`, animationDelay: `${delay}s`, animationIterationCount: 'infinite', animationDirection: alternate ? 'alternate' : 'normal', animationTimingFunction: alternate ? 'ease-in-out' : 'linear' });

/** Un calque qui bouge en boucle. Il se met en pause seul, sans redessiner ce qui l'entoure. */
function Loop({ style, move, children }: { style?: ViewStyle; move: ViewStyle | false; children?: ReactNode }) {
  const go = useMoving();
  return <Animated.View style={[style, move, move && (go ? RUNS : PAUSED)]}>{children}</Animated.View>;
}
// Les deux états sont écrits : retirer « paused » ne suffit pas à relancer l'animation.
const PAUSED = css({ animationPlayState: 'paused' }), RUNS = css({ animationPlayState: 'running' });

/** L'heure, relue toutes les cinq minutes et au retour dans l'app. */
export function useNow() {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const go = () => set(new Date()), h = setInterval(go, 300000), s = AppState.addEventListener('change', x => { if (x === 'active') go(); });
    return () => { clearInterval(h); s.remove(); };
  }, []);
  return now;
}
export type Look = { colors: Colors; lands: Record<Season, Colors>; month: string; phase: Phase; season: Season; sun: number; night: boolean; ink: string };
/** Le ciel du moment. `night` : le mois est réglé, la grande nuit remplace l'heure réelle. */
export function useLook(night = false, month?: string): Look {
  const t = useTheme(), now = useNow(), app = useContext(AppContext), phase = phaseOf(now), at = month ?? app?.month ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, season = seasonOf(at);
  const lands = useMemo(() => Object.fromEntries((['winter', 'spring', 'summer', 'autumn'] as const).map(x => [x, landOf(t.scene, phase, x, mix)])) as Record<Season, Colors>, [t, phase]);
  const sky = phase === 'day' ? mix(t.scene.sky, place(monthNumber(at), 'day').sky, 0.5) : lands[season].sky;
  return { colors: { ...lands[season], sky }, lands, month: at, phase, season, sun: sunAt(now), night, ink: night || phase === 'night' ? '#ffffff' : t.deep };
}
/** Points, niveau et objets de la hutte du couple. */
export function useLodge() {
  const { months, ours, owned } = useContext(AppContext)!, now = useNow();
  return useMemo(() => {
    const l = lodge(months, ours, owned, now), of = (...kinds: string[]) => ITEMS.filter(i => kinds.includes(i.kind) && owned[i.id]).map((i): ItemId => i.id);
    return { ...l, worn: of('wear'), shown: [...of('hut', 'season'), ...(l.full && owned.statue !== false ? ['statue' as const] : [])] };
  }, [months, ours, owned, now]);
}

// Le paysage est une longue rive : chaque mois y a sa place, avec les arbres de sa saison. Changer de mois, c'est avancer le long de la rive.
export const monthIndex = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
const monthAt = (i: number) => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
const GAP = 60, HORIZON = 430; // eau libre entre deux étapes, et largeur d'un horizon
const TRIP = 850, LONG = 1200, STROLL = 56; // durées : changer de mois (ms), puis un aller-retour du castor le long du mois (s)
/** Position le long du mois, de 0 (la hutte) à 1 (dernier horizon), pour `p` de 0 à 1. */
const wayAt = (p: number) => { 'worklet'; const u = p < 0.46 ? p / 0.46 : p < 0.5 ? 1 : p < 0.96 ? 1 - (p - 0.5) / 0.46 : 0; return (1 - Math.cos(Math.PI * u)) / 2; };
/** 1 : le castor regarde à droite. -1 : à gauche. Entre les deux, il se retourne. */
const sideAt = (p: number) => { 'worklet'; return p < 0.46 ? 1 : p < 0.5 ? Math.cos((Math.PI * (p - 0.46)) / 0.04) : p < 0.96 ? -1 : -Math.cos((Math.PI * (p - 0.96)) / 0.04); };
export type Travel = { pos: SharedValue<number>; way: SharedValue<number>; side: SharedValue<number>; long: boolean; base: number; rest: number; from: number; until: number; stride: (w: number, k?: number) => number; to: (index: number, force?: boolean) => void; pause: (on: boolean) => void };
/** `walks` : la vue suit le castor le long des horizons du mois. Faux, elle rentre à la hutte. Absent : décor simple, sans promenade. */
export function useTravel(month: string, walks?: boolean): Travel {
  const live = useContext(LiveContext), roam = walks && live, long = walks !== undefined, trip = long ? LONG : TRIP;
  const at = monthIndex(month), still = useReducedMotion(), [base] = useState(at), pos = useSharedValue(0), goal = useRef(at), [rest, setRest] = useState(at);
  const clock = useSharedValue(0), gain = useSharedValue(0), turn = useSharedValue(0), free = useRef(false), walking = useRef(false), held = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const way = useDerivedValue(() => wayAt(clock.value % 1) * gain.value), side = useDerivedValue(() => sideAt(clock.value % 1) * (1 - Math.abs(turn.value)) + turn.value);
  free.current = !!roam && !still;
  const stride = () => { if (free.current && walking.current && !held.current) scheduleOnUI(() => { 'worklet'; clock.value = withTiming(clock.value + 500, { duration: 500 * STROLL * 1000, easing: Easing.linear }); }); };
  /** Fige la promenade pendant un défilement, puis la reprend au même endroit. */
  const pause = (on: boolean) => { if (held.current === on) return; held.current = on; if (on) cancelAnimation(clock); else stride(); };
  const leave = (after: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      turn.value = withTiming(0, { duration: 400 });
      if (!free.current) return;
      clock.value = 0; gain.value = 1; walking.current = true;
      stride();
    }, after);
  };
  const to = (index: number, force = false) => {
    if (goal.current === index && !force) return; // déjà en route : ne pas relancer l'élan
    const dir = index < goal.current ? -1 : 1, move = { duration: trip, easing: Easing.out(Easing.cubic) }, moved = goal.current !== index;
    goal.current = index;
    pos.value = still ? index - base : withTiming(index - base, move);
    if (!long || still || !moved) return;
    gain.value = withTiming(0, move); turn.value = withTiming(dir, { duration: 200 }); leave(trip + 700); // les horizons du mois se dessinent juste avant
  };
  // Les étapes suivantes ne sont dessinées qu'une fois arrivé, pour ne rien charger pendant le mouvement.
  useEffect(() => { to(at); const h = setTimeout(() => setRest(at), trip + 60); return () => clearTimeout(h); }, [at]);
  useEffect(() => {
    if (!long || still) return;
    if (roam) leave(1600); else { walking.current = false; clearTimeout(timer.current); turn.value = withTiming(way.value > 0.02 ? -1 : 0, { duration: 200 }); gain.value = withTiming(0, { duration: 850, easing: Easing.inOut(Easing.cubic) }, done => { if (done) cancelAnimation(clock); }); }
    return () => clearTimeout(timer.current);
  }, [roam, still]);
  const near = long ? 1 : 0; // un simple bandeau ne prépare pas les mois voisins
  return { pos, way, side, long, base, rest, from: Math.max(at - 4, Math.min(rest - near, at)), until: Math.min(at + 4, Math.max(rest + near, at)), stride: (w, k = 1) => w + GAP + (long ? (HORIZONS - 1) * HORIZON * k : 0), to, pause };
}
/** Calque d'une étape par mois, large de `by`, qui glisse de `walk` pendant la promenade : plus ils sont petits, plus il paraît loin. */
/** `live` : faux quand le calque est invisible, il ne suit alors pas la promenade. */
function Bank({ travel: { pos, way, base, from, until }, by, walk, touch, live = true, children }: { touch?: boolean; live?: boolean; travel: Travel; by: number; walk: number; children: (month: string, index: number) => ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -pos.value * by - (live ? way.value * walk : 0) }] }), [by, walk, live]);
  const events = touch ? 'box-none' : 'none';
  return <Animated.View pointerEvents={events} style={[StyleSheet.absoluteFill, style]}>{Array.from({ length: until - from + 1 }, (_, n) => from + n).map(i => <View key={i} pointerEvents={events} style={{ position: 'absolute', top: 0, bottom: 0, left: (i - base) * by, width: by }}>{children(monthAt(i), i)}</View>)}</Animated.View>;
}
const HILLS = 'M0 100V60C40 40 90 24 150 30S250 66 320 60S400 34 440 48S482 74 510 60V100z';
/** Collines sans fin : deux copies bout à bout. Celles d'hiver sont posées sur les autres, dans le même calque. */
function Hills({ travel: { pos, way, long }, w, h, color, snow, winter = false, live }: { travel: Travel; w: number; h: number; color: string; snow?: string; winter?: boolean; live: boolean }) {
  const wide = w + 120, style = useAnimatedStyle(() => { const x = (pos.value * w * (long ? 0.32 : 0.16) + (long && live ? way.value * h * 1.1 : 0) + 60) % wide; return { transform: [{ translateX: -(x < 0 ? x + wide : x) }] }; }, [w, h, long, live]);
  const draw = (fill: string) => <Svg width={wide * 2} height={h} viewBox="0 0 1020 100" preserveAspectRatio="none"><Path fill={fill} d={HILLS} /><Path fill={fill} d={HILLS} transform="translate(510 0)" /></Svg>;
  return <Animated.View style={[{ position: 'absolute', bottom: 0, left: 0, width: wide * 2, height: h }, style]}>{draw(color)}{snow && <Animated.View style={[StyleSheet.absoluteFill, { opacity: winter ? 1 : 0 }, css({ transitionProperty: 'opacity', transitionDuration: '0.7s' })]}>{draw(snow)}</Animated.View>}</Animated.View>;
}

/** Un décor, en image prête à afficher (`npm run scenery`) : un seul élément au lieu d'une quinzaine de formes. */
const Art = memo(function Art({ id, k }: { id: string; k: number }) {
  const art = SCENERY[id];
  if (!art) return null;
  const [source, x, y, w, h] = art;
  return <View style={{ width: PLACE_BOX.w * k, height: PLACE_BOX.h * k }}><Image source={source} fadeDuration={0} resizeMode="stretch" style={{ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k }} /></View>;
});
/** Un voile de ciel derrière le montant : les grands décors s'y estompent quand ils passent dessous. */
const Haze = memo(function Haze({ w, k, color }: { w: number; k: number; color: string }) {
  const width = Math.min(w, 460), id = `haze${color.replace(/\W/g, '')}`; // un nom par couleur : le jour et la nuit sont superposés
  return <Svg style={{ position: 'absolute', left: 0, top: 0 }} width={width} height={170 * k} viewBox="0 0 100 100" preserveAspectRatio="none"><Defs><RadialGradient id={id} cx="26" cy="46" rx="56" ry="52" gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={color} stopOpacity={0.94} /><Stop offset="0.62" stopColor={color} stopOpacity={0.8} /><Stop offset="1" stopColor={color} stopOpacity={0} /></RadialGradient></Defs><Rect width={100} height={100} fill={`url(#${id})`} /></Svg>;
});
function Land({ parts, look, dark, w, k, travel, sky, bare, still, live = true }: { live?: boolean; parts: boolean; still: boolean; look: Look; dark?: boolean; w: number; k: number; travel: Travel; sky?: ReactNode; bare?: boolean }) {
  const c = dark ? NIGHT : look.lands.summer, winter = !dark && look.season === 'winter', shade: Shade = dark ? 'night' : look.phase;
  // Le lieu est calé à droite : la hutte et le montant gardent la gauche.
  const at = { position: 'absolute', bottom: 0, left: w + (14 - 430 + PLACE_BOX.x) * k } as const;
  const by = travel.stride(w, k), walk = by - w - GAP, far = travel.long ? 0.72 : (w * 0.6) / (w + GAP);
  // Seuls les horizons qu'on peut traverser sont dessinés : ceux du mois, et ceux du mois d'avant.
  const row = (m: string, i: number, f: number, layer: 'mid' | 'near') => Array.from({ length: travel.long && parts && (i === travel.rest || i === travel.rest - 1) ? HORIZONS : 1 }, (_, j) => <View key={j} style={[at, { left: at.left + j * HORIZON * k * f }]}><Art k={k} id={`m${monthNumber(m)}_${shade}_${j}_${layer}`} /></View>);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: dark ? NIGHT.sky : look.colors.sky }, css({ transitionProperty: 'backgroundColor', transitionDuration: '0.5s' })]} />
      {sky}
      <Hills travel={travel} w={w} h={100 * k} color={c.far} snow={dark ? undefined : look.lands.winter.far} winter={winter} live={live} />
      {[[146, 150, 26, 0], [172, 210, 38, -19]].map(([top, size, s, d]) => <Cloud key={top} top={top * k} size={size} h={26 * k} w={w} s={s} d={d} still={still} faint={dark || look.phase === 'night'} />)}
      <Bank live={live} travel={travel} by={by * far} walk={walk * far}>{(m, i) => row(m, i, far, 'mid')}</Bank>
      {!bare && <Bank live={live} travel={travel} by={by} walk={walk}>{(m, i) => row(m, i, 1, 'near')}</Bank>}
      {travel.long && <Haze w={w} k={k} color={dark ? NIGHT.sky : look.colors.sky} />}
    </View>
  );
}
function Cloud({ top, size, h, w, s, d, still, faint }: { top: number; size: number; h: number; w: number; s: number; d: number; still: boolean; faint: boolean }) {
  return <Loop style={{ position: 'absolute', top, left: 0, width: size, height: h, borderRadius: 13, backgroundColor: '#fff', opacity: faint ? 0.07 : 0.36 }} move={still ? { transform: [{ translateX: top }] } : loop({ transform: [{ translateX: -230 }] }, { transform: [{ translateX: w + 60 }] }, (s * w) / 390, d, false)} />;
}
const SUNK = 12; // hauteur du castor cachée sous l'eau
const Stars = ({ w }: { w: number }) => <Svg width={w} height={SCENE_H}>{[[0.06, 150], [0.15, 138], [0.57, 142], [0.74, 150], [0.86, 120], [0.77, 176], [0.97, 98], [0.42, 122]].map(([x, y]) => <Circle key={x} cx={x * w} cy={y} r={1.7} fill="#f6ecd0" />)}</Svg>;

const Moon = () => <Svg width={44} height={44} viewBox="232 144 44 44"><Path fill="#f6ecd0" d="M254 146a20 20 0 1 0 20 25a17 17 0 0 1-20-25z" /></Svg>;
/** Le soleil monte puis redescend au fil de la journée, dans la moitié droite pour ne pas gêner le texte. */
const Sun = ({ w, k, at, phase }: { w: number; k: number; at: number; phase: Phase }) => <View style={{ position: 'absolute', left: w * (0.58 + at * 0.27), top: k * (66 + 100 * (2 * at - 1) ** 2), width: 46 * k, height: 46 * k, borderRadius: 23, backgroundColor: phase === 'day' ? '#fff6da' : phase === 'dusk' ? '#ffdf9e' : '#fff0cf' }} />;
/** Neige, pétales, feuilles ou lucioles selon la saison. */
const Drift = memo(function Drift({ w, season, dark }: { w: number; season: Season; dark: boolean }) {
  if (season === 'summer') return dark ? <>{[[0.5, 196, 0], [0.58, 212, 1.1], [0.66, 188, 0.5], [0.74, 206, 1.7], [0.44, 215, 0.8]].map(([x, y, d]) => <Loop key={x} style={{ position: 'absolute', left: x * w, top: y, width: 5, height: 5, borderRadius: 3, backgroundColor: '#ffe88a' }} move={loop({ opacity: 0.1, transform: [{ translateY: 5 }] }, { opacity: 1, transform: [{ translateY: -7 }] }, 1.9, -d)} />)}</> : null;
  const n = season === 'winter' ? 14 : 7, color = season === 'winter' ? ['#ffffff'] : season === 'spring' ? ['#ffc2d4', '#ffffff'] : ['#d9792b', '#b8502a', '#e8a53a'];
  return <>{Array.from({ length: n }, (_, i) => {
    const size = season === 'winter' ? 3 + (i % 3) * 1.4 : 6, x = ((i * 0.618) % 1) * w, s = (season === 'winter' ? 8 : 11) + (i % 4) * 1.7, wind = season === 'winter' ? 22 : 60;
    return <Loop key={i} style={{ position: 'absolute', left: x, top: 0, width: size, height: season === 'winter' ? size : 4, borderRadius: 3, opacity: 0.85, backgroundColor: color[i % color.length] }} move={loop({ transform: [{ translateX: 0 }, { translateY: -10 }, { rotate: '0deg' }] }, { transform: [{ translateX: wind }, { translateY: SCENE_H + 6 }, { rotate: season === 'winter' ? '0deg' : '300deg' }] }, s, -i * 1.37, false)} />;
  })}</>;
});

const GOAL_W = 76, GOAL_H = 82, goalX = (i: number, k: number) => 238 + i * HORIZON * k;
const PILE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3, col = i - [0, 4, 7, 9][row]; return { x: 14.5 + row * 7.8 + col * 15.6, y: 74 - row * 13 }; });
/** Un projet à deux, posé sur la rive : une pancarte, et une pile de dix rondins qui monte avec l'épargne. Un drapeau quand c'est atteint. */
const Goal = memo(function Goal({ icon, part, percent }: { icon: string; part: number; percent: string }) {
  const full = part === 100, logs = full ? 10 : Math.min(9, Math.floor(part / 10) + (part % 10 >= 5 || (part > 0 && part < 10) ? 1 : 0));
  return (
    <View style={{ width: GOAL_W, height: GOAL_H }}>
      <Svg width={GOAL_W} height={GOAL_H} style={{ position: 'absolute' }}>
        <Path d="M38 20V82" stroke="#5f3b20" strokeWidth={5} />
        {full && <><Path d="M66 14V1" stroke="#5f3b20" strokeWidth={2.5} strokeLinecap="round" /><Path fill="#d9432f" d="M66 0l-13 5 13 5z" /></>}
        {PILE.map(({ x, y }, i) => (i < logs ? <G key={i}><Circle cx={x} cy={y} r={7.6} fill="#f0c890" stroke="#8a4f22" strokeWidth={2.2} /><Circle cx={x} cy={y} r={3} fill="none" stroke="#c98f55" strokeWidth={1.4} /></G> : <Circle key={i} cx={x} cy={y} r={7} fill="#ffffff" fillOpacity={0.3} stroke="#8a4f22" strokeOpacity={0.75} strokeWidth={1.3} strokeDasharray="3 2.6" />))}
      </Svg>
      <View style={{ position: 'absolute', left: 2, top: 9, width: GOAL_W - 4, height: 25, borderRadius: 6, borderWidth: 2, borderColor: '#5f3b20', backgroundColor: '#8a4f22', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
        <Icon name={icon} size={15} color="#fff" /><Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: FONT.strong, fontSize: 14, lineHeight: 18, color: '#fff' }}>{percent}</Text>
      </View>
    </View>
  );
});
/** Zones à toucher des pancartes. Elles suivent le paysage, qui, lui, ne reçoit pas les gestes. React Native ignore leur position animée : la marge évite qu'il annule l'appui. */
export function GoalButtons({ goals, travel, w, month, onPress }: { goals: Project[]; travel: Travel; w: number; month: string; onPress: (id: string) => void }) {
  const L = useL(), by = travel.stride(w);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: SCENE_H, overflow: 'hidden', zIndex: 1 }}>
      <Bank touch travel={travel} by={by} walk={by - w - GAP}>{m => m === month && goals.map((p, i) => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}, ${L.percent(reachedPart(p))}`} pressRetentionOffset={5000} onPress={() => onPress(p.id)} style={{ position: 'absolute', left: goalX(i, 1), bottom: 0, width: GOAL_W, height: GOAL_H }} />)}</Bank>
    </View>
  );
}

/** Le paysage. Le jour et la nuit sont superposés : on passe de l'un à l'autre en fondu, bref (`quick`) quand on change de mois. */
export function Scene({ w, h = SCENE_H, beaver = true, goals = [], hut, worn, bare, look, night, quick, travel, still }: { goals?: Project[]; worn?: ItemId[]; bare?: boolean; w: number; h?: number; beaver?: boolean; hut?: { level: number; shown: ItemId[]; settled: (month: string) => boolean }; look: Look; night: boolean; quick: boolean; travel: Travel; still: boolean }) {
  const ease = (property: string | string[], s: number, delay = 0) => (still ? {} : css({ transitionProperty: property, transitionDuration: `${quick ? 0.5 : s}s`, transitionDelay: `${night && !quick ? delay : 0}s`, transitionTimingFunction: 'ease-out' }));
  const fill = StyleSheet.absoluteFill, k = h / SCENE_H, { colors, phase, season, month } = look, dark = phase === 'night';
  const L = useL();
  // Les horizons de nuit ne se chargent qu'une fois la nuit tombée, jamais pendant un mouvement.
  const [deep, setDeep] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDeep(night), LONG + 300); return () => clearTimeout(t); }, [night]);
  // Un bandeau ne garde le décor de nuit que s'il sert ; la page du mois l'a toujours prêt, pour le fondu.
  const [dusk, setDusk] = useState(night);
  useEffect(() => { const t = setTimeout(() => setDusk(night), night ? 0 : 700); return () => clearTimeout(t); }, [night]);
  const { way, side, long } = travel, dim = night && (long || dusk), guide = useAnimatedStyle(() => ({ transform: [{ translateX: w * (0.38 + 0.14 * way.value) }, { scaleX: side.value }] }));
  const swim = long && !still ? guide : still ? { left: w * 0.36 } : css({ animationName: { '0%': { transform: [{ translateX: -110 }] }, '70%': { transform: [{ translateX: w + 20 }] }, '100%': { transform: [{ translateX: w + 20 }] } }, animationDuration: `${(24 * w) / 390}s`, animationDelay: '-6s', animationIterationCount: 'infinite', animationTimingFunction: 'linear' });
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: h + 26 }}>
      <View style={{ height: h, overflow: 'hidden' }}>
        <Land parts look={look} w={w} k={k} travel={travel} still={still || night} bare={bare} sky={dark ? <View style={{ position: 'absolute', left: w * 0.8, top: 64 * k }}><Moon /></View> : <Sun w={w} k={k} at={look.sun} phase={phase} />} />
        {(long || dusk) && <Animated.View style={[fill, { opacity: dim ? 1 : 0 }, ease('opacity', 1.4)]}>
          <Land live={night} parts={deep} look={look} dark w={w} k={k} travel={travel} still={still || !night} bare={bare} sky={<>
            <Loop style={fill} move={night && !still && loop({ opacity: 0.35 }, { opacity: 1 }, 2.6)}><Stars w={w} /></Loop>
            <Animated.View style={[{ position: 'absolute', left: w * 0.6, top: 144 * k, transform: [{ translateY: night ? 0 : 70 }] }, ease('transform', 1.8, 0.2)]}><Moon /></Animated.View>
          </>} />
        </Animated.View>}
        {hut && <Bank travel={travel} by={travel.stride(w, k)} walk={travel.stride(w, k) - w - GAP}>{m => {
          const calm = m === month ? night : hut.settled(m);
          return <Animated.View style={[{ position: 'absolute', left: HUT_X - (HUT_W * 116) / 260, bottom: -2, transformOrigin: '44.6% 100%', transform: [{ scale: calm ? 0.86 : 0.6 }] }, m === month && ease('transform', 0.6, 0.35)]}><Hut level={hut.level} items={hut.shown.filter(i => { const only = ITEMS.find(x => x.id === i); return !only || !('months' in only) || monthsOf(only)!.includes(monthNumber(m)); })} lit={calm || dark || phase === 'dusk'} snow={seasonOf(m) === 'winter'} /></Animated.View>;
        }}</Bank>}
        {goals.length > 0 && <Bank travel={travel} by={travel.stride(w, k)} walk={travel.stride(w, k) - w - GAP}>{() => goals.map((p, i) => <View key={p.id} style={{ position: 'absolute', left: goalX(i, k), bottom: 0 }}><Goal icon={p.icon} part={reachedPart(p)} percent={L.percent(reachedPart(p))} /></View>)}</Bank>}
        {beaver && !night && <Animated.View style={[{ position: 'absolute', bottom: -SUNK, left: 0 }, swim]}>
          <Loop move={!still && loop({ transform: [{ translateY: -1 }, { rotate: '-1deg' }] }, { transform: [{ translateY: 2 }, { rotate: '1.5deg' }] }, 1.6)}><Castor worn={worn} /></Loop>
        </Animated.View>}
      </View>
      {hut && !still && <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: h, overflow: 'hidden' }}><Drift w={w} season={season} dark={dark || night || phase === 'dusk'} /></View>}
      <View style={{ height: 4, backgroundColor: night ? NIGHT.line : colors.line }} />
      {beaver && !night && <Animated.View style={[{ position: 'absolute', top: h + 7, left: 0, width: 96 }, swim]}>
        <View style={{ marginLeft: 10, width: 74, height: 3, borderRadius: 2, backgroundColor: colors.line }} /><View style={{ marginLeft: -14, marginTop: 4, width: 44, height: 3, borderRadius: 2, backgroundColor: colors.line, opacity: 0.6 }} />
      </Animated.View>}
      {[[0.14, 36, 9, 12], [0.6, 52, 7, 16]].map(([x, size, s, top]) => <Loop key={x} style={{ position: 'absolute', top: h + top, left: x * w, width: size, height: 3, borderRadius: 2, backgroundColor: night ? NIGHT.line : colors.line }} move={!still && loop({ transform: [{ translateX: -26 }] }, { transform: [{ translateX: 30 }] }, s)} />)}
      {hut && night && [[64, 11, 0], [40, 22, -1]].map(([size, top, d]) => <Loop key={size} style={{ position: 'absolute', top: h + top, left: HUT_X - size / 2, width: size, height: 4, borderRadius: 2, backgroundColor: '#ffcf7a' }} move={!still && loop({ transform: [{ scaleX: 0.7 }] }, { transform: [{ scaleX: 1.15 }] }, 2.4, d)} />)}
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
        <Loop move={!still && loop({ transform: [{ translateY: -1.5 }] }, { transform: [{ translateY: 1.5 }, { rotate: '0.5deg' }] }, 3.4, -(w % 34) / 10)}>
          <Svg width={w} height={h}>
            <Rect width={w} height={h} rx={r} fill={bark} /><Path fill={dark} d={`M.8 ${h * 0.64}H${w - rx}V${h}H${r}A${r} ${r} 0 0 1 .8 ${h * 0.64}z`} />
            {w > 100 && <Path d={`M46 ${h * 0.32}h${(w - 80) * 0.4}M${w * 0.66} ${h * 0.46}h${w * 0.11}`} stroke={birch ? '#4a4a42' : dark} strokeWidth={2} strokeLinecap="round" />}
            <Ellipse cx={w - rx} cy={r} rx={rx} ry={r} fill={wood} /><Ellipse cx={w - rx} cy={r} rx={5.6} ry={9.5} fill="none" stroke={dark} strokeWidth={1.6} />
          </Svg>
          <View style={{ position: 'absolute', left: 11, top: (h - 19) / 2 }}><Icon name={icon} size={19} color={ink} /></View>
        </Loop>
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
  const look = useLook(night), still = useReducedMotion(), travel = useTravel(look.month), [w, setW] = useState(390), wide = !!useContext(AppContext)?.wide;
  useSky(!wide, look);
  return (
    <View onLayout={e => setW(Math.round(e.nativeEvent.layout.width))} style={{ minHeight: h + 20, overflow: 'hidden', backgroundColor: night ? NIGHT.water : look.colors.water }}>
      <Scene w={w} h={h} beaver={beaver} look={look} night={night} quick travel={travel} still={still} />
      <View style={{ width: '100%', maxWidth: 620, alignSelf: 'center' }}>{children}</View>
    </View>
  );
}

/** Le tampon d'un lieu : en couleur s'il est gagné, presque effacé sinon. */
export const Stamp = memo(function Stamp({ n, on, size = 88 }: { n: number; on: boolean; size?: number }) {
  const t = useTheme(), inner = size - 10;
  return (
    <View aria-hidden style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderStyle: on ? 'solid' : 'dashed', borderColor: on ? '#c17c40' : t.soft, padding: 3, opacity: on || !t.dark ? 1 : 0.35 }}>
      <View style={{ width: inner, height: inner, borderRadius: inner / 2, overflow: 'hidden' }}><Image source={STAMPS[`stamp${n}_${on ? 'on' : 'off'}`]} fadeDuration={0} style={{ width: inner, height: inner }} /></View>
    </View>
  );
});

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
