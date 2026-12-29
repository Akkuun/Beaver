import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useApp } from '../app-context';
import { type Category, type Expense, isOwn, nextMonth, parseAmount, summarize } from '../calc';
import { patchExpense, saveVault } from '../data';
import { FaceOf } from '../faces';
import { useL } from '../lang';
import { type Project, savedIn, savedTotal } from '../lodge';
import { Banner, CutLog, useLook } from '../scene';
import { useTheme } from '../theme';
import { Button, Card, Chips, Danger, Field, Group, Head, Icon, IconButton, Page, Row, Segment, T } from '../ui';

const AccountButton = () => { const a = useApp(), L = useL(); return a.wide ? null : <Pressable accessibilityRole="button" accessibilityLabel={L.myAccount} onPress={() => a.open({ k: 'account' })} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><FaceOf ring uid={a.uid} size={32} /></Pressable>; };
export function MonthHead({ color, go, points }: { points?: number; color: string; go?: (dir: number) => void }) {
  const { month, setMonth, open } = useApp(), L = useL(), move = go ?? ((dir: number) => setMonth(nextMonth(month, dir)));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 6, paddingHorizontal: 8 }}>
      <IconButton name="chevron-left" label={L.prevMonth} color={color} onPress={() => move(-1)} />
      <T k="head" color={color} style={{ minWidth: 96, textAlign: 'center' }}>{L.month(month, month.slice(0, 4) !== String(new Date().getFullYear()))}</T>
      <IconButton name="chevron-right" label={L.nextMonth} color={color} onPress={() => move(1)} />
      <View style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center' }}>
        {points !== undefined && <Pressable accessibilityRole="button" accessibilityLabel={`${L.lodge}, ${L.points(points)}`} onPress={() => open({ k: 'lodge' })} style={{ minHeight: 48, minWidth: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}><Icon name="star-four-points" size={18} color={color} /><T k="strong" color={color}>{String(points)}</T></Pressable>}
        <AccountButton />
      </View>
    </View>
  );
}

export function ExpensesTab() {
  const a = useApp(), L = useL(), t = useTheme(), night = !!a.data?.settledAt, { ink } = useLook(night), [f, setF] = useState<'tout' | 'fixe' | 'perso' | Category>('tout');
  // Les dépenses perso ont leur propre groupe : elles ne comptent pas dans « Dépensé à deux ».
  const here = a.expenses.filter(e => e.month === a.month || e.plan?.some(p => p.month === a.month)), own = f === 'tout' || f === 'perso' ? here.filter(isOwn) : [];
  const list = here.filter(e => !isOwn(e) && (f === 'tout' || e.category === f));
  const fixed = f === 'tout' || f === 'fixe' ? (a.data?.fixed ?? []) : [];
  const dated = list.filter(e => !e.plan), plans = list.filter(e => e.plan), days = [...new Set(dated.map(e => e.date))];
  const total = f === 'perso' ? own.reduce((s, e) => s + e.amount, 0) : list.filter(e => e.month === a.month).reduce((s, e) => s + e.amount, 0) + fixed.reduce((s, x) => s + x.amount, 0);
  const who = (e: Expense) => `${L.paidBy(a.name(e.paidBy))}, ${e.split === 'half' ? '50/50' : e.split === 'prorata' ? L.prorataLow : L.forWho(a.name(e.split))}`;
  const row = (e: Expense) => <Row key={e.id} icon={e.icon} badge={<FaceOf uid={e.paidBy} size={20} />} title={e.label} detail={e.plan ? L.inTimes(e.plan.length, a.name(e.paidBy)) : isOwn(e) ? L.date(e.date) : who(e)} value={L.euro(e.amount)} pending={e.pending} onPress={() => a.open(e.plan ? { k: 'plan', id: e.id } : { k: 'form', id: e.id })} />;
  return (
    <Page fab={a.data?.settledAt ? undefined : { label: L.addExpense, onPress: () => a.open({ k: 'form' }) }}
      banner={<Banner night={night}><MonthHead color={ink} /><View style={{ paddingHorizontal: 20 }}><T color={ink}>{f === 'tout' ? L.spentTogether : L.filters[f]}</T><T k="huge" color={ink} style={{ fontSize: 40, lineHeight: 48 }}>{L.euro(total)}</T></View></Banner>}>
      <Chips options={(['tout', 'fixe', 'courses', 'maison', 'loisirs', 'perso'] as const).map(k => [k, L.filters[k]])} value={f} onChange={setF} />
      {days.map(d => <Group key={d} minor title={L.date(d)}>{dated.filter(e => e.date === d).map(row)}</Group>)}
      {plans.length > 0 && <Group minor title={L.instalments}>{plans.map(row)}</Group>}
      {fixed.length > 0 && <Group minor title={L.fixedBills}>{fixed.map(x => <Row key={x.id} icon={x.icon} badge={<FaceOf uid={x.paidBy} size={20} />} title={x.label} detail={L.paidBy(a.name(x.paidBy))} value={L.euro(x.amount)} onPress={() => a.open({ k: 'prepare' })} />)}</Group>}
      {own.length > 0 && <Group minor title={L.own}>{own.map(row)}</Group>}
      {!list.length && !fixed.length && !own.length && <Empty>{L.noExpense}</Empty>}
    </Page>
  );
}

export function Steps({ e }: { e: Expense }) {
  const { settled, month } = useApp();
  return <CutLog h={32} parts={e.plan!.map(p => ({ size: p.amount, kind: settled(p.month) ? 'oak' : p.month === month ? 'wood' : 'empty' }))} />;
}
const Empty = ({ children }: { children: string }) => <T k="small">{children}</T>;
export const remaining = (e: Expense, settled: (m: string) => boolean) => (e.plan ?? []).filter(p => !settled(p.month)).reduce((s, p) => s + p.amount, 0);

export function LaterTab() {
  const a = useApp(), L = useL(), { ink } = useLook(), plans = a.expenses.filter(e => e.plan && remaining(e, a.settled) > 0), later = a.expenses.filter(e => !e.plan && !e.month), done = a.expenses.filter(e => e.plan && !remaining(e, a.settled));
  return (
    <Page banner={<Banner h={140}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, paddingLeft: 20, paddingRight: 8, minHeight: 54 }}><T k="title" color={ink}>{L.toSettle}</T><AccountButton /></View></Banner>}>
      <T k="head">{L.instalments}</T>
      {!plans.length && <Empty>{L.noPlan}</Empty>}
      {plans.map(e => { const n = e.plan!.filter(p => a.settled(p.month)).length; return <Card key={e.id}><Row icon={e.icon} title={e.label} detail={L.planProgress(n, e.plan!.length)} value={L.euro(remaining(e, a.settled))} onPress={() => a.open({ k: 'plan', id: e.id })} /><Steps e={e} /></Card>; })}
      <T k="head">{L.noDate}</T>
      {!later.length && <Empty>{L.nothingWaiting}</Empty>}
      {later.map(e => <Card key={e.id}><Row icon={e.icon} badge={<FaceOf uid={e.paidBy} size={20} />} title={e.label} detail={L.paidBy(a.name(e.paidBy))} value={L.euro(e.amount)} onPress={() => a.open({ k: 'form', id: e.id })} />{!a.settled(a.month) && <Button kind="outline" label={L.settleIn(L.monthIn(a.month))} onPress={() => a.run(patchExpense(a, e, { month: a.month }))} />}</Card>)}
      {done.length > 0 && <Group title={L.done}>{done.map(e => <Row key={e.id} icon={e.icon} title={e.label} detail={L.doneIn(L.monthIn(e.plan!.at(-1)!.month))} value={L.euro(e.amount)} onPress={() => a.open({ k: 'plan', id: e.id })} />)}</Group>}
    </Page>
  );
}

// L'écorce : un cercle aux bords irréguliers.
const BARK = 'M' + Array.from({ length: 180 }, (_, i) => { const x = (i * Math.PI) / 90, r = 96.4 + 1.6 * Math.sin(5 * x) + 1.1 * Math.sin(11 * x + 1) + 0.7 * Math.sin(23 * x); return `${(100 + r * Math.cos(x)).toFixed(1)} ${(100 + r * Math.sin(x)).toFixed(1)}`; }).join('L') + 'z';

export const progress = (p: Project) => [{ size: savedTotal(p), kind: 'oak' as const }, { size: Math.max(0, p.goal - savedTotal(p)), kind: 'empty' as const }];
function ProjectRow({ p }: { p: Project }) {
  const a = useApp(), L = useL(), done = savedTotal(p);
  return <View style={{ gap: 4, paddingBottom: 6 }}><Row icon={p.icon} title={p.name} detail={`${L.ofGoal(L.euro(done), L.euro(p.goal))}, ${p.shared ? L.together : L.justMe}`} value={L.percent(Math.min(100, Math.floor((done / p.goal) * 100)))} onPress={() => a.open({ k: 'project', id: p.id })} /><CutLog h={26} parts={progress(p)} /></View>;
}

/** Le mois vu par une personne : une tranche de tronc, dont chaque part est un poste. */
export function MineTab() {
  const a = useApp(), L = useL(), t = useTheme(), [who, setWho] = useState(a.uid), mine = who === a.uid, night = !!a.data?.settledAt, saved = a.vault[a.month] ?? 0, { ink } = useLook(night), projects = [...a.ours, ...a.mine];
  const [txt, setTxt] = useState(''), [err, setErr] = useState('');
  useEffect(() => { setTxt(saved ? L.dec(saved) : ''); setErr(''); }, [saved, a.month, L]);
  const c = summarize(a.month, a.data, a.expenses, a.uid, a.other).cost[who], salary = a.data?.salaries[who] ?? 0;
  const vals = [c.common, c.leisure, c.plan, c.own, mine ? saved + projects.reduce((s, p) => s + savedIn(p, a.month, a.uid), 0) : 0], rest = salary - vals.reduce((s, v) => s + v, 0), whole = Math.max(salary, salary - rest);
  const rows = L.parts.map((label, i) => ({ label, v: i < 5 ? vals[i] : rest, color: i < 5 ? t.chart[i] : t.rest })).filter((_, i) => mine || (i !== 3 && i !== 4));
  const own = a.expenses.filter(e => e.month === a.month && isOwn(e));
  const pt = (x: number, r: number) => `${100 + r * Math.sin(x)} ${100 - r * Math.cos(x)}`;
  let at = 0;
  const arcs = whole > 0 ? rows.filter(r => r.v > 0).map(r => {
    const from = at, to = Math.min(from + (r.v / whole) * 2 * Math.PI, 2 * Math.PI - 1e-4), big = to - from > Math.PI ? 1 : 0; at = to;
    return <Path key={r.label} fill={r.color} stroke={t.bg} strokeWidth={2} d={`M${pt(from, 90)}A90 90 0 ${big} 1 ${pt(to, 90)}L${pt(to, 52)}A52 52 0 ${big} 0 ${pt(from, 52)}Z`} />;
  }) : null;
  const save = () => { const v = txt.trim() ? parseAmount(txt) : 0; if (v === null) return setErr(L.badAmount); setErr(''); a.run(saveVault(a.uid, a.month, v)); };
  return (
    <Page banner={<Banner h={140} night={night}><MonthHead color={ink} /></Banner>}>
      <Segment fill options={[a.uid, a.other].map(v => ({ v, label: a.name(v), icon: <FaceOf uid={v} size={26} /> }))} value={who} onChange={setWho} />
      {whole > 0 ? <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={270} height={270} viewBox="0 0 200 200" accessibilityLabel={L.breakdown(a.name(who))}><Path d={BARK} fill="#6d4426" /><Circle cx={100} cy={100} r={92.5} fill={t.bg} />{arcs}{[81, 71, 61].map(r => <Circle key={r} cx={100} cy={100} r={r} fill="none" stroke="#24150e" strokeOpacity={0.14} strokeWidth={1.4} />)}</Svg>
        <View style={{ position: 'absolute', alignItems: 'center' }}><T k="small">{rest < 0 ? L.over : L.left}</T><T k="title" style={{ fontSize: 20 }}>{L.euro(Math.abs(rest))}</T></View>
      </View> : <T k="small">{L.needSalary}</T>}
      <Group>{rows.map(r => <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 }}><View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: r.color }} /><T style={{ flex: 1 }}>{r.label}</T><T k="strong">{L.euro(r.v)}</T></View>)}</Group>
      {mine && <Card><T k="head">{L.own}</T><T k="small">{L.ownHint}</T>
        {own.map(e => <Row key={e.id} icon={e.icon} title={e.label} detail={L.date(e.date)} value={L.euro(e.amount)} pending={e.pending} onPress={() => a.open({ k: 'form', id: e.id })} />)}
        <Button kind="outline" icon={<Icon name="plus" size={20} />} label={L.addOwn} onPress={() => a.open({ k: 'form', own: true })} />
      </Card>}
      {mine && <Button kind="outline" icon={<Icon name="chart-line" size={20} />} label={L.forecast} onPress={() => a.open({ k: 'forecast' })} />}
      {mine && <Card><T k="head">{L.projects}</T><T k="small">{L.projectsHint}</T>{projects.map(p => <ProjectRow key={p.id} p={p} />)}<Button kind="outline" icon={<Icon name="plus" size={20} />} label={L.newProject} onPress={() => a.open({ k: 'project' })} /></Card>}
      {mine ? <Card><T k="head">{L.vault}</T><T k="small">{L.vaultHint(L.euro(Object.values(a.vault).reduce((s, v) => s + v, 0)))}</T><Field label={L.vaultField(L.monthIn(a.month))} icon="piggy-bank" keyboardType="decimal-pad" value={txt} onChangeText={setTxt} suffix="€" />{err ? <Danger>{err}</Danger> : null}<Button label={L.vaultSave} onPress={save} /></Card>
        : <T k="small">{L.vaultPrivate(a.name(who))}</T>}
    </Page>
  );
}
