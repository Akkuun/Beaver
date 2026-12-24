import { Onest_400Regular, Onest_600SemiBold, Onest_800ExtraBold } from '@expo-google-fonts/onest';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { AppContext, type Ctx, type PageRef } from './src/app-context';
import { type Expense, monthData, monthOf } from './src/calc';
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
import { useReminder } from './src/use-reminder';
import { UpdateBar, UpdateProvider } from './src/update';

const TABS = [['calendar-month', MonthTab], ['receipt-text', ExpensesTab], ['clock-outline', LaterTab], ['piggy-bank', MineTab]] as const;
const Center = ({ children }: { children?: ReactNode }) => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}><Logo />{children}</View>;

function PageView({ page }: { page: PageRef }) {
  if (page.k === 'form') return <ExpenseForm key={page.id ?? 'new'} id={page.id} />;
  if (page.k === 'plan') return <PlanPage key={page.id} id={page.id} />;
  if (page.k === 'project') return <ProjectPage key={page.id ?? 'new'} id={page.id} />;
  if (page.k === 'forecast') return <ForecastPage />;
  if (page.k === 'lodge') return <LodgePage key={page.cat ?? ''} cat={page.cat} />;
  if (page.k === 'journal') return <JournalPage />;
  if (page.k === 'face') return <FacePage />;
  return page.k === 'prepare' ? <Prepare /> : <Account />;
}

/** Une page glisse légèrement en arrivant, un onglet apparaît en fondu. */
function Arrive({ from, children }: { from: number; children: ReactNode }) {
  const still = useReducedMotion();
  return <Animated.View style={[{ flex: 1 }, !still && css({ animationName: { from: { opacity: 0, transform: [{ translateX: from }] }, to: { opacity: 1, transform: [{ translateX: 0 }] } }, animationDuration: '240ms', animationTimingFunction: 'ease-out' })]}>{children}</Animated.View>;
}

function Main({ ctx }: { ctx: Omit<Ctx, 'month' | 'setMonth' | 'data' | 'settled' | 'locked' | 'open' | 'close' | 'wide' | 'run' | 'pending' | 'reminder'> }) {
  const t = useTheme(), L = useL(), { width, height } = useWindowDimensions(), wide = width >= 840 && width > height;
  const [tab, setTab] = useState(0), [stack, setStack] = useState<PageRef[]>([]), [month, setMonth] = useState(monthOf(new Date())), [error, setError] = useState('');
  const page = stack.at(-1), close = () => setStack(s => s.slice(0, -1));
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page) close(); else if (tab) setTab(0); else return false;
      return true;
    });
    return () => h.remove();
  }, [page, tab]);
  const reminder = useReminder(ctx.months);
  const pending = Object.values(ctx.waiting).reduce((x, y) => x + y, 0);
  const settled = (m: string | null) => !!m && !!ctx.months[m]?.settledAt;
  const value: Ctx = {
    ...ctx, month, setMonth: m => { setMonth(m); setStack([]); }, data: monthData(ctx.months, month), settled, locked: (e: Expense) => !e.plan && settled(e.month),
    open: p => setStack(s => [...s, p]), close, wide, pending, reminder, run: p => { setError(''); p.catch((e: Error) => setError(L.saveFailed(errorText(L, e)))); },
  };
  const Tab = TABS[tab][1];
  const inAccount = page?.k === 'account';
  const items = TABS.map(([icon], i) => (
    <Pressable key={icon} accessibilityRole="tab" accessibilityState={{ selected: i === tab }} onPress={() => { setTab(i); setStack([]); }} style={{ flex: wide ? undefined : 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' }}>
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
          <View style={{ flex: 1 }}><Tab /></View>
          <View style={{ flex: 1, borderLeftWidth: 1, borderColor: t.primary + '1f' }}>{page ? <PageView page={page} /> : side}</View>
        </View>
      ) : (
        <><Arrive key={page ? page.k + ('id' in page ? page.id : '') : tab} from={page ? 36 : 0}>{page ? <PageView page={page} /> : <Tab />}</Arrive>{!page && <View style={{ flexDirection: 'row', backgroundColor: t.bg, borderTopWidth: 1, borderColor: t.primary + '1f', paddingVertical: 4 }}>{items}</View>}</>
      )}
    </AppContext.Provider>
  );
}

export default function App() {
  return <LangProvider><ModeProvider><UpdateProvider><Root /></UpdateProvider></ModeProvider></LangProvider>;
}

/** Zone de l'heure et de la batterie. */
function TopStrip({ bg }: { bg: string }) { return <Animated.View style={[{ height: useSafeAreaInsets().top, backgroundColor: bg }, css({ transitionProperty: 'backgroundColor', transitionDuration: '0.5s' })]} />; }

function Root() {
  const dark = useDark();
  const [sky, setSky] = useState<{ bg: string; light: boolean } | null>(null);
  const L = useL();
  const [fonts, fontError] = useFonts({ Onest_400Regular, Onest_600SemiBold, Onest_800ExtraBold });
  const user = useUser(), s = useStore(user?.uid), { profile, couple } = s;
  // Seul dans son couple, ou sans couple : on vérifie qu'un couple complet ne nous attend pas déjà.
  const alone = !!user && !!profile && (!profile.coupleId || couple?.members.length === 1), cid = profile?.coupleId;
  useEffect(() => { if (alone) restoreCouple(user!.uid, cid).catch(() => {}); }, [alone, user?.uid, cid]);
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
        <SkyContext.Provider value={setSky}><StatusBar style={(sky ? sky.light : dark) ? 'light' : 'dark'} /><TopStrip bg={sky?.bg ?? paletteOf(profile?.palette, dark).bg} />
        <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: paletteOf(profile?.palette, dark).bg }}><KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">{(fonts || fontError) && <UpdateBar />}{body}</KeyboardAvoidingView></SafeAreaView></SkyContext.Provider>
      </ThemeContext.Provider>
    </SafeAreaProvider>
  );
}
