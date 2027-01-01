import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useApp } from '../app-context';
import { type Category, debtOf, type Expense, type Fixed, type Habit, habitKey, habits, isOwn, makePlan, monthData, monthOf, parseAmount, replan, settleNow, type Split } from '../calc';
import { addSource, patchExpense, removeExpense, saveExpense, saveMonth } from '../data';
import { errorText } from '../i18n';
import { DEFAULT_SOURCES, ICONS } from '../icons';
import { useL } from '../lang';
import { CutLog } from '../scene';
import { useTheme } from '../theme';
import { Button, Card, Danger, Field, Group, Head, Icon, IconButton, Label, Link, Page, Row, Segment, T, Tile } from '../ui';
import { remaining, Steps } from './Tabs';

function Percents({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const L = useL(), t = useTheme(), sum = value.reduce((s, x) => s + (Number(x) || 0), 0);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {value.map((x, i) => <Field key={i} label={L.monthPart(i + 1)} suffix="%" keyboardType="number-pad" maxLength={3} value={x} onChangeText={v => onChange(value.map((y, j) => (j === i ? v.replace(/\D/g, '') : y)))} style={{ width: '30%', flexGrow: 1 }} />)}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><T k="small" color={sum === 100 ? undefined : t.danger}>{sum === 100 ? L.total100 : L.totalNot(sum)}</T></View>
        <IconButton name="plus" label={L.addMonth} onPress={() => onChange([...value, String(Math.max(0, 100 - sum))])} />
        {value.length > 1 && <IconButton name="minus" label={L.removeMonth} onPress={() => { const v = value.slice(0, -1), s = v.slice(0, -1).reduce((x, y) => x + (Number(y) || 0), 0); onChange([...v.slice(0, -1), String(Math.max(0, 100 - s))]); }} />}
      </View>
    </View>
  );
}
export function Remove({ onYes, label }: { onYes: () => void; label?: string }) {
  const L = useL(), t = useTheme(), [ask, set] = useState(false);
  return ask ? <View style={{ gap: 8 }}><Button kind="danger" label={L.confirmDelete} onPress={onYes} /><Button kind="outline" label={L.keep} onPress={() => set(false)} /></View> : <View style={{ alignItems: 'center' }}><Link color={t.danger} label={label ?? L.deleteExpense} onPress={() => set(true)} /></View>;
}

function SourcePicker({ value, onPick, onBack }: { value: string; onPick: (s: { name: string; icon: string; category?: Category }) => void; onBack: () => void }) {
  const a = useApp(), L = useL(), [q, setQ] = useState(''), [icon, setIcon] = useState<string>(ICONS[0]);
  const all: { name: string; icon: string; category?: Category }[] = [...a.sources, ...DEFAULT_SOURCES.map(s => ({ ...s, name: L.sources[s.name] ?? s.name }))], k = q.trim().toLowerCase();
  const list = all.filter(s => s.name.toLowerCase().includes(k)), exact = all.some(s => s.name.toLowerCase() === k);
  const grid = { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 } as const;
  return (
    <Page>
      <Head title={L.where} onBack={onBack} />
      <Field label={L.searchSource} icon="magnify" value={q} onChangeText={setQ} />
      <View style={grid}>{list.map(s => <Pressable key={s.name} accessibilityRole="button" onPress={() => onPick(s)} style={{ width: '33.33%', alignItems: 'center', gap: 4 }}><Tile name={s.icon} size={58} on={s.name === value} /><T k="small" style={{ textAlign: 'center' }}>{s.name}</T></Pressable>)}</View>
      {k && !exact ? <Card><T k="head">{L.createSourceQ(q.trim())}</T><T k="small">{L.chooseIcon}</T><View style={grid}>{ICONS.map(i => <Pressable key={i} accessibilityRole="button" accessibilityLabel={i} onPress={() => setIcon(i)} style={{ width: '16.66%', alignItems: 'center' }}><Tile name={i} on={i === icon} size={44} /></Pressable>)}</View><Button label={L.createSource} onPress={() => { const s = { name: q.trim(), icon }; a.run(addSource(a.cid, s)); onPick(s); }} /></Card> : null}
    </Page>
  );
}

/** Un geste remplit tout le formulaire ; il ne reste souvent que le montant à taper. */
function Usual({ list, current, onPick }: { list: Habit[]; current: string; onPick: (h: Habit) => void }) {
  const a = useApp(), L = useL(), t = useTheme();
  const how = (h: Habit) => [h.source && h.source !== h.label ? h.source : '', h.split === 'half' ? '50/50' : h.split === 'prorata' ? L.prorataLow : L.forWho(a.name(h.split)), h.amount ? L.euro(h.amount) : ''].filter(Boolean).join(', ');
  return (
    <View style={{ gap: 8 }}><Label>{L.usual}</Label>
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
        {list.map(h => { const key = h.label + h.source + h.split, on = key === current; return (
          <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${h.label}, ${how(h)}`} onPress={() => onPick(h)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingLeft: 9, paddingRight: 16, borderRadius: 18, borderWidth: 1.5, borderColor: on ? t.primary : t.line, opacity: pressed ? 0.6 : 1 })}>
            <Tile name={h.icon} on={on} size={40} /><View><T k="strong">{h.label}</T><T k="small">{how(h)}</T></View>
          </Pressable>
        ); })}
      </ScrollView>
    </View>
  );
}

type When = 'now' | 'later' | 'plan';
export function ExpenseForm({ id, own: forMe, usual: from }: { id?: string; own?: boolean; usual?: string }) {
  const a = useApp(), L = useL(), t = useTheme(), old = a.expenses.find(e => e.id === id), today = new Date();
  const [ready] = useState(() => (from ? habits(a.expenses, a.uid, 60).find(h => habitKey(h) === from) : undefined)), start = old ?? ready; // venue du widget : tout est rempli, sauf souvent le montant
  const started = !!old?.plan?.some(p => a.settled(p.month)); // un remboursement a déjà été viré : le montant ne bouge plus
  const [amount, setAmount] = useState(L.dec(start?.amount ?? 0)), [label, setLabel] = useState(start?.label ?? ''), [src, setSrc] = useState({ name: start?.source ?? '', icon: start?.icon ?? 'tag' });
  const [cat, setCat] = useState<Category>(start?.category ?? 'courses'), [paidBy, setPaidBy] = useState(old?.paidBy ?? a.uid), [split, setSplit] = useState<Split>(start?.split ?? (forMe ? a.uid : 'half'));
  const [whenPick, setWhen] = useState<When>(old ? (old.plan ? 'plan' : old.month ? 'now' : 'later') : 'now');
  const own = !started && isOwn({ paidBy, split, plan: null }), when: When = own ? 'now' : whenPick; // perso : rien à régler, donc compté tout de suite
  const [day, setDay] = useState(old ? String(Number(old.date.slice(8))) : a.month === monthOf(today) ? String(today.getDate()) : '1');
  const [pc, setPc] = useState<string[]>(['25', '35', '40']), [pick, setPick] = useState(false), [err, setErr] = useState('');
  const usual = useMemo(() => (id ? [] : habits(a.expenses, a.uid)), [id, a.expenses, a.uid]), [auto, setAuto] = useState(!!ready?.amount);
  const repeat = (h: Habit) => { setLabel(h.label); setSrc({ name: h.source, icon: h.icon }); setCat(h.category); setPaidBy(a.uid); setSplit(h.split); setErr(''); if (!amount || auto) { setAmount(L.dec(h.amount ?? 0)); setAuto(!!h.amount); } };
  if (id && !old) return <Page><Head title={L.deleted} onBack={a.close} /></Page>;
  const target = old?.month ?? a.month;
  if (old && a.locked(old)) return <Page><Head title={old.label} onBack={a.close} /><T k="big">{L.euro(old.amount)}</T><T>{L.lockedHint(L.monthIn(old.month!))}</T></Page>;
  if (pick) return <SourcePicker value={src.name} onBack={() => setPick(false)} onPick={s => { setSrc(s); if (s.category && !old) setCat(s.category); if (!label.trim() || label === src.name) setLabel(s.name); setPick(false); }} />;
  const other = paidBy === a.uid ? a.other : a.uid, cents = parseAmount(amount), due = cents ? debtOf({ amount: cents, paidBy, split }, other, monthData(a.months, target)) : 0;
  const share = (u: string) => (u === other ? due : (cents ?? 0) - due);
  const base = when === 'later' && old && !old.month ? old.date.slice(0, 7) : target;
  const save = () => {
    if (!cents) return setErr(L.badExpense);
    if (!label.trim()) return setErr(L.needLabel);
    if (own && paidBy !== a.uid) return setErr(L.ownOther(a.name(paidBy)));
    const d = Number(day), last = new Date(Number(base.slice(0, 4)), Number(base.slice(5)), 0).getDate();
    if (!Number.isInteger(d) || d < 1 || d > last) return setErr(L.badDay(last));
    if (when !== 'later' && !started && !own && a.settled(target)) return setErr(L.alreadyDone(L.monthIn(target)));
    let plan = started ? old!.plan : null;
    if (when === 'plan' && !started) {
      if (!due) return setErr(L.owesNothingHere(a.name(other)));
      try { plan = makePlan(due, pc.map(Number), target); } catch (e) { return setErr(errorText(L, e)); }
      if (plan.some(p => a.settled(p.month))) return setErr(L.errors['month-taken']);
    }
    const e: Expense = { id: id ?? '', label: label.trim(), source: src.name, icon: src.icon, amount: cents, category: cat, paidBy, split, date: `${base}-${String(d).padStart(2, '0')}`, month: when === 'later' ? null : target, plan };
    a.run(saveExpense(a, e, old)); a.close();
  };
  const people = [a.uid, a.other].map(v => ({ v, label: a.name(v) }));
  return (
    <Page footer={<>
      {err ? <Danger>{err}</Danger> : null}
      {cents && !started ? <View><T k="strong">{own ? L.ownNote : due ? L.willOwe(a.name(other), L.euro(due)) : L.owesNothing(a.name(other))}</T><T k="small">{own ? L.ownCounted(L.monthIn(target)) : when === 'later' ? L.countedLater : when === 'plan' ? L.spreadFrom(L.monthIn(target)) : L.inTransfer(L.monthIn(target))}</T></View> : null}
      <Button label={old ? L.save : L.submitExpense} onPress={save} />
    </>}>
      <Head title={old ? L.editExpense : L.newExpense} onBack={a.close} />
      {started ? <T>{L.planLocked}</T> : <Field big suffix="€" label={L.amountShort} keyboardType="decimal-pad" value={amount} onChangeText={v => { setAmount(v); setAuto(false); }} autoFocus={!old} placeholder={L.zero} />}
      {usual.length > 0 && <Usual list={usual} current={label + src.name + split} onPick={repeat} />}
      {cents ? <View style={{ gap: 8 }}>
        <CutLog parts={[{ size: share(a.uid), kind: 'oak' }, { size: share(a.other), kind: 'birch' }]} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>{[a.uid, a.other].map(u => <T key={u} style={{ flexShrink: 1 }}>{`${a.name(u)} ${L.euro(share(u))}`}</T>)}</View>
      </View> : null}
      <View style={{ gap: 6 }}><Label>{L.source}</Label><Pressable accessibilityRole="button" onPress={() => setPick(true)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingLeft: 12, borderRadius: 14, borderWidth: 1.5, borderColor: t.line, opacity: pressed ? 0.6 : 1 })}>
        <Tile name={src.icon} /><View style={{ flex: 1 }}><T>{src.name || L.chooseSource}</T></View><Icon name="chevron-right" />
      </Pressable></View>
      <View style={{ flexDirection: 'row', gap: 12 }}><Field label={L.name} value={label} onChangeText={setLabel} style={{ flex: 1 }} /><Field label={L.day} keyboardType="number-pad" maxLength={2} value={day} onChangeText={setDay} style={{ width: 84 }} /></View>
      <Segment fill label={L.category} options={(['courses', 'maison', 'loisirs'] as const).map(v => ({ v, label: L.filters[v] }))} value={cat} onChange={setCat} />
      {!started && <>
        <Segment fill label={L.paidByField} options={people} value={paidBy} onChange={setPaidBy} />
        <Segment fill label={L.whoFor} options={[{ v: 'half', label: '50/50' }, ...people, { v: 'prorata', label: L.prorata }]} value={split as string} onChange={setSplit} />
        {!own && <Segment<When> fill label={L.whenField} options={[{ v: 'now', label: L.month(target) }, { v: 'later', label: L.later }, { v: 'plan', label: L.several }]} value={when} onChange={setWhen} />}
        {when === 'plan' && <Card><Percents value={pc} onChange={setPc} /></Card>}
      </>}
      {old && !started && <Remove onYes={() => { a.run(removeExpense(a, old)); a.close(); }} />}
    </Page>
  );
}

export function PlanPage({ id }: { id: string }) {
  const a = useApp(), L = useL(), e = a.expenses.find(x => x.id === id), [edit, setEdit] = useState(false), [pc, setPc] = useState(['50', '50']), [err, setErr] = useState('');
  if (!e?.plan) return <Page><Head title={L.deleted} onBack={a.close} /></Page>;
  const rest = remaining(e, a.settled), other = e.paidBy === a.uid ? a.other : a.uid, can = rest > 0 && !a.settled(a.month), n = e.plan.length;
  const only = e.plan.filter(p => !a.settled(p.month)).every(p => p.month === a.month);
  const set = (f: () => Expense['plan']) => {
    try { const plan = f(); if (new Set(plan!.map(p => p.month)).size !== plan!.length) throw new Error('month-taken'); setErr(''); setEdit(false); a.run(patchExpense(a, e, { plan })); } catch (x) { setErr(errorText(L, x)); }
  };
  return (
    <Page>
      <Head title={e.label} onBack={a.close} right={<IconButton name="pencil" label={L.editExpense} onPress={() => a.open({ k: 'form', id })} />} />
      <Card>
        <Row icon={e.icon} title={L.euro(e.amount) + (e.source ? `, ${e.source}` : '')} detail={L.paidRepaid(a.name(e.paidBy), a.name(other))} />
        <T k="title">{rest ? L.remaining(L.euro(rest)) : L.allRepaid}</T>
        <Steps e={e} />
        <T k="small">{rest ? L.remainingHint : L.closed}</T>
      </Card>
      <Group>{e.plan.map((p, i) => <Row key={p.month} icon={a.settled(p.month) ? 'check-circle' : 'clock-outline'} title={L.nOf(L.month(p.month, true), i + 1, n)} detail={a.settled(p.month) ? L.transferredShort : p.month < monthOf(new Date()) ? L.late : p.month === a.month ? L.thisTransfer : L.planned} value={L.euro(p.amount)} />)}</Group>
      {can && !only && <Button label={L.settleRest(L.monthIn(a.month))} onPress={() => set(() => settleNow(e.plan!, a.month, a.settled))} />}
      {can && !edit && <Button kind="outline" label={L.editParts} onPress={() => setEdit(true)} />}
      {can && edit && <Card><T k="strong">{L.splitFrom(L.euro(rest), L.monthIn(a.month))}</T><Percents value={pc} onChange={setPc} /><Button label={L.apply} onPress={() => set(() => replan(e.plan!, pc.map(Number), a.month, a.settled))} /></Card>}
      {err ? <Danger>{err}</Danger> : null}
    </Page>
  );
}

type Draft = Omit<Fixed, 'amount'> & { amount: string };
export function Prepare() {
  const a = useApp(), L = useL(), from = a.data, prev = from?.copiedFrom;
  const make = (label: string, icon: string): Draft => ({ id: `${Date.now()}${Math.random().toString(36).slice(2, 6)}`, label, icon, amount: '', paidBy: a.uid, split: 'prorata' });
  const [sal, setSal] = useState<Record<string, string>>(() => Object.fromEntries([a.uid, a.other].map(u => [u, L.dec(from?.salaries[u] ?? 0)])));
  const [fixed, setFixed] = useState<Draft[]>(() => from ? from.fixed.map(f => ({ ...f, amount: L.dec(f.amount) })) : [make(L.fixedDefaults[0], 'home'), make(L.fixedDefaults[1], 'flash'), make(L.fixedDefaults[2], 'wifi')]);
  const [err, setErr] = useState('');
  const edit = (id: string, p: Partial<Draft>) => setFixed(fixed.map(f => (f.id === id ? { ...f, ...p } : f)));
  if (a.data?.settledAt) return <Page><Head title={L.month(a.month)} onBack={a.close} /><T>{L.monthLocked}</T></Page>;
  const save = () => {
    const num = (s: string) => (s.trim() ? parseAmount(s) : 0), s = [a.uid, a.other].map(u => [u, num(sal[u])] as const), f = fixed.map(x => ({ ...x, label: x.label.trim(), amount: num(x.amount) }));
    if (s.some(x => x[1] === null) || f.some(x => x.amount === null)) return setErr(L.badFixed);
    if (f.some(x => !x.label)) return setErr(L.needFixedName);
    a.run(saveMonth(a.cid, a.month, { salaries: Object.fromEntries(s) as Record<string, number>, fixed: f as Fixed[] })); a.close();
  };
  return (
    <Page footer={<>{err ? <Danger>{err}</Danger> : null}<Button label={a.data ? L.save : L.openMonth(L.monthIn(a.month))} onPress={save} /></>}>
      <Head title={(a.data ? L.editMonth : L.prepareMonth)(L.monthIn(a.month))} onBack={a.close} />
      {prev && <T k="small">{L.copiedFrom(L.monthIn(prev))}</T>}
      {[a.uid, a.other].map(u => <Field key={u} label={L.salaryOf(a.name(u))} suffix="€" icon="cash" keyboardType="decimal-pad" value={sal[u]} onChangeText={v => setSal({ ...sal, [u]: v })} />)}
      <View><T k="head">{L.fixedBills}</T><T k="small">{L.fixedHint}</T></View>
      {fixed.map(f => <Card key={f.id}>
        <View style={{ flexDirection: 'row', gap: 12 }}><Field label={L.name} icon={f.icon} value={f.label} onChangeText={label => edit(f.id, { label })} style={{ flex: 1.2 }} /><Field label={L.amountShort} suffix="€" keyboardType="decimal-pad" value={f.amount} onChangeText={amount => edit(f.id, { amount })} style={{ flex: 1 }} /></View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}><View style={{ flex: 1 }}><Segment fill label={L.paidByField} options={[a.uid, a.other].map(v => ({ v, label: a.name(v) }))} value={f.paidBy} onChange={paidBy => edit(f.id, { paidBy })} /></View><IconButton name="delete-outline" label={L.remove(f.label)} onPress={() => setFixed(fixed.filter(x => x.id !== f.id))} /></View>
      </Card>)}
      <Button kind="outline" label={L.addFixed} onPress={() => setFixed([...fixed, make('', 'receipt-text')])} />
    </Page>
  );
}
