import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, type TextInputProps, type TextStyle, View, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Mask, Path, Rect } from 'react-native-svg';
import type { IconName } from './icons';
import { useL } from './lang';
import { DANGER, FONT, LINE, ON_ACCENT, useTheme } from './theme';

type Kind = 'text' | 'strong' | 'small' | 'title' | 'head' | 'big';
const TYPE: Record<Kind, TextStyle> = {
  text: { fontFamily: FONT.text, fontSize: 16, lineHeight: 23 }, strong: { fontFamily: FONT.strong, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: FONT.text, fontSize: 14, lineHeight: 20 }, title: { fontFamily: FONT.title, fontSize: 26, lineHeight: 31 },
  head: { fontFamily: FONT.title, fontSize: 19, lineHeight: 24 }, big: { fontFamily: FONT.title, fontSize: 44, lineHeight: 50 },
};
export function T({ k = 'text', color, style, children }: { k?: Kind; color?: string; style?: TextStyle; children: ReactNode }) {
  const t = useTheme();
  return <Text accessibilityRole={k === 'title' || k === 'head' ? 'header' : undefined} style={[TYPE[k], { color: color ?? (k === 'small' ? t.muted : t.ink), fontVariant: ['tabular-nums'] }, style]}>{children}</Text>;
}
export function Icon({ name, size = 24, color }: { name: string; size?: number; color?: string }) {
  const t = useTheme();
  // Décorative : le texte voisin ou le libellé du bouton porte le sens.
  return <MaterialCommunityIcons aria-hidden importantForAccessibility="no" name={(name in MaterialCommunityIcons.glyphMap ? name : 'tag') as IconName} size={size} color={color ?? t.ink} />;
}
export function Tile({ name, on, size = 42 }: { name: string; on?: boolean; size?: number }) {
  const t = useTheme();
  return <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: on ? t.accent : t.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={size * 0.56} color={on ? ON_ACCENT : t.ink} /></View>;
}
export function Button({ label, onPress, kind = 'main', disabled, icon }: { label: string; icon?: ReactNode; onPress: () => void; kind?: 'main' | 'accent' | 'outline' | 'danger'; disabled?: boolean }) {
  const t = useTheme(), line = kind === 'outline' || kind === 'danger';
  const fg = kind === 'main' ? '#fff' : kind === 'accent' ? ON_ACCENT : kind === 'danger' ? DANGER : t.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 48, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: line ? 'transparent' : kind === 'main' ? t.primary : t.accent, borderWidth: line ? 1.5 : 0, borderColor: kind === 'danger' ? DANGER : LINE, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 })}>
      {icon}<T k="strong" color={fg} style={{ textAlign: 'center', flexShrink: 1 }}>{label}</T>
    </Pressable>
  );
}
/** Logo officiel de Google, dans ses couleurs. */
export const GoogleLogo = () => (
  <Svg width={20} height={20} viewBox="0 0 48 48" aria-hidden>
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>
);
export function IconButton({ name, label, onPress }: { name: string; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={28} /></Pressable>;
}
export function Field({ label, icon, style, ...p }: { label: string; icon?: string; style?: ViewStyle } & Omit<TextInputProps, 'style'>) {
  const t = useTheme(), [on, set] = useState(false);
  return (
    <View style={[{ borderRadius: 12, borderWidth: on ? 2.5 : 1.5, margin: on ? 0 : 1, borderColor: on ? t.primary : LINE, paddingHorizontal: 12, paddingTop: 6, flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>
      {icon && <Icon name={icon} size={20} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T k="small">{label}</T>
        <TextInput accessibilityLabel={label} placeholderTextColor={t.muted} onFocus={() => set(true)} onBlur={() => set(false)} {...p} style={[TYPE.text, { color: t.ink, minHeight: 34, padding: 0, paddingBottom: 6, width: '100%', outlineStyle: 'none' } as unknown as TextStyle]} />
      </View>
    </View>
  );
}
export function Chips<V extends string>({ label, options, value, onChange, disabled }: { label?: string; options: [V, string][]; value: V; onChange: (v: V) => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ gap: 4, opacity: disabled ? 0.5 : 1 }}>
      {label && <T k="small">{label}</T>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map(([v, text]) => (
          <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: v === value }} disabled={disabled} onPress={() => onChange(v)} style={{ minHeight: 44, justifyContent: 'center', borderRadius: 11, paddingHorizontal: 13, borderWidth: 1.5, borderColor: v === value ? t.primary : LINE, backgroundColor: v === value ? t.primary : 'transparent' }}>
            <T k={v === value ? 'strong' : 'text'} color={v === value ? '#fff' : t.ink}>{text}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export function Row({ icon, title, detail, value, onPress, pending }: { pending?: boolean; icon: string; title: string; detail?: string; value?: string; onPress?: () => void }) {
  const L = useL();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
      <Tile name={icon} />
      <View style={{ flex: 1, minWidth: 0 }}><T k="strong">{title}</T>{detail ? <T k="small">{detail}</T> : null}</View>
      {pending && <View accessible accessibilityLabel={L.pending}><Icon name="cloud-upload-outline" size={20} /></View>}
      {value ? <T k="strong">{value}</T> : null}
    </Pressable>
  );
}
export function Card({ children }: { children: ReactNode }) {
  return <View style={{ backgroundColor: useTheme().surface, borderRadius: 18, padding: 16, gap: 6 }}>{children}</View>;
}
export function Head({ title, right, onBack }: { title: string; right?: ReactNode; onBack?: () => void }) {
  const L = useL();
  return <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 4 }}>{onBack && <IconButton name="arrow-left" label={L.back} onPress={onBack} />}<View style={{ flex: 1 }}><T k="title">{title}</T></View>{right}</View>;
}
export function Page({ children }: { children: ReactNode }) {
  return <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 16, width: '100%', maxWidth: 620, alignSelf: 'center' }}>{children}</ScrollView>;
}
export function Danger({ children }: { children: ReactNode }) {
  return <View accessibilityRole="alert"><T color={DANGER} k="strong">{children}</T></View>;
}
export function Logo({ size = 120, color }: { size?: number; color?: string }) {
  const t = useTheme();
  return (
    <Svg width={size} height={size} viewBox="84 100 344 350" accessibilityLabel="Beaver">
      <Mask id="trous" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
        <Rect width="512" height="512" fill="#fff" /><Rect x="214" y="234" width="84" height="56" rx="28" fill="#000" /><Circle cx="184" cy="222" r="17" fill="#000" /><Circle cx="328" cy="222" r="17" fill="#000" /><Path d="M196 322h120v128H196z" fill="#000" />
      </Mask>
      <G fill={color ?? t.primary}>
        <G mask="url(#trous)"><Circle cx="146" cy="158" r="46" /><Circle cx="366" cy="158" r="46" /><Rect x="100" y="112" width="312" height="292" rx="142" /></G>
        <Path d="M208 334h44v88a14 14 0 0 1-14 14h-16a14 14 0 0 1-14-14z M260 334h44v88a14 14 0 0 1-14 14h-16a14 14 0 0 1-14-14z" />
      </G>
    </Svg>
  );
}
