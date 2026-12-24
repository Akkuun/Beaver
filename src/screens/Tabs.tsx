import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../app-context';
import { type Category, type Expense, GROUPS, type Line, nextMonth, parseAmount, ratio, type Summary, summarize } from '../calc';
import { patchExpense, saveMonth, saveVault } from '../data';
import { useL } from '../lang';
import { REST, useTheme } from '../theme';
import { Button, Card, Chips, Danger, Field, Group, Head, Icon, IconButton, Page, Row, Segment, T } from '../ui';

const AccountButton = () => { const a = useApp(), L = useL(); return a.wide ? null : <IconButton name="account-circle" label={L.myAccount} onPress={() => a.open({ k: 'account' })} />; };
function MonthHead() {
  const { month, setMonth, wide } = useApp(), L = useL();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {!wide && <View style={{ width: 48 }} />}
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <IconButton name="chevron-left" label={L.prevMonth} onPress={() => setMonth(nextMonth(month, -1))} />
        <View style={{ minWidth: 120, flexShrink: 1 }}><T k="title" style={{ textAlign: 'center', fontSize: 24 }}>{L.month(month, month.slice(0, 4) !== String(new Date().getFullYear()))}</T></View>
        <IconButton name="chevron-right" label={L.nextMonth} onPress={() => setMonth(nextMonth(month))} />
      </View>
      <AccountButton />
    </View>
  );
}

/** Chaque dépense du mois, rangée comme dans un tableau : la somme des lignes donne le virement. */
function Calculation({ s }: { s: Summary }) {
  const t = useTheme(), L = useL(), signed = (l: Line) => (l.from === s.from ? l.amount : -l.amount), show = (v: number) => (v < 0 ? '− ' : '+ ') + L.euro(Math.abs(v));
  return (
    <Card>
      <T k="head">{L.calculation}</T>
      {GROUPS.map(g => [g, s.lines.filter(l => l.group === g)] as const).filter(([, l]) => l.length).map(([g, list]) => (
        <View key={g} style={{ paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, borderBottomWidth: 1, borderColor: t.primary + '40', paddingBottom: 4 }}><T k="strong">{L.groups[g]}</T><T k="strong">{show(list.reduce((x, l) => x + signed(l), 0))}</T></View>
          {list.map((l, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <Icon name={l.icon} size={22} />
              <View style={{ flex: 1, minWidth: 0 }}><T>{l.label}</T>{l.total !== l.amount && <T k="small">{L.of(L.euro(l.total))}</T>}</View>
              <T>{show(signed(l))}</T>
            </View>
          ))}
        </View>
      ))}
    </Card>
  );
}

export function MonthTab() {
  const a = useApp(), L = useL(), t = useTheme(), { month, data, uid, other, name } = a;
  const s = summarize(month, data, a.expenses, uid, other), me = Math.round(ratio(data, uid, other) * 100);
  const bar = [[uid, me, t.primary], [other, 100 - me, t.accent]] as const, mark = (settledAt: number | null) => a.run(saveMonth(a.cid, month, { settledAt }));
  return (
    <Page fab={a.wide || data?.settledAt ? undefined : { label: L.addExpense, onPress: () => a.open({ k: 'form' }) }}>
      <MonthHead />
      {!data && <Card><T k="head">{L.prepareMonth(L.monthIn(month))}</T><T>{L.prepareHint}</T><Button label={L.prepareButton} onPress={() => a.open({ k: 'prepare' })} /></Card>}
      <View style={{ backgroundColor: t.primary, borderRadius: 26, padding: 20, gap: 2 }}>
        <T color="#fff">{s.transfer ? L.owes(name(s.from), name(s.to)) : L.even}</T>
        <T k="big" color="#fff">{L.euro(s.transfer)}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{data?.settledAt ? <Icon name="check-circle" size={18} color={t.accent} /> : null}<T k="small" color="#fff">{data?.settledAt ? L.transferred : L.transferBy(L.monthIn(month))}</T></View>
        {data && <Pressable accessibilityRole="button" onPress={() => mark(data.settledAt ? null : Date.now())} style={({ pressed }) => ({ marginTop: 14, minHeight: 46, borderRadius: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff26', opacity: pressed ? 0.7 : 1 })}>
          <Icon name={data.settledAt ? 'lock-open-variant-outline' : 'check'} size={20} color="#fff" /><T k="strong" color="#fff">{data.settledAt ? L.reopen : L.markDone}</T>
        </Pressable>}
      </View>
      {data && <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}><T k="head">{L.fixedBills}</T><T k="small">{L.fixedSplit(L.euro(s.fixedTotal))}</T></View>
          {!data.settledAt && <IconButton name="pencil-outline" label={L.editFixed} onPress={() => a.open({ k: 'prepare' })} />}
        </View>
        <View aria-hidden style={{ flexDirection: 'row', gap: 3, height: 10, marginTop: 4 }}>{bar.map(([u, p, bg]) => <View key={u} style={{ flexGrow: p, flexBasis: 0, backgroundColor: bg, borderRadius: 5 }} />)}</View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>{bar.map(([u, p, bg]) => <View key={u} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: bg }} /><T style={{ flexShrink: 1 }}>{`${name(u)} ${L.percent(p)}`}</T></View>)}</View>
      </Card>}
      {s.lines.length > 0 && <Calculation s={s} />}
    </Page>
  );
}

export function ExpensesTab() {
  const a = useApp(), L = useL(), [f, setF] = useState<'tout' | 'fixe' | Category>('tout');
  const list = a.expenses.filter(e => (e.month === a.month || e.plan?.some(p => p.month === a.month)) && (f === 'tout' || e.category === f));
  const fixed = f === 'tout' || f === 'fixe' ? (a.data?.fixed ?? []) : [];
  const dated = list.filter(e => !e.plan), plans = list.filter(e => e.plan), days = [...new Set(dated.map(e => e.date))];
  const who = (e: Expense) => `${L.paidBy(a.name(e.paidBy))}, ${e.split === 'half' ? '50/50' : e.split === 'prorata' ? L.prorataLow : L.forWho(a.name(e.split))}`;
  const row = (e: Expense) => <Row key={e.id} icon={e.icon} title={e.label} detail={e.plan ? L.inTimes(e.plan.length, a.name(e.paidBy)) : who(e)} value={L.euro(e.amount)} pending={e.pending} onPress={() => a.open(e.plan ? { k: 'plan', id: e.id } : { k: 'form', id: e.id })} />;
  return (
    <Page fab={a.data?.settledAt ? undefined : { label: L.addExpense, onPress: () => a.open({ k: 'form' }) }}>
      <MonthHead />
      <Chips options={(['tout', 'fixe', 'courses', 'maison', 'loisirs'] as const).map(k => [k, L.filters[k]])} value={f} onChange={setF} />
      {days.map(d => <Group key={d} pad minor title={L.date(d)}>{dated.filter(e => e.date === d).map(row)}</Group>)}
      {plans.length > 0 && <Group pad minor title={L.instalments}>{plans.map(row)}</Group>}
      {fixed.length > 0 && <Group pad minor title={L.fixedBills}>{fixed.map(x => <Row key={x.id} icon={x.icon} title={x.label} detail={L.paidBy(a.name(x.paidBy))} value={L.euro(x.amount)} onPress={() => a.open({ k: 'prepare' })} />)}</Group>}
      {!list.length && !fixed.length && <Empty>{L.noExpense}</Empty>}
    </Page>
  );
}

export function Steps({ e }: { e: Expense }) {
  const t = useTheme(), { settled, month } = useApp();
  return <View style={{ flexDirection: 'row', gap: 4, height: 10 }}>{e.plan!.map(p => <View key={p.month} style={{ flexGrow: p.amount, flexBasis: 0, borderRadius: 5, backgroundColor: settled(p.month) ? t.primary : p.month === month ? t.accent : '#fff', borderWidth: settled(p.month) || p.month === month ? 0 : 1.5, borderColor: t.muted }} />)}</View>;
}
const Empty = ({ children }: { children: string }) => <Card><T k="small">{children}</T></Card>;
export const remaining = (e: Expense, settled: (m: string) => boolean) => (e.plan ?? []).filter(p => !settled(p.month)).reduce((s, p) => s + p.amount, 0);

export function LaterTab() {
  const a = useApp(), L = useL(), plans = a.expenses.filter(e => e.plan && remaining(e, a.settled) > 0), later = a.expenses.filter(e => !e.plan && !e.month), done = a.expenses.filter(e => e.plan && !remaining(e, a.settled));
  return (
    <Page>
      <Head title={L.toSettle} right={<AccountButton />} />
      <T k="head">{L.instalments}</T>
      {!plans.length && <Empty>{L.noPlan}</Empty>}
      {plans.map(e => { const n = e.plan!.filter(p => a.settled(p.month)).length; return <Card key={e.id}><Row icon={e.icon} title={e.label} detail={L.planProgress(n, e.plan!.length)} value={L.euro(remaining(e, a.settled))} onPress={() => a.open({ k: 'plan', id: e.id })} /><Steps e={e} /></Card>; })}
      <T k="head">{L.noDate}</T>
      {!later.length && <Empty>{L.nothingWaiting}</Empty>}
      {later.map(e => <Card key={e.id}><Row icon={e.icon} title={e.label} detail={L.paidBy(a.name(e.paidBy))} value={L.euro(e.amount)} onPress={() => a.open({ k: 'form', id: e.id })} />{!a.settled(a.month) && <Button kind="outline" label={L.settleIn(L.monthIn(a.month))} onPress={() => a.run(patchExpense(a.cid, e.id, { month: a.month }))} />}</Card>)}
      {done.length > 0 && <Group pad title={L.done}>{done.map(e => <Row key={e.id} icon={e.icon} title={e.label} detail={L.doneIn(L.monthIn(e.plan!.at(-1)!.month))} value={L.euro(e.amount)} onPress={() => a.open({ k: 'plan', id: e.id })} />)}</Group>}
    </Page>
  );
}

export function MineTab() {
  const a = useApp(), L = useL(), t = useTheme(), [who, setWho] = useState(a.uid), mine = who === a.uid, saved = a.vault[a.month] ?? 0;
  const [txt, setTxt] = useState(''), [err, setErr] = useState('');
  useEffect(() => { setTxt(saved ? L.dec(saved) : ''); setErr(''); }, [saved, a.month, L]);
  const c = summarize(a.month, a.data, a.expenses, a.uid, a.other).cost[who], salary = a.data?.salaries[who] ?? 0;
  const vals = [c.common, c.leisure, c.plan, mine ? saved : 0], rest = salary - vals.reduce((s, v) => s + v, 0), whole = Math.max(salary, salary - rest);
  const rows = L.parts.map((label, i) => ({ label, v: i < 4 ? vals[i] : rest, color: i < 4 ? t.chart[i] : REST })).filter((_, i) => mine || i !== 3);
  const pt = (x: number, r: number) => `${100 + r * Math.sin(x)} ${100 - r * Math.cos(x)}`;
  let at = 0;
  const arcs = whole > 0 ? rows.filter(r => r.v > 0).map(r => {
    const from = at, to = Math.min(from + (r.v / whole) * 2 * Math.PI, 2 * Math.PI - 1e-4), big = to - from > Math.PI ? 1 : 0; at = to;
    return <Path key={r.label} fill={r.color} stroke="#fff" strokeWidth={2.5} d={`M${pt(from, 96)}A96 96 0 ${big} 1 ${pt(to, 96)}L${pt(to, 64)}A64 64 0 ${big} 0 ${pt(from, 64)}Z`} />;
  }) : null;
  const save = () => { const v = txt.trim() ? parseAmount(txt) : 0; if (v === null) return setErr(L.badAmount); setErr(''); a.run(saveVault(a.uid, a.month, v)); };
  return (
    <Page>
      <MonthHead />
      <Segment fill options={[a.uid, a.other].map(v => ({ v, label: a.name(v) }))} value={who} onChange={setWho} />
      {whole > 0 ? <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={210} height={210} viewBox="0 0 200 200" accessibilityLabel={L.breakdown(a.name(who))}>{arcs}</Svg>
        <View style={{ position: 'absolute', alignItems: 'center' }}><T k="small">{rest < 0 ? L.over : L.left}</T><T k="title" style={{ fontSize: 23 }}>{L.euro(Math.abs(rest))}</T></View>
      </View> : <T k="small">{L.needSalary}</T>}
      <Group pad>{rows.map(r => <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}><View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: r.color }} /><T style={{ flex: 1 }}>{r.label}</T><T k="strong">{L.euro(r.v)}</T></View>)}</Group>
      {mine ? <Card><T k="head">{L.vault}</T><T k="small">{L.vaultHint(L.euro(Object.values(a.vault).reduce((s, v) => s + v, 0)))}</T><Field label={L.vaultField(L.monthIn(a.month))} icon="piggy-bank" keyboardType="decimal-pad" value={txt} onChangeText={setTxt} style={{ backgroundColor: '#fff' }} />{err ? <Danger>{err}</Danger> : null}<Button kind="accent" label={L.vaultSave} onPress={save} /></Card>
        : <T k="small">{L.vaultPrivate(a.name(who))}</T>}
    </Page>
  );
}
