import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useL } from './lang';
import { useOnline } from './online';
import { useTheme } from './theme';
import { Icon, T } from './ui';

/** Icône « hors connexion » : un appui ouvre l'explication. */
export function OfflineBar({ pending }: { pending: number }) {
  const t = useTheme(), L = useL(), online = useOnline(), [open, setOpen] = useState(false);
  if (online) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ backgroundColor: t.accent, paddingHorizontal: 16, paddingVertical: 10, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 }}>
        <Icon name="cloud-off-outline" color="#24150e" />
        <T k="strong" color="#24150e" style={{ flex: 1 }}>{pending ? L.offlineN(pending) : L.offline}</T>
        <Icon name={open ? 'chevron-up' : 'information-outline'} color="#24150e" />
      </View>
      {open && <T color="#24150e">{L.offlineHint}</T>}
    </Pressable>
  );
}
