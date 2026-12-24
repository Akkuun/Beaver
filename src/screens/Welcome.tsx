import { useState } from 'react';
import { Share, View } from 'react-native';
import { createCouple, joinCouple, saveProfile, signInGoogle, signUp } from '../data';
import { auth, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from '../firebase';
import { errorText, LANG_NAMES } from '../i18n';
import { useL, useLang } from '../lang';
import { useOnline } from '../online';
import { Button, Card, Chips, Danger, Field, GoogleLogo, Logo, Page, T } from '../ui';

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
export function LangChips() {
  const { lang, setLang } = useLang();
  return <Chips options={LANG_NAMES} value={lang} onChange={setLang} />;
}
const Brand = () => <View style={{ alignItems: 'center', gap: 4, paddingVertical: 16 }}><Logo /><T k="big">Beaver</T><T k="small">{useL().tagline}</T></View>;

export function SignIn() {
  const [create, setCreate] = useState(false), [name, setName] = useState(''), [email, setEmail] = useState(''), [pw, setPw] = useState(''), [sent, setSent] = useState(false);
  const { busy, error, setError, go } = useAction(), L = useL();
  const submit = () => {
    if (create && !name.trim()) return setError(L.needName);
    if (!email.trim() || !pw) return setError(L.needLogin);
    go(() => (create ? signUp(name.trim(), email.trim(), pw) : signInWithEmailAndPassword(auth, email.trim(), pw)));
  };
  return (
    <Page>
      <Brand />
      {create && <Field label={L.firstName} value={name} onChangeText={setName} autoComplete="given-name" />}
      <Field label={L.email} icon="email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label={L.password} icon="lock" value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" autoComplete={create ? 'new-password' : 'current-password'} onSubmitEditing={submit} />
      {error ? <Danger>{error}</Danger> : null}
      {sent && <T>{L.resetSent}</T>}
      <Button label={create ? L.createMine : L.signIn} onPress={submit} disabled={busy} />
      <Button kind="outline" icon={<GoogleLogo />} label={L.google} onPress={() => go(signInGoogle)} disabled={busy} />
      <Button kind="outline" label={create ? L.haveAccount : L.createAccount} onPress={() => { setCreate(!create); setError(''); }} />
      {!create && <Button kind="outline" label={L.forgot} disabled={busy} onPress={() => (email.trim() ? go(async () => { await sendPasswordResetEmail(auth, email.trim()); setSent(true); }) : setError(L.needEmail))} />}
      <LangChips />
    </Page>
  );
}

export function PairUp({ uid, name }: { uid: string; name?: string }) {
  const [code, setCode] = useState(''), [who, setWho] = useState(name ?? ''), L = useL(), { busy, error, setError, go } = useAction();
  const act = (f: (n: string) => Promise<unknown>) => (who.trim() ? go(async () => { if (who.trim() !== name) await saveProfile(uid, { name: who.trim() }); await f(who.trim()); }) : setError(L.needName));
  return (
    <Page>
      <Brand />
      {!name && <Field label={L.firstName} value={who} onChangeText={setWho} />}
      <Card><T k="head">{L.firstQ}</T><T>{L.firstHint}</T><Button label={L.createCouple} disabled={busy} onPress={() => act(n => createCouple(uid, n))} /></Card>
      <Card><T k="head">{L.codeQ}</T><Field label={L.codeField} value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={8} style={{ backgroundColor: '#fff' }} /><Button kind="accent" label={L.join} disabled={busy} onPress={() => act(n => joinCouple(uid, n, code))} /></Card>
      {error ? <Danger>{error}</Danger> : null}
      <Button kind="outline" label={L.signOut} onPress={() => signOut(auth)} />
    </Page>
  );
}

export function Waiting({ code }: { code: string }) {
  const L = useL();
  return (
    <Page>
      <Brand />
      <Card><T k="head">{L.waitTitle}</T><T>{L.waitHint}</T><T k="big" style={{ textAlign: 'center', letterSpacing: 3, fontSize: 36 }}>{code}</T></Card>
      <Button kind="accent" label={L.sendCode} onPress={() => { Share.share({ message: L.shareCode(code) }).catch(() => {}); }} />
      <Button kind="outline" label={L.signOut} onPress={() => signOut(auth)} />
    </Page>
  );
}
