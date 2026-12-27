import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../app-context';
import { monthOf, nextMonth, parseAmount } from '../calc';
import { removeProject, saveInProject, saveProject } from '../data';
import { forecast, type Point, projectEnd } from '../forecast';
import { ICONS } from '../icons';
import { useL } from '../lang';
import { EARN, type Project, reachedPart, REAL_GOAL, savedIn, savedTotal, STEPS } from '../lodge';
import { CutLog } from '../scene';
import { useTheme } from '../theme';
import { Button, Card, Danger, Field, Group, Head, IconButton, Label, Page, Row, Segment, T, Tile } from '../ui';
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
  const total = savedTotal(p!), left = p!.goal - total, reached = projectEnd(p!, now)?.month;
  const save = () => { const v = amount.trim() ? parseAmount(amount) : 0; if (v === null) return setErr(L.badAmount); setErr(''); a.run(saveInProject(where, p!.id, now, v)); };
  return (
    <Page>
      <Head title={p!.name} onBack={a.close} right={<IconButton name="pencil-outline" label={L.editProject} onPress={() => setEdit(true)} />} />
      <View style={{ gap: 10 }}>
        <T>{L.ofGoal(L.euro(total), L.euro(p!.goal))}</T>
        <T k="title" style={{ fontSize: 32, lineHeight: 40 }}>{left > 0 ? L.goalLeft(L.euro(left)) : L.goalDone}</T>
        <CutLog h={48} parts={progress(p!)} />
        {p!.shared && p!.goal >= REAL_GOAL && left > 0 && (() => { const next = STEPS.find(x => total < p!.goal * x); return <T k="small">{next ? L.nextStep(L.percent(next * 100), EARN.step) : L.nextGoal(EARN.goal)}</T>; })()}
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
/** Où en est chaque projet d'épargne, et quand il devrait être terminé. */
function ProjectEnds({ projects, now }: { projects: Project[]; now: string }) {
  const a = useApp(), L = useL();
  if (!projects.length) return null;
  return (
    <Group title={L.projects} hint={L.projectEndHint}>
      {projects.map(p => {
        const left = p.goal - savedTotal(p), end = projectEnd(p, now);
        return <Row key={p.id} icon={p.icon} title={p.name} detail={left <= 0 ? L.goalDone : end ? L.projectEnd(`${L.monthIn(end.month)} ${end.month.slice(0, 4)}`, end.wait) : L.noProjectEnd} value={L.percent(reachedPart(p))} onPress={() => a.open({ k: 'project', id: p.id })} />;
      })}
    </Group>
  );
}
export function ForecastPage() {
  const a = useApp(), L = useL(), t = useTheme(), now = monthOf(new Date()), projects = [...a.ours, ...a.mine];
  const points = forecast({ months: a.months, expenses: a.expenses, uid: a.uid, other: a.other, now, saved: m => (a.vault[m] ?? 0) + projects.reduce((s, p) => s + savedIn(p, m, a.uid), 0) });
  const [pick, setPick] = useState(nextMonth(now)), p = points.find(x => x.month === pick) ?? points[0], dot = (color: string, label: string) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: color }} /><T k="small">{label}</T></View>;
  const rows: [string, number][] = [[L.salary, p.salary], [L.fixedBills, -p.fixed], [L.daily, -p.daily], [L.several, -p.plan], [L.savedRow, -p.saved]];
  if (!points.some(x => x.salary)) return <Page><Head title={L.forecastTitle} onBack={a.close} /><T>{L.needSalary}</T><ProjectEnds projects={projects} now={now} /></Page>;
  return (
    <Page>
      <Head title={L.forecastTitle} onBack={a.close} />
      <View><T>{`${L.month(p.month, true)}, ${(p.kind === 'real' ? L.real : L.guess).toLowerCase()}`}</T><T k="huge" color={p.rest < 0 ? t.danger : undefined}>{L.euro(p.rest)}</T><T k="small">{p.rest < 0 ? L.over : L.perMonth}</T></View>
      <Bars points={points} value={p.month} onPick={setPick} />
      <View style={{ flexDirection: 'row', gap: 18 }}>{dot('#c17c40', L.real)}{dot('#e9c795', L.guess)}</View>
      <Group>{rows.map(([label, v]) => <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 11 }}><T style={{ flexShrink: 1 }}>{label}</T><T k="strong">{v < 0 ? `− ${L.euro(-v)}` : L.euro(v)}</T></View>)}<View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 11 }}><T k="strong">{L.left}</T><T k="strong" color={p.rest < 0 ? t.danger : undefined}>{L.euro(p.rest)}</T></View></Group>
      <T k="small">{L.forecastHint}</T>
      <ProjectEnds projects={projects} now={now} />
    </Page>
  );
}
