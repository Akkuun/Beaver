import { type ReactNode, useState } from 'react';
import { Linking, Platform, Pressable, Switch, useWindowDimensions, View } from 'react-native';
import app from '../../app.json';
import { useApp } from '../app-context';
import { book } from '../export';
import { hasWidget, shareFile } from '../share-file';
import { xlsx } from '../xlsx';
import { changePassword, deleteAccount, rename, saveProfile } from '../data';
import { FaceOf, useFace } from '../faces';
import { auth, signOut } from '../firebase';
import { useL } from '../lang';
import { useOnline } from '../online';
import { type Mode, useMode } from '../mode';
import { Banner, Sample, useLook } from '../scene';
import { PALETTES, useTheme } from '../theme';
import { Button, Danger, Field, GoogleLogo, Group, Icon, IconButton, Page, Segment, T } from '../ui';
import { useUpdate } from '../update';
import { LangToggle, useAction } from './Welcome';

type LineProps = { icon: string; title: string; detail?: string; color?: string; right?: ReactNode; onPress?: () => void; open?: boolean };
function Line({ icon, title, detail, color, right, onPress, open }: LineProps) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityState={open === undefined ? undefined : { expanded: open }} focusable={!!onPress} onPress={onPress ?? undefined} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, minHeight: 60, opacity: pressed && onPress ? 0.6 : 1 })}>
      <Icon name={icon} size={22} color={color} /><View style={{ flex: 1, minWidth: 0 }}><T k="strong" color={color}>{title}</T>{detail ? <T k="small">{detail}</T> : null}</View>{right}
    </Pressable>
  );
}
function Section({ children, ...line }: LineProps & { children: ReactNode }) {
  const t = useTheme(), [open, setOpen] = useState(false);
  return <View><Line {...line} open={open} onPress={() => setOpen(!open)} right={<Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} color={t.muted} />} />{open && <View style={{ paddingTop: 4, paddingBottom: 18, gap: 14 }}>{children}</View>}</View>;
}
const ISSUES = 'https://github.com/Akkuun/Beaver/issues/new';

function Name() {
  const a = useApp(), L = useL(), [v, set] = useState(a.name(a.uid)), [ok, setOk] = useState(false), n = v.trim();
  return <Section icon="account" title={L.firstName} detail={a.name(a.uid)}>
    <Field label={L.firstName} value={v} onChangeText={x => { set(x); setOk(false); }} maxLength={30} />
    {ok && <T>{L.nameSaved}</T>}
    <Button label={L.saveName} disabled={!n || n === a.name(a.uid)} onPress={() => { a.run(rename(a.cid, a.uid, n)); setOk(true); }} />
  </Section>;
}
function Password() {
  const a = useApp(), L = useL(), [old, setOld] = useState(''), [next, setNext] = useState(''), [again, setAgain] = useState(''), [ok, setOk] = useState(false), { busy, error, setError, go } = useAction();
  const save = () => {
    setOk(false);
    if (next.length < 6) return setError(L.pwShort);
    if (next !== again) return setError(L.pwDiffer);
    go(async () => { await changePassword(a.email, old, next); setOld(''); setNext(''); setAgain(''); setOk(true); });
  };
  return <Section icon="lock" title={L.password} detail={L.changeIt}>
    <Field label={L.currentPw} value={old} onChangeText={setOld} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
    <Field label={L.newPw} value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" />
    <Field label={L.repeatPw} value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" autoComplete="new-password" />
    {error ? <Danger>{error}</Danger> : null}{ok && <T>{L.pwSaved}</T>}
    <Button label={L.changePw} disabled={busy || !old} onPress={save} />
  </Section>;
}
function Issues() {
  const L = useL(), { width, height } = useWindowDimensions(), t = useTheme();
  const device = `${Platform.OS} ${Platform.Version ?? ''}, ${Math.round(width)} × ${Math.round(height)}`.replace(' ,', ',');
  const go = (query: string) => { Linking.openURL(`${ISSUES}?${query}`).catch(() => {}); }, out = <Icon name="open-in-new" size={20} color={t.muted} />;
  return <>
    <Line icon="bug" title={L.bug} detail={L.publicPage} right={out} onPress={() => go(`template=bug.yml&version=${encodeURIComponent(app.expo.version)}&device=${encodeURIComponent(device)}`)} />
    <View style={{ borderTopWidth: 1, borderColor: t.primary + '26' }}><Line icon="lightbulb-outline" title={L.idea} detail={L.publicPage} right={out} onPress={() => go('template=idea.yml')} /></View>
  </>;
}
function Update() {
  const L = useL(), t = useTheme(), { release, status, percent, check, install } = useUpdate();
  const detail = status === 'downloading' ? L.downloading(percent) : status === 'install-failed' ? L.installFailed : release ? L.updateReady(release.version)
    : status === 'checking' ? L.checking : status === 'check-failed' ? L.checkFailed : status === 'latest' ? L.upToDate(app.expo.version) : L.version(app.expo.version);
  return <Line icon="cellphone-arrow-down" title={release ? L.updateNow : L.checkUpdate} detail={detail} onPress={release ? install : check} right={<Icon name={release ? 'download' : 'refresh'} size={22} color={t.muted} />} />;
}
function Export() {
  const a = useApp(), L = useL(), t = useTheme(), { busy, error, go } = useAction(), d = new Date();
  const run = () => go(async () => {
    try { await shareFile(`Beaver-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xlsx(book(a, L))); }
    catch { throw new Error(L.exportFailed); }
  });
  return <><Line icon="file-excel-outline" title={L.exportExcel} detail={busy ? L.exporting : L.exportHint} onPress={busy ? undefined : run} right={<Icon name="share-variant" size={22} color={t.muted} />} />{error ? <Danger>{error}</Danger> : null}</>;
}
function Delete() {
  const a = useApp(), L = useL(), t = useTheme(), [pw, setPw] = useState(''), { busy, error, go } = useAction();
  return <Section icon="delete-outline" title={L.deleteAccount} color={t.danger}>
    <T>{L.deleteHint(a.name(a.other))}</T>
    {a.hasPassword ? <Field label={L.pwConfirm} value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" /> : <T>{L.googleConfirm}</T>}
    {error ? <Danger>{error}</Danger> : null}
    <Button kind="danger" icon={a.hasPassword ? undefined : <GoogleLogo />} label={L.deleteForever} disabled={busy || (a.hasPassword && !pw)} onPress={() => go(() => deleteAccount(a.uid, a.email, a.hasPassword ? pw : undefined))} />
  </Section>;
}

export function Account() {
  const a = useApp(), L = useL(), t = useTheme(), online = useOnline(), { ink } = useLook(), { mode, setMode } = useMode(), [ask, setAsk] = useState(false), face = useFace();
  return (
    <Page banner={<Banner h={160}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 6, paddingHorizontal: 8, minHeight: 54 }}><IconButton name="arrow-left" label={L.back} color={ink} onPress={a.close} /><T k="head" color={ink}>{L.myAccount}</T></View>
      <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 14 }}><Pressable accessibilityRole="button" accessibilityLabel={L.face} onPress={() => a.open({ k: 'face' })}><FaceOf ring uid={a.uid} size={64} /></Pressable><View style={{ flex: 1, minWidth: 0 }}><T k="title" color={ink}>{a.name(a.uid)}</T><T color={ink} lines={1}>{L.coupleWith(a.name(a.other))}</T></View></View>
    </Banner>}>
      <Group title={L.preferences}>
        <Line icon="translate" title={L.language} right={<LangToggle />} />
        <View style={{ paddingBottom: 14 }}><Line icon="theme-light-dark" title={L.appearance} /><Segment<Mode> fill options={(['auto', 'light', 'dark'] as const).map(v => ({ v, label: L.modes[v] }))} value={mode} onChange={setMode} /></View>
        <Line icon="bell-outline" title={L.reminder} detail={a.reminder.on && a.reminder.blocked ? L.remindBlocked : L.remindHint} onPress={a.reminder.on && a.reminder.blocked ? () => Linking.openSettings() : undefined} right={<Switch accessibilityLabel={L.reminder} value={a.reminder.on} onValueChange={a.reminder.set} trackColor={{ true: t.primary, false: t.soft }} thumbColor={a.reminder.on ? t.on : t.bg} />} />
        {hasWidget && <Line icon="widgets-outline" title={L.widget} detail={L.widgetHint} right={<Switch accessibilityLabel={L.widget} value={a.widget.amounts} onValueChange={a.widget.set} trackColor={{ true: t.primary, false: t.soft }} thumbColor={a.widget.amounts ? t.on : t.bg} />} />}
        <View>
          <Line icon="palette-outline" title={L.colours} detail={L.palettes[t.key]} />
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 6, paddingBottom: 14 }}>
            {Object.entries(PALETTES).map(([k, p]) => <Pressable key={k} accessibilityRole="radio" accessibilityLabel={L.palettes[k]} accessibilityState={{ checked: k === t.key }} aria-checked={k === t.key} onPress={() => a.run(saveProfile(a.uid, { palette: k }))} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <View style={{ borderRadius: 40, borderWidth: 2.5, borderColor: k === t.key ? t.primary : 'transparent', padding: 3 }}><Sample p={p} /></View>
              <T k="small" color={k === t.key ? t.ink : undefined}>{L.palettes[k]}</T>
            </Pressable>)}
          </View>
        </View>
      </Group>
      <Group title={L.profile}><Line icon="account-circle-outline" title={L.face} detail={L.animals[face(a.uid).animal]} right={<Icon name="chevron-right" size={22} color={t.muted} />} onPress={() => a.open({ k: 'face' })} /><Name />{a.hasPassword && <Password />}</Group>
      <Group title={L.yourData}><Export /></Group>
      <Group title={L.help}>
        <Update />
        <Issues />
        <Line icon={online ? 'cloud-check-outline' : 'cloud-off-outline'} title={online ? L.online : L.offline} detail={a.pending ? L.nPending(a.pending) : L.nonePending} />
      </Group>
      <Group title={L.session}>
        {ask ? <View style={{ paddingVertical: 16, gap: 12 }}><T>{L.signOutWarn(a.pending)}</T><Button label={L.signOutAnyway} onPress={() => signOut(auth)} /><Button kind="outline" label={L.stay} onPress={() => setAsk(false)} /></View>
          : <Line icon="logout" title={L.signOut} onPress={() => (a.pending ? setAsk(true) : signOut(auth))} />}
        <Delete />
      </Group>
      <T k="small" style={{ textAlign: 'center' }}>{`${a.email}\n${L.version(app.expo.version)}`}</T>
    </Page>
  );
}
