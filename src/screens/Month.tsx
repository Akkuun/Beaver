import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useApp } from '../app-context';
import { isOwn, type Line, nextMonth, ratio, summarize } from '../calc';
import { saveMonth } from '../data';
import { FaceOf } from '../faces';
import { useL } from '../lang';
import { monthNumber } from '../places';
import { onBank } from '../lodge';
import { HoldContext, useHold } from '../hold';
import { css, GoalButtons, Log, type LogMove, monthIndex, NIGHT, Scene, SCENE_H, Stamp, useLodge, useLook, useSky, useTravel } from '../scene';
import { Action, Icon, IconButton, T } from '../ui';
import { MonthHead } from './Tabs';

const ROW = 46, HEAD = 34, LIST_TOP = SCENE_H + 28;
// Ce que l'écran a déjà montré, pour n'animer que les nouvelles dépenses et faire défiler le montant depuis l'ancien.
const seen = new Map<string, Set<string>>(), amounts = new Map<string, number>();
let opened = false; // l'arrivée des rondins et le compteur ne jouent qu'à l'ouverture : changer de mois reste léger

function Amount({ id, value, color, still }: { id: string; value: number; color: string; still: boolean }) {
  const L = useL(), [shown, setShown] = useState(still ? value : amounts.get(id) ?? (opened ? value : 0)), now = useRef(shown);
  useEffect(() => {
    amounts.set(id, value);
    const from = now.current, start = Date.now(); let frame = 0;
    const step = () => { const k = still ? 1 : Math.min(1, (Date.now() - start) / 800); now.current = Math.round(from + (value - from) * (1 - (1 - k) ** 3)); setShown(now.current); if (k < 1) frame = requestAnimationFrame(step); };
    step();
    return () => cancelAnimationFrame(frame);
  }, [id, value, still]);
  return <View accessible accessibilityLabel={L.euro(value)}><T k="huge" color={color}>{L.euro(shown)}</T></View>;
}

function LogRow({ l, width, birch, first, leave, still }: { l: Line; width: number; birch: boolean; first: LogMove; leave: LogMove; still: boolean }) {
  const L = useL(), [start] = useState(first), fall = start?.k === 'fall' && !still;
  return (
    <View style={{ minHeight: ROW, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Log width={width} birch={birch} icon={l.icon} move={leave ?? start} still={still} />
      <Animated.View style={[{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: leave ? 0 : 1 }, !still && css({ transitionProperty: 'opacity', transitionDuration: '250ms' }), fall && !leave && css({ animationName: { from: { opacity: 0 }, to: { opacity: 1 } }, animationDuration: '400ms', animationDelay: '900ms', animationFillMode: 'both' })]}>
        <View style={{ flex: 1, minWidth: 0 }}><T color="#fff" lines={l.total !== l.amount ? 1 : 2} style={{ lineHeight: 20 }}>{l.label}</T>{l.total !== l.amount && <T k="small" color="#ffffffd9" lines={1} fit style={{ fontSize: 13, lineHeight: 17 }}>{L.of(L.euro(l.total))}</T>}</View>
        <T k="strong" color="#fff">{L.euro(l.amount)}</T>
      </Animated.View>
    </View>
  );
}

export function MonthTab() {
  const a = useApp(), L = useL(), still = useReducedMotion(), home = useLodge(), { month, data, uid, other, name } = a;
  const [w, setW] = useState(390), [detail, setDetail] = useState(false), settled = !!data?.settledAt;
  // La nuit ne tombe qu'une fois les rondins partis vers la hutte.
  const [view, setView] = useState({ month, night: settled, quick: true });
  if (view.month !== month) { setView({ month, night: settled, quick: true }); setDetail(false); } else if (view.night && !settled) { setView({ month, night: false, quick: false }); setDetail(false); }
  const night = view.month === month ? view.night && settled : settled, leaving = settled && !night, id = `${a.cid}/${month}`;
  useEffect(() => { if (!leaving) return; const h = setTimeout(() => { seen.delete(id); setView({ month, night: true, quick: false }); }, still ? 0 : 1000); return () => clearTimeout(h); }, [leaving, month, still, id]);

  const s = summarize(month, data, a.expenses, uid, other), me = Math.round(ratio(data, uid, other) * 100);
  const groups = [s.from, s.to].map(u => { const lines = s.lines.filter(l => l.from === u).sort((x, y) => y.amount - x.amount); return { u, lines, sum: lines.reduce((x, l) => x + l.amount, 0) }; }).filter(g => g.lines.length);
  const biggest = Math.max(1, ...s.lines.map(l => l.amount)), box = { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 20 } as const, room = Math.min(w, 620) - 40;
  const known = seen.get(id), ids: string[] = [];
  let y = 0, n = 0;
  const list = groups.map((g, gi) => {
    if (gi) y += 16;
    y += HEAD;
    return (
      <View key={g.u} style={{ marginTop: gi ? 16 : 0 }}>
        <View style={{ minHeight: HEAD, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><FaceOf uid={g.u} size={26} /><T color="#fff">{L.owesShort(name(g.u))}</T></View><T k="strong" color="#fff">{L.euro(g.sum)}</T></View>
        {g.lines.map(l => {
          const base = `${l.group}|${l.from}|${l.total}|${l.label}`, key = `${base}|${ids.filter(k => k.startsWith(base)).length}`, i = n++, rise = y + ROW / 2 + LIST_TOP - SCENE_H + 24; ids.push(key); y += ROW;
          return <LogRow key={`${month}${key}`} l={l} still={still} birch={g.u !== s.from} width={Math.max(54, room * (room < 340 ? 0.34 : 0.4) * (l.amount / biggest))} first={night ? null : !known ? (!opened || !view.quick ? { k: 'enter', i } : null) : known.has(key) ? null : { k: 'fall' }} leave={leaving ? { k: 'fly', i, rise } : null} />;
        })}
      </View>
    );
  });
  const shown = ids.join();
  useEffect(() => { if (!night && !leaving) seen.set(id, new Set(ids)); opened = true; }, [id, shown, night, leaving]);

  // Le paysage avance d'un seul élan. Pendant ce temps, les chiffres s'effacent, le mois change, puis ils reviennent.
  const travel = useTravel(month, !night && !leaving), shift = useSharedValue(0), fade = useSharedValue(1), timer = useRef<ReturnType<typeof setTimeout>>(undefined), aim = useRef(month), side = useRef(1), first = useRef(true);
  useEffect(() => () => clearTimeout(timer.current), []);
  const arrive = () => { shift.value = side.current * 48; shift.value = withTiming(0, { duration: 340 }); fade.value = withTiming(1, { duration: 280 }); };
  useEffect(() => { if (!timer.current) aim.current = month; if (first.current) first.current = false; else if (!still) arrive(); }, [month]);
  const go = (dir: number) => {
    aim.current = nextMonth(aim.current, dir); side.current = dir;
    if (still) return a.setMonth(aim.current);
    travel.to(monthIndex(aim.current));
    fade.value = withTiming(0, { duration: 130 }); shift.value = withTiming(-dir * 48, { duration: 130 });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { timer.current = undefined; if (aim.current === now.current.month) arrive(); else a.setMonth(aim.current); }, 140);
  };
  const now = useRef({ go, month, w, travel }); now.current = { go, month, w, travel };
  // Le doigt entraîne le paysage ; au relâchement, on va au mois voisin ou on revient.
  const pan = useMemo(() => {
    const back = () => { const { travel: v, month: m } = now.current; v.to(monthIndex(m), true); shift.value = withTiming(0, { duration: 250 }); };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !still && !timer.current && Math.abs(g.dx) > 16 && Math.abs(g.dx) > 2 * Math.abs(g.dy),
      onPanResponderMove: (_, g) => { const { travel: v, month: m, w: width } = now.current; v.pos.value = monthIndex(m) - v.base - g.dx / v.stride(width); shift.value = g.dx * 0.4; },
      onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 60) now.current.go(g.dx > 0 ? -1 : 1); else back(); },
      onPanResponderTerminationRequest: () => false, // la liste ne reprend pas un glissement déjà commencé
      onPanResponderTerminate: back,
    });
  }, [still]);
  const slide = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateX: shift.value }] }));
  const { hold, scroll } = useHold(Infinity, travel.pause);
  const goals = useMemo(() => onBank(a.ours), [a.ours]);
  const look = useLook(night, month), { ink } = look;
  useSky(!a.wide, look);

  const expenses = a.expenses.filter(e => e.month === month && !isOwn(e)), spent = s.fixedTotal + expenses.reduce((x, e) => x + e.amount, 0), count = expenses.length + (data?.fixed.length ?? 0);
  const mark = (settledAt: number | null) => a.run(saveMonth(a.cid, month, data?.copiedFrom ? { salaries: data.salaries, fixed: data.fixed, settledAt } : { settledAt }));
  const line = (label: string, value: string) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#ffffff33' }}><T color="#fff" style={{ flexShrink: 1 }}>{label}</T><T k="strong" color="#fff">{value}</T></View>;
  const add = <Action label={L.expense} a11y={L.addExpense} icon="plus" full={!!data} onPress={() => a.open({ k: 'form' })} />;
  return (
    <Animated.View {...pan.panHandlers} onLayout={e => setW(Math.round(e.nativeEvent.layout.width))} style={[{ flex: 1, overflow: 'hidden', backgroundColor: night ? NIGHT.water : look.colors.water }, !still && css({ transitionProperty: 'backgroundColor', transitionDuration: view.quick ? '0.5s' : '1.4s' })]}>
      <HoldContext.Provider value={hold}><ScrollView {...scroll} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
        <Scene w={w} goals={goals} worn={home.worn} hut={{ ...home, settled: m => a.settled(m) }} look={look} night={night} quick={view.quick} travel={travel} still={still} />
        <Pressable accessibilityRole="button" accessibilityLabel={L.lodge} onPress={() => a.open({ k: 'lodge' })} style={{ position: 'absolute', left: 48, top: SCENE_H - 92, width: 160, height: 92, zIndex: 1 }} />
        <GoalButtons goals={goals} travel={travel} w={w} month={month} onPress={id => a.open({ k: 'project', id })} />
        <View style={{ height: LIST_TOP }}>
          <MonthHead color={ink} go={go} points={home.points} />
          <Animated.View style={[box, slide]}>
            <T color={ink} lines={1}>{night ? (s.transfer ? L.paidBack(name(s.from), name(s.to), L.euro(s.transfer)) : L.transferred) : s.transfer ? L.owes(name(s.from), name(s.to)) : L.even}</T>
            {night ? <T k="huge" color="#fff" lines={1} style={{ fontSize: 40, lineHeight: 50 }}>{L.even}</T> : <Amount key={id} id={id} value={s.transfer} color={ink} still={still} />}
          </Animated.View>
        </View>
        <Animated.View style={[box, slide]}>
          {!data && <View style={{ paddingBottom: 16, gap: 4 }}><T k="head" color="#fff">{L.prepareMonth(L.monthIn(month))}</T><T color="#fff">{L.prepareHint}</T></View>}
          {night ? <View style={{ paddingTop: 34 }}>
            {line(L.spentTogether, L.euro(spent))}
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: detail }} onPress={() => setDetail(!detail)} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T k="strong" color="#fff">{L.nExpenses(count)}</T><Icon name={detail ? 'chevron-up' : 'chevron-down'} color="#fff" /></Pressable>
            <Pressable accessibilityRole="button" onPress={() => a.open({ k: 'journal' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: '#ffffff33' }}><Stamp n={monthNumber(month)} on size={64} /><View style={{ flex: 1, minWidth: 0 }}><T k="strong" color="#fff">{L.places[monthNumber(month) - 1]}</T><T k="small" color="#ffffffd9">{L.stampWon(Object.keys(home.stamps).length)}</T></View><Icon name="chevron-right" color="#fff" /></Pressable>
            {detail && list}
          </View> : list}
          {(!night || detail) && s.cost[uid].own > 0 && <View style={{ marginTop: 20, paddingTop: 12, borderTopWidth: 1, borderColor: '#ffffff33' }}><T k="strong" color="#fff">{L.own}</T><T k="small" color="#ffffffd9">{L.euro(s.cost[uid].own)}</T></View>}
          {data && (!night || detail) && <View style={{ marginTop: 20, paddingTop: 12, borderTopWidth: 1, borderColor: '#ffffff33', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, minWidth: 0 }}><T k="strong" color="#fff">{L.fixedBills}</T><T k="small" color="#ffffffd9">{L.fixedSplit(L.euro(s.fixedTotal))}</T><T k="small" color="#ffffffd9">{`${name(uid)} ${L.percent(me)}, ${name(other)} ${L.percent(100 - me)}`}</T>{data.copiedFrom && <T k="small" color="#ffffffd9">{L.copiedShort(L.monthIn(data.copiedFrom))}</T>}</View>
            {!settled && <IconButton name="pencil-outline" label={L.editFixed} color="#fff" onPress={() => a.open({ k: 'prepare' })} />}
          </View>}
        </Animated.View>
      </ScrollView></HoldContext.Provider>
      <View pointerEvents={leaving ? 'none' : 'auto'} style={{ ...box, flexDirection: 'row', gap: 10, paddingTop: 8, paddingBottom: 14 }}>
        {night ? <Action label={L.reopen} icon="lock-open-variant-outline" onPress={() => mark(null)} /> : data ? <>{add}<Action label={L.doneShort} a11y={L.markDone} icon="check" onPress={() => mark(Date.now())} /></> : <><Action label={L.prepareButton} full onPress={() => a.open({ k: 'prepare' })} />{add}</>}
      </View>
    </Animated.View>
  );
}
