import { type ReactNode, useState } from 'react';
import { Linking, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import app from '../../app.json';
import { useApp } from '../app-context';
import { changePassword, deleteAccount, rename, saveProfile, sendBug } from '../data';
import { auth, signOut } from '../firebase';
import { useL } from '../lang';
import { useOnline } from '../online';
import { DANGER, PALETTES, useTheme } from '../theme';
import { Button, Danger, Field, GoogleLogo, Group, Head, Icon, Logo, Page, T } from '../ui';
import { useUpdate } from '../update';
import { LangToggle, useAction } from './Welcome';

type LineProps = { icon: string; title: string; detail?: string; color?: string; right?: ReactNode; onPress?: () => void; open?: boolean };
function Line({ icon, title, detail, color, right, onPress, open }: LineProps) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityState={open === undefined ? undefined : { expanded: open }} disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 10, minHeight: 60, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={22} color={color} /><View style={{ flex: 1, minWidth: 0 }}><T k="strong" color={color}>{title}</T>{detail ? <T k="small">{detail}</T> : null}</View>{right}
    </Pressable>
  );
}
function Section({ children, ...line }: LineProps & { children: ReactNode }) {
  const t = useTheme(), [open, setOpen] = useState(false);
  return <View><Line {...line} open={open} onPress={() => setOpen(!open)} right={<Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} color={t.muted} />} />{open && <View style={{ padding: 16, paddingTop: 4, gap: 12 }}>{children}</View>}</View>;
}
const ISSUES = 'https://github.com/Akkuun/Beaver/issues/new';
const white = { backgroundColor: '#fff' };

function Name() {
  const a = useApp(), L = useL(), [v, set] = useState(a.name(a.uid)), [ok, setOk] = useState(false), n = v.trim();
  return <Section icon="account" title={L.firstName} detail={a.name(a.uid)}>
    <Field label={L.firstName} value={v} onChangeText={x => { set(x); setOk(false); }} maxLength={30} style={white} />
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
    <Field label={L.currentPw} value={old} onChangeText={setOld} secureTextEntry autoCapitalize="none" autoComplete="current-password" style={white} />
    <Field label={L.newPw} value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" style={white} />
    <Field label={L.repeatPw} value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" autoComplete="new-password" style={white} />
    {error ? <Danger>{error}</Danger> : null}{ok && <T>{L.pwSaved}</T>}
    <Button label={L.changePw} disabled={busy || !old} onPress={save} />
  </Section>;
}
function Bug() {
  const a = useApp(), L = useL(), { width, height } = useWindowDimensions(), [v, set] = useState(''), [ok, setOk] = useState(false);
  const device = `${Platform.OS} ${Platform.Version ?? ''}, ${Math.round(width)} × ${Math.round(height)}`.replace(' ,', ',');
  return <Section icon="bug" title={L.bug} detail={L.bugDetail}>
    <Field label={L.bugField} value={v} onChangeText={x => { set(x); setOk(false); }} multiline maxLength={2000} style={white} />
    <T k="small">{L.bugSent(app.expo.version, device)}</T>
    {ok && <T>{L.thanks}</T>}
    <Button label={L.send} disabled={!v.trim()} onPress={() => { a.run(sendBug(a.uid, v.trim(), app.expo.version, device)); set(''); setOk(true); }} />
    <T k="small">{L.bugPublic}</T>
    <Button kind="outline" label={L.bugGithub} onPress={() => { Linking.openURL(`${ISSUES}?template=bug.yml&version=${encodeURIComponent(app.expo.version)}&device=${encodeURIComponent(device)}`).catch(() => {}); }} />
  </Section>;
}
function Update() {
  const L = useL(), t = useTheme(), { release, status, percent, check, install } = useUpdate();
  const detail = status === 'downloading' ? L.downloading(percent) : status === 'install-failed' ? L.installFailed : release ? L.updateReady(release.version)
    : status === 'checking' ? L.checking : status === 'check-failed' ? L.checkFailed : status === 'latest' ? L.upToDate(app.expo.version) : L.version(app.expo.version);
  return <Line icon="cellphone-arrow-down" title={release ? L.updateNow : L.checkUpdate} detail={detail} onPress={release ? install : check} right={<Icon name={release ? 'download' : 'refresh'} size={22} color={t.muted} />} />;
}
function Delete() {
  const a = useApp(), L = useL(), [pw, setPw] = useState(''), { busy, error, go } = useAction();
  return <Section icon="delete-outline" title={L.deleteAccount} color={DANGER}>
    <T>{L.deleteHint(a.name(a.other))}</T>
    {a.hasPassword ? <Field label={L.pwConfirm} value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" style={white} /> : <T>{L.googleConfirm}</T>}
    {error ? <Danger>{error}</Danger> : null}
    <Button kind="danger" icon={a.hasPassword ? undefined : <GoogleLogo />} label={L.deleteForever} disabled={busy || (a.hasPassword && !pw)} onPress={() => go(() => deleteAccount(a.uid, a.email, a.hasPassword ? pw : undefined))} />
  </Section>;
}

export function Account() {
  const a = useApp(), L = useL(), t = useTheme(), online = useOnline(), [ask, setAsk] = useState(false);
  return (
    <Page>
      <Head title={L.myAccount} onBack={a.close} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' }}><Logo size={46} color={t.accent} /></View>
        <View style={{ flex: 1, minWidth: 0 }}><T k="head">{a.name(a.uid)}</T><T k="small">{a.email}</T><T k="small">{L.coupleWith(a.name(a.other))}</T></View>
      </View>
      <Group title={L.preferences}>
        <Line icon="translate" title={L.language} right={<LangToggle />} />
        <View>
          <Line icon="palette-outline" title={L.colours} detail={L.palettes[Object.keys(PALETTES).find(k => PALETTES[k] === t)!]} />
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingBottom: 14 }}>
            {Object.entries(PALETTES).map(([k, p]) => <Pressable key={k} accessibilityRole="radio" accessibilityLabel={L.palettes[k]} accessibilityState={{ checked: p === t }} aria-checked={p === t} onPress={() => a.run(saveProfile(a.uid, { palette: k }))} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <View style={{ borderRadius: 20, borderWidth: 2.5, borderColor: p === t ? t.primary : 'transparent', padding: 3 }}>
                <View style={{ width: 54, height: 54, borderRadius: 14, backgroundColor: p.primary, alignItems: 'center', justifyContent: 'center' }}><Logo size={36} color={p.accent} /></View>
              </View>
              <T k="small" color={p === t ? t.ink : undefined}>{L.palettes[k]}</T>
            </Pressable>)}
          </View>
        </View>
      </Group>
      <Group title={L.profile}><Name />{a.hasPassword && <Password />}</Group>
      <Group title={L.help}>
        <Update />
        <Bug />
        <Line icon={online ? 'cloud-check-outline' : 'cloud-off-outline'} title={online ? L.online : L.offline} detail={a.pending ? L.nPending(a.pending) : L.nonePending} />
      </Group>
      <Group title={L.session}>
        {ask ? <View style={{ padding: 16, gap: 12 }}><T>{L.signOutWarn(a.pending)}</T><Button label={L.signOutAnyway} onPress={() => signOut(auth)} /><Button kind="outline" label={L.stay} onPress={() => setAsk(false)} /></View>
          : <Line icon="logout" title={L.signOut} onPress={() => (a.pending ? setAsk(true) : signOut(auth))} />}
        <Delete />
      </Group>
      <T k="small" style={{ textAlign: 'center' }}>{L.version(app.expo.version)}</T>
    </Page>
  );
}
