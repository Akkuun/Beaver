import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, View } from 'react-native';
import app from '../app.json';
import { canInstall, cleanDownloads, installApk } from './install';
import { useL } from './lang';
import { useTheme } from './theme';
import { Icon, IconButton, T } from './ui';
import { isNewer, readRelease, type Release } from './version';

const LATEST = 'https://api.github.com/repos/Akkuun/Beaver/releases/latest';
type Status = 'idle' | 'checking' | 'latest' | 'check-failed' | 'downloading' | 'install-failed';
type Update = { release: Release | null; status: Status; percent: number; check: () => void; install: () => void };
const Ctx = createContext<Update>({ release: null, status: 'idle', percent: 0, check: () => {}, install: () => {} });
export const useUpdate = () => useContext(Ctx);

export function UpdateProvider({ children }: { children: ReactNode }) {
  const [release, setRelease] = useState<Release | null>(null), [status, setStatus] = useState<Status>('idle'), [percent, setPercent] = useState(0);
  const busy = useRef(false);
  const check = useCallback(async (quiet = false) => {
    if (!canInstall || busy.current) return;
    busy.current = true;
    if (!quiet) setStatus('checking');
    try {
      const r = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok && r.status !== 404) throw new Error(`HTTP ${r.status}`); // 404 : aucune version numérotée pour l'instant
      const found = r.ok ? readRelease(await r.json()) : null, next = found && isNewer(found.version, app.expo.version) ? found : null;
      setRelease(next); setStatus(s => (!next ? 'latest' : quiet && s === 'install-failed' ? s : 'idle')); // au retour de l'installateur, garder le message d'échec
      if (!next) await cleanDownloads().catch(() => {});
    } catch { if (!quiet) setStatus('check-failed'); }
    busy.current = false;
  }, []);
  const install = async () => {
    if (!release || busy.current) return;
    busy.current = true; setPercent(0); setStatus('downloading');
    try { await installApk(release.url, setPercent); setStatus('idle'); } catch { setStatus('install-failed'); }
    busy.current = false;
  };
  // À chaque lancement et à chaque retour dans l'app.
  useEffect(() => {
    check(true);
    const s = AppState.addEventListener('change', x => { if (x === 'active') check(true); });
    return () => s.remove();
  }, [check]);
  return <Ctx.Provider value={{ release, status, percent, check: () => check(), install }}>{children}</Ctx.Provider>;
}

/** Bandeau affiché quand une version plus récente existe. Fermé, il revient au prochain lancement. */
export function UpdateBar() {
  const { release, status, percent, install } = useUpdate(), t = useTheme(), L = useL(), [closed, setClosed] = useState(''), [open, setOpen] = useState(false);
  if (!release || closed === release.version) return null;
  const loading = status === 'downloading';
  return (
    <View style={{ backgroundColor: t.surface, borderBottomWidth: 1, borderColor: t.primary + '1f' }}>
      <View style={{ paddingLeft: 16, paddingRight: 4, paddingVertical: 8, gap: 8, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} disabled={!release.notes.length} onPress={() => setOpen(!open)} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
            <T k="strong">{L.updateReady(release.version)}</T>
            <T k="small">{loading ? L.downloading(percent) : status === 'install-failed' ? L.installFailed : open ? L.hideNews : L.whatsNew}</T>
          </Pressable>
          {!loading && <Pressable accessibilityRole="button" onPress={install} style={({ pressed }) => ({ minHeight: 44, borderRadius: 14, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: t.primary, opacity: pressed ? 0.8 : 1 })}><T k="strong" color={t.on}>{status === 'install-failed' ? L.retry : L.updateNow}</T></Pressable>}
          {!loading && <IconButton name="close" label={L.updateLater} onPress={() => setClosed(release.version)} />}
        </View>
        {loading && <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }} style={{ height: 6, borderRadius: 3, backgroundColor: t.primary + '1f', marginRight: 12 }}><View style={{ width: `${percent}%`, height: 6, borderRadius: 3, backgroundColor: t.primary }} /></View>}
        {open && !loading && <View style={{ gap: 4, paddingRight: 12, paddingBottom: 6 }}>{release.notes.slice(0, 6).map(n => <View key={n} style={{ flexDirection: 'row', gap: 8 }}><Icon name="check" size={18} /><T k="small" color={t.ink} style={{ flex: 1 }}>{n}</T></View>)}</View>}
      </View>
    </View>
  );
}
