import { type ReactNode, useState } from 'react';
import { Linking, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import app from '../../app.json';
import { useApp } from '../app-context';
import { changePassword, deleteAccount, rename, saveProfile, sendBug } from '../data';
import { auth, signOut } from '../firebase';
import { useL } from '../lang';
import { useOnline } from '../online';
import { PALETTES, useTheme } from '../theme';
import { Button, Card, Danger, Field, GoogleLogo, Head, Icon, Logo, Page, T } from '../ui';
import { LangChips, useAction } from './Welcome';

function Section({ icon, title, detail, children }: { icon: string; title: string; detail?: string; children: ReactNode }) {
  const t = useTheme(), [open, setOpen] = useState(false);
  return (
    <View style={{ backgroundColor: t.surface, borderRadius: 18 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, minHeight: 60 }}>
        <Icon name={icon} /><View style={{ flex: 1 }}><T k="strong">{title}</T>{detail ? <T k="small">{detail}</T> : null}</View><Icon name={open ? 'chevron-up' : 'chevron-down'} />
      </Pressable>
      {open && <View style={{ padding: 16, paddingTop: 0, gap: 12 }}>{children}</View>}
    </View>
  );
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
function Delete() {
  const a = useApp(), L = useL(), [pw, setPw] = useState(''), { busy, error, go } = useAction();
  return <Section icon="delete-outline" title={L.deleteAccount}>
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
      <T k="head">{L.language}</T>
      <LangChips />
      <T k="head">{L.colours}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {Object.entries(PALETTES).map(([k, p]) => <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: p === t }} onPress={() => a.run(saveProfile(a.uid, { palette: k }))} style={{ width: '47%', flexGrow: 1, borderRadius: 18, borderWidth: 3, borderColor: p === t ? p.primary : 'transparent', padding: 5 }}>
          <View style={{ height: 72, borderRadius: 11, overflow: 'hidden', flexDirection: 'row' }}><View style={{ flex: 2, backgroundColor: p.primary, alignItems: 'center', justifyContent: 'center' }}><Logo size={48} color={p.accent} /></View><View style={{ flex: 1, backgroundColor: p.accent }} /><View style={{ flex: 1, backgroundColor: p.surface }} /></View>
          <T k={p === t ? 'strong' : 'text'} style={{ textAlign: 'center' }}>{p === t ? L.chosen(L.palettes[k]) : L.palettes[k]}</T>
        </Pressable>)}
      </View>
      <T k="head">{L.profile}</T>
      <Name />{a.hasPassword && <Password />}
      <T k="head">{L.help}</T>
      <Bug />
      <Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name={online ? 'cloud-check' : 'cloud-off-outline'} /><View style={{ flex: 1 }}><T k="strong">{online ? L.online : L.offline}</T><T k="small">{a.pending ? L.nPending(a.pending) : L.nonePending}</T></View></View></Card>
      <T k="head">{L.session}</T>
      {ask ? <Card><T>{L.signOutWarn(a.pending)}</T><Button label={L.signOutAnyway} onPress={() => signOut(auth)} /><Button kind="outline" label={L.stay} onPress={() => setAsk(false)} /></Card>
        : <Button kind="outline" label={L.signOut} onPress={() => (a.pending ? setAsk(true) : signOut(auth))} />}
      <Delete />
      <T k="small" style={{ textAlign: 'center' }}>{L.version(app.expo.version)}</T>
    </Page>
  );
}
