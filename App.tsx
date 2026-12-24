import { Figtree_400Regular, Figtree_600SemiBold } from '@expo-google-fonts/figtree';
import { Gabarito_700Bold } from '@expo-google-fonts/gabarito';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppContext, type Ctx, type PageRef } from './src/app-context';
import { type Expense, monthOf } from './src/calc';
import { useStore, useUser } from './src/data';
import { errorText } from './src/i18n';
import { LangProvider, useL } from './src/lang';
import { OfflineBar } from './src/network';
import { Account } from './src/screens/Account';
import { ExpenseForm, PlanPage, Prepare } from './src/screens/Pages';
import { ExpensesTab, LaterTab, MineTab, MonthTab } from './src/screens/Tabs';
import { PairUp, SignIn, Waiting } from './src/screens/Welcome';
import { DANGER, ON_ACCENT, paletteOf, ThemeContext, useTheme } from './src/theme';
import { Icon, Logo, Page, T } from './src/ui';
import { UpdateBar, UpdateProvider } from './src/update';

const TABS = [['calendar-month', MonthTab], ['receipt-text', ExpensesTab], ['clock-outline', LaterTab], ['piggy-bank', MineTab]] as const;
const Center = ({ children }: { children?: ReactNode }) => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}><Logo />{children}</View>;

function PageView({ page }: { page: PageRef }) {
  if (page.k === 'form') return <ExpenseForm key={page.id ?? 'new'} id={page.id} />;
  if (page.k === 'plan') return <PlanPage key={page.id} id={page.id} />;
  return page.k === 'prepare' ? <Prepare /> : <Account />;
}

function Main({ ctx }: { ctx: Omit<Ctx, 'month' | 'setMonth' | 'data' | 'settled' | 'locked' | 'open' | 'close' | 'wide' | 'run' | 'pending'> }) {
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
  const pending = Object.values(ctx.waiting).reduce((x, y) => x + y, 0);
  const settled = (m: string | null) => !!m && !!ctx.months[m]?.settledAt;
  const value: Ctx = {
    ...ctx, month, setMonth: m => { setMonth(m); setStack([]); }, data: ctx.months[month], settled, locked: (e: Expense) => !e.plan && settled(e.month),
    open: p => setStack(s => [...s, p]), close, wide, pending, run: p => { setError(''); p.catch((e: Error) => setError(L.saveFailed(errorText(L, e)))); },
  };
  const Tab = TABS[tab][1];
  const inAccount = page?.k === 'account';
  const items = TABS.map(([icon], i) => (
    <Pressable key={icon} accessibilityRole="tab" accessibilityState={{ selected: i === tab }} onPress={() => { setTab(i); setStack([]); }} style={{ flex: wide ? undefined : 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ paddingHorizontal: 18, paddingVertical: 3, borderRadius: 16, backgroundColor: i === tab ? t.accent : 'transparent' }}><Icon name={icon} color={i === tab ? ON_ACCENT : t.muted} /></View><T k={i === tab ? 'strong' : 'small'} style={{ fontSize: 13 }}>{L.tabs[i]}</T>
    </Pressable>
  ));
  const side = tab === 0 ? <ExpensesTab /> : <Page><T k="small">{L.tapRow}</T></Page>;
  return (
    <AppContext.Provider value={value}>
      <OfflineBar pending={pending} />
      {error ? <Pressable accessibilityRole="button" accessibilityLabel={L.closeMessage} onPress={() => setError('')} style={{ backgroundColor: DANGER, padding: 12 }}><T color="#fff">{error}</T></Pressable> : null}
      {wide ? (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <View style={{ width: 104, backgroundColor: t.surface, paddingVertical: 20, gap: 14, alignItems: 'center' }}><Logo size={62} />{items}
            <Pressable accessibilityRole="button" accessibilityLabel={L.myAccount} onPress={() => setStack([{ k: 'account' }])} style={{ marginTop: 'auto', minHeight: 56, alignItems: 'center', justifyContent: 'center' }}><Icon name="account-circle" color={inAccount ? t.ink : t.muted} /><T k={inAccount ? 'strong' : 'small'} style={{ fontSize: 13 }}>{L.tabAccount}</T></Pressable>
          </View>
          <View style={{ flex: 1 }}><Tab /></View>
          <View style={{ flex: 1, borderLeftWidth: 2, borderColor: t.surface }}>{page ? <PageView page={page} /> : side}</View>
        </View>
      ) : (
        <><View style={{ flex: 1 }}>{page ? <PageView page={page} /> : <Tab />}</View>{!page && <View style={{ flexDirection: 'row', backgroundColor: t.surface, paddingVertical: 4 }}>{items}</View>}</>
      )}
    </AppContext.Provider>
  );
}

export default function App() {
  return <LangProvider><UpdateProvider><Root /></UpdateProvider></LangProvider>;
}

function Root() {
  const L = useL();
  const [fonts, fontError] = useFonts({ Figtree_400Regular, Figtree_600SemiBold, Gabarito_700Bold });
  const user = useUser(), s = useStore(user?.uid), { profile, couple } = s;
  let body: ReactNode;
  if ((!fonts && !fontError) || user === undefined) body = <Center />;
  else if (!user) body = <SignIn />;
  else if (s.error) body = <Center><T k="title">{L.loadFailed}</T><T style={{ textAlign: 'center' }}>{s.error}</T></Center>;
  else if (profile === undefined) body = <Center><T>{L.loading}</T></Center>;
  else if (!profile?.coupleId) body = <PairUp key={profile?.name ?? ''} uid={user.uid} name={profile?.name} />;
  else if (!couple || s.loaded < 3) body = <Center><T>{L.loading}</T></Center>;
  else if (couple.members.length < 2) body = <Waiting code={couple.inviteCode ?? ''} />;
  else body = <Main ctx={{ ...s, profile, couple, uid: user.uid, email: user.email ?? '', hasPassword: user.hasPassword, cid: profile.coupleId, other: couple.members.find(m => m !== user.uid)!, name: u => couple.names[u] ?? '?' }} />;
  return (
    <SafeAreaProvider>
      <ThemeContext.Provider value={paletteOf(profile?.palette)}>
        <StatusBar style="dark" />
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}><KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">{(fonts || fontError) && <UpdateBar />}{body}</KeyboardAvoidingView></SafeAreaView>
      </ThemeContext.Provider>
    </SafeAreaProvider>
  );
}
