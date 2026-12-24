import { useState } from 'react';
import { ScrollView, Share, View } from 'react-native';
import { createCouple, joinCouple, saveProfile, signInGoogle, signUp } from '../data';
import { auth, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from '../firebase';
import { errorText, LANG_NAMES } from '../i18n';
import { useL, useLang } from '../lang';
import { useOnline } from '../online';
import { Banner, CodeLog, useLook } from '../scene';
import { useTheme } from '../theme';
import { Action, Button, Card, Danger, Field, Flag, GoogleLogo, Link, Or, Page, Segment, T } from '../ui';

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
const Brand = () => {
  const L = useL(), { ink } = useLook();
  return <Banner h={230} beaver><View style={{ maxWidth: 440, width: '100%', alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12 }}><LangToggle /><T k="huge" color={ink}>Beaver</T><T color={ink}>{L.tagline}</T></View></Banner>;
};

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
    <Page narrow banner={<Brand />}>
      {create && <Field label={L.firstName} icon="account" value={name} onChangeText={setName} autoComplete="given-name" />}
      <Field label={L.email} icon="email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label={L.password} icon="lock" value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" autoComplete={create ? 'new-password' : 'current-password'} onSubmitEditing={submit} />
      {!create && <View style={{ alignItems: 'flex-end', marginTop: -14 }}><Link label={L.forgot} disabled={busy} onPress={forgot} /></View>}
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
    <Page narrow banner={<Brand />}>
      {!name && <Field label={L.firstName} value={who} onChangeText={setWho} />}
      <Card><T k="head">{L.firstQ}</T><T>{L.firstHint}</T><Button label={L.createCouple} disabled={busy} onPress={() => act(n => createCouple(uid, n))} /></Card>
      <Card><T k="head">{L.codeQ}</T><Field label={L.codeField} value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={8} /><Button label={L.join} disabled={busy} onPress={() => act(n => joinCouple(uid, n, code))} /></Card>
      {error ? <Danger>{error}</Danger> : null}
      <View style={{ alignItems: 'center' }}><Link label={L.signOut} onPress={() => signOut(auth)} /></View>
    </Page>
  );
}

const SITE = 'https://akkuun.github.io/Beaver/join.html';
/** En attente de l’autre. On peut aussi saisir son code : les deux ont pu créer un couple chacun de leur côté. */
export function Waiting({ uid, name, code }: { uid: string; name: string; code: string }) {
  const [theirs, setTheirs] = useState(''), { busy, error, go } = useAction();
  const L = useL(), t = useTheme(), look = useLook(), box = { width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 20 } as const;
  return (
    <View style={{ flex: 1, backgroundColor: look.colors.water }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Banner h={250} beaver><View style={{ ...box, paddingTop: 12, gap: 8 }}><LangToggle /><T k="title" color={look.ink} style={{ fontSize: 30, lineHeight: 35 }}>{L.waitTitle}</T></View></Banner>
        <View style={{ ...box, paddingVertical: 20, gap: 16 }}>
          <T color="#fff">{L.waitHint}</T>
          <View accessible accessibilityLabel={`${L.yourCode} : ${code}`}><CodeLog code={code} /></View>
          <View style={{ flexDirection: 'row' }}><Action full icon="share-variant" label={L.sendCode} onPress={() => { Share.share({ message: L.shareCode(code, `${SITE}#${code}`) }).catch(() => {}); }} /></View>
          <View style={{ backgroundColor: t.bg, borderRadius: 18, padding: 16, gap: 12 }}>
            <T k="head">{L.codeQ}</T><T k="small">{L.codeHint}</T>
            <Field label={L.codeField} value={theirs} onChangeText={setTheirs} autoCapitalize="characters" autoCorrect={false} maxLength={8} />
            {error ? <Danger>{error}</Danger> : null}
            <Button label={L.join} disabled={busy || theirs.trim().length < 8 || theirs.trim().toUpperCase() === code} onPress={() => go(() => joinCouple(uid, name, theirs))} />
          </View>
          <View style={{ alignItems: 'center' }}><Link label={L.signOut} color="#fff" onPress={() => signOut(auth)} /></View>
        </View>
      </ScrollView>
    </View>
  );
}
