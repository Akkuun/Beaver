import { useState } from 'react';
import { Share, View } from 'react-native';
import { createCouple, joinCouple, saveProfile, signInGoogle, signUp } from '../data';
import { auth, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from '../firebase';
import { errorText, LANG_NAMES } from '../i18n';
import { useL, useLang } from '../lang';
import { useOnline } from '../online';
import { ON_ACCENT, useTheme } from '../theme';
import { Button, Card, Danger, Field, Flag, GoogleLogo, Icon, Link, Logo, Or, Page, Segment, T } from '../ui';

export function useAction() {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), online = useOnline(), L = useL();
  const go = async (f: () => Promise<unknown>) => {
    if (!online) return setError(L.errors.offline);
    setBusy(true); setError('');
    try { await f(); } catch (e) { if ((e as Error).message !== 'google-cancelled') setError(errorText(L, e)); }
    setBusy(false);
  };
  return { busy, error, setError, go };
}
export function LangToggle() {
  const { lang, setLang } = useLang();
  return <Segment options={LANG_NAMES.map(([v, name]) => ({ v, label: v.toUpperCase(), a11y: name, icon: <Flag code={v} /> }))} value={lang} onChange={setLang} />;
}
const Brand = () => <View style={{ alignItems: 'center', gap: 2, paddingTop: 8, paddingBottom: 16 }}><Logo size={96} /><T k="big">Beaver</T><T k="small" style={{ textAlign: 'center' }}>{useL().tagline}</T></View>;

export function SignIn() {
  const [create, setCreate] = useState(false), [name, setName] = useState(''), [email, setEmail] = useState(''), [pw, setPw] = useState(''), [sent, setSent] = useState(false);
  const { busy, error, setError, go } = useAction(), L = useL();
  const submit = () => {
    if (create && !name.trim()) return setError(L.needName);
    if (!email.trim() || !pw) return setError(L.needLogin);
    go(() => (create ? signUp(name.trim(), email.trim(), pw) : signInWithEmailAndPassword(auth, email.trim(), pw)));
  };
  const forgot = () => (email.trim() ? go(async () => { await sendPasswordResetEmail(auth, email.trim()); setSent(true); }) : setError(L.needEmail));
  return (
    <Page narrow>
      <LangToggle />
      <Brand />
      {create && <Field label={L.firstName} icon="account" value={name} onChangeText={setName} autoComplete="given-name" />}
      <Field label={L.email} icon="email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label={L.password} icon="lock" value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" autoComplete={create ? 'new-password' : 'current-password'} onSubmitEditing={submit} />
      {!create && <View style={{ alignItems: 'flex-end', marginTop: -10 }}><Link label={L.forgot} disabled={busy} onPress={forgot} /></View>}
      {error ? <Danger>{error}</Danger> : null}
      {sent && <T>{L.resetSent}</T>}
      <Button label={create ? L.createMine : L.signIn} onPress={submit} disabled={busy} />
      <Or label={L.or} />
      <Button kind="outline" icon={<GoogleLogo />} label={L.google} onPress={() => go(signInGoogle)} disabled={busy} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 6 }}>
        {!create && <T>{L.newHere}</T>}<Link label={create ? L.haveAccount : L.createAccount} onPress={() => { setCreate(!create); setError(''); }} />
      </View>
    </Page>
  );
}

export function PairUp({ uid, name }: { uid: string; name?: string }) {
  const [code, setCode] = useState(''), [who, setWho] = useState(name ?? ''), L = useL(), { busy, error, setError, go } = useAction();
  const act = (f: (n: string) => Promise<unknown>) => (who.trim() ? go(async () => { if (who.trim() !== name) await saveProfile(uid, { name: who.trim() }); await f(who.trim()); }) : setError(L.needName));
  return (
    <Page narrow>
      <LangToggle />
      <Brand />
      {!name && <Field label={L.firstName} value={who} onChangeText={setWho} />}
      <Card><T k="head">{L.firstQ}</T><T>{L.firstHint}</T><Button label={L.createCouple} disabled={busy} onPress={() => act(n => createCouple(uid, n))} /></Card>
      <Card><T k="head">{L.codeQ}</T><Field label={L.codeField} value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={8} style={{ backgroundColor: '#fff' }} /><Button kind="accent" label={L.join} disabled={busy} onPress={() => act(n => joinCouple(uid, n, code))} /></Card>
      {error ? <Danger>{error}</Danger> : null}
      <View style={{ alignItems: 'center' }}><Link label={L.signOut} onPress={() => signOut(auth)} /></View>
    </Page>
  );
}

const SITE = 'https://akkuun.github.io/Beaver/';
export function Waiting({ code }: { code: string }) {
  const L = useL(), t = useTheme();
  return (
    <Page narrow>
      <LangToggle />
      <View style={{ backgroundColor: t.primary, borderRadius: 26, paddingHorizontal: 20, paddingVertical: 28, alignItems: 'center', gap: 6 }}>
        <Logo size={84} color={t.accent} />
        <T k="title" color="#fff" style={{ textAlign: 'center', marginTop: 8 }}>{L.waitTitle}</T>
        <T color="#fff" style={{ textAlign: 'center' }}>{L.waitHint}</T>
        <View style={{ alignSelf: 'stretch', alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, paddingVertical: 14, marginTop: 12 }}>
          <T k="small">{L.yourCode}</T>
          <T k="big" style={{ letterSpacing: 4, fontSize: 36, textAlign: 'center' }}>{code}</T>
        </View>
      </View>
      <Button kind="accent" icon={<Icon name="share-variant" size={20} color={ON_ACCENT} />} label={L.sendCode} onPress={() => { Share.share({ message: L.shareCode(code, `${SITE}#${code}`) }).catch(() => {}); }} />
      <View style={{ alignItems: 'center' }}><Link label={L.signOut} onPress={() => signOut(auth)} /></View>
    </Page>
  );
}
