import { Onest_400Regular, Onest_600SemiBold, Onest_800ExtraBold } from '@expo-google-fonts/onest';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { memo, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { AppContext, type Ctx, LiveContext, type PageRef } from './src/app-context';
import { type Expense, isOwn, monthData, monthOf, readLink } from './src/calc';
import { restoreCouple, useStore, useUser } from './src/data';
import { errorText } from './src/i18n';
import { LangProvider, useL } from './src/lang';
import { OfflineBar } from './src/network';
import { FaceOf } from './src/faces';
import { css } from './src/scene';
import { Account } from './src/screens/Account';
import { ExpenseForm, PlanPage, Prepare } from './src/screens/Pages';
import { ExpensesTab, LaterTab, MineTab } from './src/screens/Tabs';
import { FacePage, JournalPage, LodgePage } from './src/screens/Lodge';
import { ForecastPage, ProjectPage } from './src/screens/More';
import { MonthTab } from './src/screens/Month';
import { PairUp, SignIn, Waiting } from './src/screens/Welcome';
import { ModeProvider, useDark } from './src/mode';
import { DANGER, paletteOf, SkyContext, ThemeContext, useTheme } from './src/theme';
import { Icon, Logo, Page, T } from './src/ui';
import { showWidget } from './src/share-file';
import { useReminder, useWidget } from './src/use-reminder';
import { UpdateBar, UpdateProvider } from './src/update';

const TABS = [['calendar-month', memo(MonthTab)], ['receipt-text', memo(ExpensesTab)], ['clock-outline', memo(LaterTab)], ['piggy-bank', memo(MineTab)]] as const;
type Sky = { bg: string; light: boolean } | null;
const Center = ({ children }: { children?: ReactNode }) => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}><Logo />{children}</View>;

function PageView({ page }: { page: PageRef }) {
  if (page.k === 'form') return <ExpenseForm key={page.id ?? page.usual ?? (page.own ? 'own' : 'new')} id={page.id} own={page.own} usual={page.usual} />;
  if (page.k === 'plan') return <PlanPage key={page.id} id={page.id} />;
  if (page.k === 'project') return <ProjectPage key={page.id ?? 'new'} id={page.id} />;
  if (page.k === 'forecast') return <ForecastPage />;
  if (page.k === 'lodge') return <LodgePage key={page.cat ?? ''} cat={page.cat} />;
  if (page.k === 'journal') return <JournalPage />;
  if (page.k === 'face') return <FacePage />;
  return page.k === 'prepare' ? <Prepare /> : <Account />;
}

/** Garde un onglet déjà ouvert : caché, il ne se redessine plus et ses animations s'arrêtent. Y revenir ne reconstruit donc rien. */
function Keep({ on, value, children }: { on: boolean; value: Ctx; children: ReactNode }) {
  const still = useReducedMotion(), last = useRef(value), setSky = useContext(SkyContext), sky = useRef<Sky>(null), shown = useRef(on), [live, setLive] = useState(on);
  if (on) last.current = value;
  // Chaque onglet retient sa couleur de ciel : la barre du haut la reprend sans le redessiner.
  const paint = useCallback((s: Sky) => { sky.current = s; if (shown.current) setSky(s); }, [setSky]);
  useEffect(() => { shown.current = on; if (!on) return; setSky(sky.current); return () => { shown.current = false; setSky(null); }; }, [on, setSky]);
  // Les animations s'arrêtent ou reprennent après le fondu, pour ne rien calculer pendant.
  useEffect(() => { const h = setTimeout(() => setLive(on), 260); return () => clearTimeout(h); }, [on]);
  return (
    <Animated.View pointerEvents={on ? 'auto' : 'none'} aria-hidden={!on} accessibilityElementsHidden={!on} importantForAccessibility={on ? 'auto' : 'no-hide-descendants'}
      style={[StyleSheet.absoluteFill, { opacity: on ? 1 : 0 }, !still && css({ transitionProperty: 'opacity', transitionDuration: on ? '180ms' : '0ms' })]}>
      <SkyContext.Provider value={paint}><LiveContext.Provider value={live}><AppContext.Provider value={last.current}>{children}</AppContext.Provider></LiveContext.Provider></SkyContext.Provider>
    </Animated.View>
  );
}
/** Une page glisse légèrement en arrivant. */
function Arrive({ children }: { children: ReactNode }) {
  const still = useReducedMotion();
  return <Animated.View style={[{ flex: 1 }, !still && css({ animationName: { from: { opacity: 0, transform: [{ translateX: 36 }] }, to: { opacity: 1, transform: [{ translateX: 0 }] } }, animationDuration: '240ms', animationTimingFunction: 'ease-out' })]}>{children}</Animated.View>;
}

let started = false; // le lien d'ouverture ne sert qu'une fois, même après une reconnexion
function Main({ ctx }: { ctx: Omit<Ctx, 'month' | 'setMonth' | 'data' | 'settled' | 'locked' | 'open' | 'close' | 'wide' | 'run' | 'pending' | 'reminder' | 'widget'> }) {
  const t = useTheme(), L = useL(), { width, height } = useWindowDimensions(), wide = width >= 840 && width > height;
  const [tab, setTab] = useState(0), [stack, setStack] = useState<PageRef[]>([]), [month, setMonth] = useState(monthOf(new Date())), [error, setError] = useState('');
  // Raccourci de l'icône et widget (beaver://add) : le formulaire, prérempli si une dépense habituelle est donnée, sur le mois en cours. Une saisie déjà commencée n'est pas effacée.
  useEffect(() => {
    const go = (url?: string | null) => { const link = readLink(url); if (!link) return; setMonth(monthOf(new Date())); setStack(s => (s.at(-1)?.k === 'form' ? s : [{ k: 'form', ...link }])); };
    if (!started) { started = true; Linking.getInitialURL().then(go).catch(() => {}); }
    const s = Linking.addEventListener('url', e => go(e.url));
    return () => s.remove();
  }, []);
  const page = stack.at(-1), close = () => setStack(s => s.slice(0, -1));
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page) close(); else if (tab) setTab(0); else return false;
      return true;
    });
    return () => h.remove();
  }, [page, tab]);
  const reminder = useReminder(ctx.months), widget = useWidget({ ...ctx, palette: ctx.profile.palette });
  const pending = Object.values(ctx.waiting).reduce((x, y) => x + y, 0);
  const settled = (m: string | null) => !!m && !!ctx.months[m]?.settledAt;
  const value = useMemo((): Ctx => ({
    ...ctx, month, setMonth: m => { setMonth(m); setStack([]); }, data: monthData(ctx.months, month), settled, locked: (e: Expense) => !e.plan && !isOwn(e) && settled(e.month),
    open: p => setStack(s => [...s, p]), close, wide, pending, reminder, widget, run: p => { setError(''); p.catch((e: Error) => setError(L.saveFailed(errorText(L, e)))); },
  }), [ctx, month, wide, pending, reminder, widget, L]);
  // Les onglets restent en place une fois ouverts ; les autres se préparent un par un, l'app une fois affichée.
  const [ready, setReady] = useState([true, false, false, false]), next = ready.indexOf(false);
  const show = (i: number) => setReady(r => (r[i] ? r : r.map((x, n) => x || n === i)));
  useEffect(() => { if (next < 0) return; const h = setTimeout(() => show(next), next === 1 ? 900 : 350); return () => clearTimeout(h); }, [next]);
  const tabs = <View style={{ flex: 1 }}>{TABS.map(([icon, Tab], i) => (ready[i] || i === tab) && <Keep key={icon} on={i === tab && (wide || !page)} value={value}><Tab /></Keep>)}</View>;
  const inAccount = page?.k === 'account';
  const items = TABS.map(([icon], i) => (
    <Pressable key={icon} accessibilityRole="tab" accessibilityState={{ selected: i === tab }} onPress={() => { show(i); setTab(i); setStack([]); }} style={{ flex: wide ? undefined : 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} color={i === tab ? t.ink : t.muted} /><T k={i === tab ? 'strong' : 'small'} style={{ fontSize: 13 }}>{L.tabs[i]}</T>
    </Pressable>
  ));
  const side = tab === 0 ? <ExpensesTab /> : <Page><T k="small">{L.tapRow}</T></Page>;
  return (
    <AppContext.Provider value={value}>
      <OfflineBar pending={pending} />
      {error ? <Pressable accessibilityRole="button" accessibilityLabel={L.closeMessage} onPress={() => setError('')} style={{ backgroundColor: DANGER, padding: 12 }}><T color="#fff">{error}</T></Pressable> : null}
      {wide ? (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <View style={{ width: 104, borderRightWidth: 1, borderColor: t.primary + '1f', paddingVertical: 20, gap: 14, alignItems: 'center' }}><Logo size={62} />{items}
            <Pressable accessibilityRole="button" accessibilityLabel={L.myAccount} onPress={() => setStack([{ k: 'account' }])} style={{ marginTop: 'auto', minHeight: 56, alignItems: 'center', justifyContent: 'center' }}><FaceOf uid={ctx.uid} size={34} /><T k={inAccount ? 'strong' : 'small'} style={{ fontSize: 13 }}>{L.tabAccount}</T></Pressable>
          </View>
          {tabs}
          <View style={{ flex: 1, borderLeftWidth: 1, borderColor: t.primary + '1f' }}>{page ? <PageView page={page} /> : side}</View>
        </View>
      ) : (
        <><View style={{ flex: 1 }}>{tabs}{page && <View style={[StyleSheet.absoluteFill, { backgroundColor: t.bg }]}><Arrive key={page.k + ('id' in page ? page.id : '')}><PageView page={page} /></Arrive></View>}</View>{!page && <View style={{ flexDirection: 'row', backgroundColor: t.bg, borderTopWidth: 1, borderColor: t.primary + '1f', paddingVertical: 4 }}>{items}</View>}</>
      )}
    </AppContext.Provider>
  );
}

export default function App() {
  return <LangProvider><ModeProvider><UpdateProvider><Root /></UpdateProvider></ModeProvider></LangProvider>;
}

/** Zone de l'heure et de la batterie. */
function TopStrip({ bg }: { bg: string }) { return <Animated.View style={[{ height: useSafeAreaInsets().top, backgroundColor: bg }, css({ transitionProperty: 'backgroundColor', transitionDuration: '0.5s' })]} />; }

/** Le fond et la barre du haut. Séparé du reste : changer de ciel ne redessine pas les pages. */
function Frame({ dark, bg, children }: { dark: boolean; bg: string; children: ReactNode }) {
  const [sky, setSky] = useState<Sky>(null);
  return <SkyContext.Provider value={setSky}><StatusBar style={(sky ? sky.light : dark) ? 'light' : 'dark'} /><TopStrip bg={sky?.bg ?? bg} />{children}</SkyContext.Provider>;
}

function Root() {
  const dark = useDark();
  const L = useL();
  const [fonts, fontError] = useFonts({ Onest_400Regular, Onest_600SemiBold, Onest_800ExtraBold });
  const user = useUser(), s = useStore(user?.uid), { profile, couple } = s;
  // Seul dans son couple, ou sans couple : on vérifie qu'un couple complet ne nous attend pas déjà.
  const alone = !!user && !!profile && (!profile.coupleId || couple?.members.length === 1), cid = profile?.coupleId;
  useEffect(() => { if (alone) restoreCouple(user!.uid, cid).catch(() => {}); }, [alone, user?.uid, cid]);
  // Déconnexion : plus aucun montant sur l'écran d'accueil.
  useEffect(() => { if (user === null) showWidget(null).catch(() => {}); }, [user]);
  let body: ReactNode;
  if ((!fonts && !fontError) || user === undefined) body = <Center />;
  else if (!user) body = <SignIn />;
  else if (s.error) body = <Center><T k="title">{L.loadFailed}</T><T style={{ textAlign: 'center' }}>{s.error}</T></Center>;
  else if (profile === undefined) body = <Center><T>{L.loading}</T>{s.slow && <T k="small" style={{ textAlign: 'center' }}>{L.errors.unavailable}</T>}</Center>;
  else if (!profile?.coupleId) body = <PairUp key={profile?.name ?? ''} uid={user.uid} name={profile?.name} />;
  else if (!couple || s.loaded < 3) body = <Center><T>{L.loading}</T></Center>;
  else if (couple.members.length < 2) body = <Waiting uid={user.uid} name={profile.name} code={couple.inviteCode ?? ''} />;
  else body = <Main ctx={{ ...s, profile, couple, uid: user.uid, email: user.email ?? '', hasPassword: user.hasPassword, cid: profile.coupleId, other: couple.members.find(m => m !== user.uid)!, name: u => couple.names[u] ?? '?' }} />;
  return (
    <SafeAreaProvider>
      <ThemeContext.Provider value={paletteOf(profile?.palette, dark)}>
        <Frame dark={dark} bg={paletteOf(profile?.palette, dark).bg}>
        <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: paletteOf(profile?.palette, dark).bg }}><KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">{(fonts || fontError) && <UpdateBar />}{body}</KeyboardAvoidingView></SafeAreaView></Frame>
      </ThemeContext.Provider>
    </SafeAreaProvider>
  );
}
