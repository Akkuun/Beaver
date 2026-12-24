import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useApp } from '../app-context';
import { monthOf, nextMonth, parseAmount } from '../calc';
import { removeProject, saveInProject, saveProject, setItem } from '../data';
import { forecast, type Point, reachedIn } from '../forecast';
import { Hut } from '../hut';
import { ICONS } from '../icons';
import { useL } from '../lang';
import { EARN, type ItemId, ITEMS, savedIn, savedTotal } from '../lodge';
import { CutLog, NIGHT, Scene, useLodge, useLook, useSky } from '../scene';
import { useTheme } from '../theme';
import { Button, Card, Danger, Field, Group, Head, Icon, IconButton, Label, Link, Page, Row, Segment, T, Tile } from '../ui';
import { Remove } from './Pages';
import { progress } from './Tabs';

const PROJECT_ICONS = ['airplane', 'home', 'sofa', 'car', 'gift', 'camera', 'train', 'dumbbell', 'gamepad-variant', 'paw', 'flower', 'piggy-bank'] as const;

export function ProjectPage({ id }: { id?: string }) {
  const a = useApp(), L = useL(), p = [...a.ours, ...a.mine].find(x => x.id === id), now = a.month;
  const [edit, setEdit] = useState(!id), [name, setName] = useState(p?.name ?? ''), [goal, setGoal] = useState(L.dec(p?.goal ?? 0)), [icon, setIcon] = useState<string>(p?.icon ?? 'airplane'), [shared, setShared] = useState<'me' | 'us'>(p && !p.shared ? 'me' : 'us');
  const put = p ? savedIn(p, now, a.uid) : 0, [amount, setAmount] = useState(L.dec(put)), [err, setErr] = useState('');
  if (id && !p) return <Page><Head title={L.projects} onBack={a.close} /></Page>;
  const where = { uid: a.uid, cid: a.cid, shared: p ? p.shared : shared === 'us' };
  if (edit) {
    const save = () => {
      const cents = parseAmount(goal);
      if (!name.trim()) return setErr(L.needLabel);
      if (!cents) return setErr(L.needGoal);
      a.run(saveProject(where, id, { name: name.trim(), icon, goal: cents }));
      if (id) { setErr(''); setEdit(false); } else a.close();
    };
    return (
      <Page footer={<>{err ? <Danger>{err}</Danger> : null}<Button label={id ? L.save : L.createProject} onPress={save} /></>}>
        <Head title={id ? L.editProject : L.newProject} onBack={id ? () => setEdit(false) : a.close} />
        <Field label={L.projectName} placeholder={L.projectEg} maxLength={40} value={name} onChangeText={setName} />
        <Field big label={L.goal} suffix="€" keyboardType="decimal-pad" placeholder="2000" value={goal} onChangeText={setGoal} />
        {!id && <View style={{ gap: 6 }}><Segment fill label={L.whoSaves} options={[{ v: 'us', label: L.togetherCap }, { v: 'me', label: L.justMeCap }]} value={shared} onChange={setShared} /><T k="small">{shared === 'us' ? L.sharedHint : L.privateHint}</T></View>}
        <View style={{ gap: 10 }}><Label>{L.chooseIcon}</Label><View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>{[...new Set<string>([...PROJECT_ICONS, icon].filter(i => i === icon || PROJECT_ICONS.includes(i as (typeof PROJECT_ICONS)[number]) || ICONS.includes(i as (typeof ICONS)[number])))].map(i => <Pressable key={i} accessibilityRole="radio" accessibilityLabel={i} accessibilityState={{ checked: i === icon }} onPress={() => setIcon(i)} style={{ width: '16.66%', alignItems: 'center' }}><Tile name={i} on={i === icon} size={46} /></Pressable>)}</View></View>
        {p && <Card><T k="small">{L.deleteProjectHint}</T><Remove label={L.deleteProject} onYes={() => { a.run(removeProject(where, p.id)); a.close(); }} /></Card>}
      </Page>
    );
  }
  const total = savedTotal(p!), left = p!.goal - total, reached = reachedIn(left, [2, 1, 0].map(i => savedIn(p!, nextMonth(now, -i))), now);
  const save = () => { const v = amount.trim() ? parseAmount(amount) : 0; if (v === null) return setErr(L.badAmount); setErr(''); a.run(saveInProject(where, p!.id, now, v)); };
  return (
    <Page>
      <Head title={p!.name} onBack={a.close} right={<IconButton name="pencil-outline" label={L.editProject} onPress={() => setEdit(true)} />} />
      <View style={{ gap: 10 }}>
        <T>{L.ofGoal(L.euro(total), L.euro(p!.goal))}</T>
        <T k="title" style={{ fontSize: 32, lineHeight: 40 }}>{left > 0 ? L.goalLeft(L.euro(left)) : L.goalDone}</T>
        <CutLog h={48} parts={progress(p!)} />
        {reached && <T>{L.paceHint(L.month(reached, true).toLowerCase() === L.month(reached, true) ? L.month(reached, true) : `${L.monthIn(reached)} ${reached.slice(0, 4)}`)}</T>}
      </View>
      <Card><Field key={`${p!.id}${now}`} label={L.vaultField(L.monthIn(now))} icon="piggy-bank" suffix="€" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />{err ? <Danger>{err}</Danger> : null}<Button label={L.putAside} disabled={(amount.trim() ? parseAmount(amount) : 0) === put} onPress={save} /></Card>
      {p!.shared ? <Group title={L.putBy}>{[a.uid, a.other].map(u => <View key={u} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12 }}><T>{a.name(u)}</T><T k="strong">{L.euro(savedTotal(p!, u))}</T></View>)}</Group> : <T k="small">{L.privateHint}</T>}
    </Page>
  );
}

/** Un rondin debout par mois : plein quand c'est réel, clair quand c'est une estimation. */
function Bars({ points, value, onPick }: { points: Point[]; value: string; onPick: (m: string) => void }) {
  const L = useL(), t = useTheme(), H = 170, max = Math.max(1, ...points.map(p => Math.abs(p.rest)));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={L.perMonth} style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      {points.map(p => {
        const on = p.month === value, h = Math.max(14, (Math.abs(p.rest) / max) * H), [bark, end] = p.rest < 0 ? ['#c2452f', '#f3b0a2'] : p.kind === 'real' ? ['#c17c40', '#f0c890'] : ['#e9c795', '#f8e6c8'];
        return (
          <Pressable key={p.month} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={`${L.month(p.month, true)}, ${p.kind === 'real' ? L.real : L.guess}, ${L.euro(p.rest)}`} onPress={() => onPick(p.month)} style={{ flex: 1, minHeight: H + 34, justifyContent: 'flex-end' }}>
            <View style={{ borderBottomWidth: 1.5, borderColor: t.line, alignItems: 'center' }}><View style={{ width: '66%', maxWidth: 34, height: h, borderTopLeftRadius: 6, borderTopRightRadius: 6, overflow: 'hidden', backgroundColor: bark, borderWidth: on ? 2 : 0, borderBottomWidth: 0, borderColor: t.ink }}><View style={{ height: 9, backgroundColor: end }} /></View></View>
            <T k={on ? 'strong' : 'small'} lines={1} style={{ fontSize: 13, lineHeight: 20, marginTop: 6, textAlign: 'center' }}>{L.month(p.month).slice(0, /^jui/i.test(L.month(p.month)) ? 4 : 3)}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
export function ForecastPage() {
  const a = useApp(), L = useL(), t = useTheme(), now = monthOf(new Date()), projects = [...a.ours, ...a.mine];
  const points = forecast({ months: a.months, expenses: a.expenses, uid: a.uid, other: a.other, now, saved: m => (a.vault[m] ?? 0) + projects.reduce((s, p) => s + savedIn(p, m, a.uid), 0) });
  const [pick, setPick] = useState(nextMonth(now)), p = points.find(x => x.month === pick) ?? points[0], dot = (color: string, label: string) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: color }} /><T k="small">{label}</T></View>;
  const rows: [string, number][] = [[L.salary, p.salary], [L.fixedBills, -p.fixed], [L.daily, -p.daily], [L.several, -p.plan], [L.savedRow, -p.saved]];
  if (!points.some(x => x.salary)) return <Page><Head title={L.forecastTitle} onBack={a.close} /><T>{L.needSalary}</T></Page>;
  return (
    <Page>
      <Head title={L.forecastTitle} onBack={a.close} />
      <View><T>{`${L.month(p.month, true)}, ${(p.kind === 'real' ? L.real : L.guess).toLowerCase()}`}</T><T k="huge" color={p.rest < 0 ? t.danger : undefined}>{L.euro(p.rest)}</T><T k="small">{p.rest < 0 ? L.over : L.perMonth}</T></View>
      <Bars points={points} value={p.month} onPick={setPick} />
      <View style={{ flexDirection: 'row', gap: 18 }}>{dot('#c17c40', L.real)}{dot('#e9c795', L.guess)}</View>
      <Group>{rows.map(([label, v]) => <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 11 }}><T style={{ flexShrink: 1 }}>{label}</T><T k="strong">{v < 0 ? `− ${L.euro(-v)}` : L.euro(v)}</T></View>)}<View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 11 }}><T k="strong">{L.left}</T><T k="strong" color={p.rest < 0 ? t.danger : undefined}>{L.euro(p.rest)}</T></View></Group>
      <T k="small">{L.forecastHint}</T>
    </Page>
  );
}

export function LodgePage() {
  const a = useApp(), L = useL(), t = useTheme(), home = useLodge(), look = useLook(), still = useReducedMotion(), off = useSharedValue(0), [w, setW] = useState(390), SKY_H = Math.min(270, Math.round(useWindowDimensions().height * 0.33)), [trying, setTrying] = useState<ItemId | null>(null);
  useSky(!a.wide, look);
  const shown = trying && !home.shown.includes(trying) ? [...home.shown, trying] : home.shown, size = Math.min(300, w * 0.72, ((SKY_H - 56) * 260) / 170), lit = look.phase !== 'day';
  const banner = (
    <View onLayout={e => setW(Math.round(e.nativeEvent.layout.width))} style={{ height: SKY_H + 26, overflow: 'hidden', backgroundColor: look.phase === 'night' ? NIGHT.water : look.colors.water }}>
      <Scene w={w} h={SKY_H} beaver={false} look={look} night={false} quick off={off} still={still} />
      <View aria-hidden pointerEvents="none" style={{ position: 'absolute', left: (w - size) / 2, top: SKY_H - (size * 170) / 260 + 2 }}><Hut level={home.level} items={shown} lit={lit} snow={look.season === 'winter'} width={size} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 6, paddingHorizontal: 8 }}>
        <IconButton name="arrow-left" label={L.back} color={look.ink} onPress={a.close} /><T k="head" color={look.ink} style={{ flex: 1 }}>{L.lodge}</T>
        <View accessible accessibilityLabel={L.points(home.points)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingRight: 12 }}><Icon name="star-four-points" size={20} color={look.ink} /><T k="title" color={look.ink}>{String(home.points)}</T></View>
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1 }}>{banner}<Page>
      <View><T k="title">{L.levels[home.level]}</T><T>{home.toNext ? L.toNext(home.toNext) : L.topLevel}</T></View>
      <Group title={L.shop} hint={L.tryHint}>
        {ITEMS.map(i => {
          const mine = i.id in a.owned, on = !!a.owned[i.id], short = i.price - home.points, test = trying === i.id;
          const detail = mine ? (on ? L.shownNow : L.hiddenNow) : test ? L.trying : short > 0 ? `${L.points(i.price)}, ${L.missing(short)}` : L.points(i.price);
          return (
            <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, minWidth: 0 }}><Row icon={i.icon} on={test} title={L.items[i.id]} detail={detail} onPress={() => (mine ? a.run(setItem(a.cid, i.id, !on)) : setTrying(test ? null : i.id))} /></View>
              {mine ? <Link label={on ? L.hide : L.show} onPress={() => a.run(setItem(a.cid, i.id, !on))} /> : short <= 0 ? <Button small label={L.buy} onPress={() => { setTrying(null); a.run(setItem(a.cid, i.id, true)); }} /> : <Icon name="lock-outline" size={20} color={t.muted} />}
            </View>
          );
        })}
      </Group>
      <Group title={L.earnTitle}>{(Object.keys(EARN) as (keyof typeof EARN)[]).map(k => <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 11 }}><T style={{ flex: 1 }}>{L.earn[k]}</T><T k="strong">{L.times(home.n[k], EARN[k])}</T></View>)}</Group>
      <T k="small">{L.shopHint}</T>
    </Page></View>
  );
}
