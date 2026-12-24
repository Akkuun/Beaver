import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Children, type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, type TextInputProps, type TextStyle, View, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Mask, Path, Rect } from 'react-native-svg';
import type { IconName } from './icons';
import { useL } from './lang';
import { FONT, useTheme } from './theme';

type Kind = 'text' | 'strong' | 'small' | 'title' | 'head' | 'big' | 'huge';
const TYPE: Record<Kind, TextStyle> = {
  text: { fontFamily: FONT.text, fontSize: 16, lineHeight: 23 }, strong: { fontFamily: FONT.strong, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: FONT.text, fontSize: 14, lineHeight: 20 }, title: { fontFamily: FONT.title, fontSize: 26, lineHeight: 31 },
  head: { fontFamily: FONT.title, fontSize: 19, lineHeight: 24 }, big: { fontFamily: FONT.title, fontSize: 44, lineHeight: 50 }, huge: { fontFamily: FONT.title, fontSize: 50, lineHeight: 58, letterSpacing: -2 },
};
export function T({ k = 'text', color, style, lines, fit, children }: { lines?: number; fit?: boolean; k?: Kind; color?: string; style?: TextStyle; children: ReactNode }) {
  const t = useTheme();
  return <Text numberOfLines={lines} adjustsFontSizeToFit={fit} accessibilityRole={k === 'title' || k === 'head' ? 'header' : undefined} style={[TYPE[k], { color: color ?? (k === 'small' ? t.muted : t.ink), fontVariant: ['tabular-nums'] }, style]}>{children}</Text>;
}
export function Icon({ name, size = 24, color }: { name: string; size?: number; color?: string }) {
  const t = useTheme();
  // Décorative : le texte voisin ou le libellé du bouton porte le sens.
  return <MaterialCommunityIcons aria-hidden importantForAccessibility="no" name={(name in MaterialCommunityIcons.glyphMap ? name : 'tag') as IconName} size={size} color={color ?? t.ink} />;
}
/** Icône posée sur une rondelle de bois. */
export function Tile({ name, on, size = 42 }: { name: string; on?: boolean; size?: number }) {
  const t = useTheme();
  return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: size * 0.075, borderColor: on ? t.primary : '#9a5b2a', backgroundColor: on ? t.primary : '#f0c890', alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={size * 0.52} color={on ? t.on : '#4a2c14'} /></View>;
}
export function Button({ label, onPress, kind = 'main', disabled, icon, small }: { small?: boolean; label: string; icon?: ReactNode; onPress: () => void; kind?: 'main' | 'outline' | 'danger'; disabled?: boolean }) {
  const t = useTheme(), line = kind === 'outline' || kind === 'danger';
  const fg = kind === 'main' ? t.on : kind === 'danger' ? t.danger : t.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ minHeight: small ? 44 : 54, borderRadius: 14, paddingHorizontal: 18, paddingVertical: small ? 8 : 12, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: line ? 'transparent' : t.primary, borderWidth: line ? 2 : 0, borderColor: kind === 'danger' ? t.danger : t.primary, opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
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
/** Action secondaire, en simple texte. */
export function Link({ label, onPress, disabled, color }: { label: string; color?: string; onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} hitSlop={6} style={({ pressed }) => ({ minHeight: 40, justifyContent: 'center', opacity: disabled ? 0.45 : pressed ? 0.6 : 1 })}><T k="strong" color={color ?? t.primary}>{label}</T></Pressable>;
}
export function Or({ label }: { label: string }) {
  const t = useTheme();
  const line = <View style={{ flex: 1, height: 1, backgroundColor: t.soft }} />;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>{line}<T k="small">{label}</T>{line}</View>;
}
/** Drapeaux ronds, dessinés pour être identiques sur tous les appareils. */
export function Flag({ code, size = 22 }: { code: 'en' | 'fr'; size?: number }) {
  return (
    <View aria-hidden style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox="0 0 30 30">
        {code === 'fr' ? <><Rect width="10" height="30" fill="#0055A4" /><Rect x="10" width="10" height="30" fill="#fff" /><Rect x="20" width="10" height="30" fill="#EF4135" /></>
          : <><Rect width="30" height="30" fill="#012169" /><Path d="M0 0l30 30M30 0L0 30" stroke="#fff" strokeWidth={6} /><Path d="M0 0l30 30M30 0L0 30" stroke="#C8102E" strokeWidth={2.4} /><Path d="M15 0v30M0 15h30" stroke="#fff" strokeWidth={10} /><Path d="M15 0v30M0 15h30" stroke="#C8102E" strokeWidth={6} /></>}
      </Svg>
    </View>
  );
}
/** Choix exclusif entre quelques options courtes. */
export function Segment<V extends string>({ label, options, value, onChange, fill }: { label?: string; options: { v: V; label: string; a11y?: string; icon?: ReactNode }[]; value: V; onChange: (v: V) => void; fill?: boolean }) {
  const t = useTheme();
  const track = (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', alignSelf: fill ? 'stretch' : 'flex-end', borderWidth: 1.5, borderColor: t.line, borderRadius: 14, padding: 3, backgroundColor: t.bg }}>
      {options.map(o => {
        const on = o.v === value;
        return (
          <Pressable key={o.v} accessibilityRole="radio" accessibilityLabel={o.a11y ?? o.label} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(o.v)} hitSlop={4}
            style={{ flex: fill ? 1 : undefined, minHeight: 40, minWidth: fill ? 0 : 64, paddingHorizontal: fill ? 4 : 11, borderRadius: 11, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.primary : 'transparent' }}>
            {o.icon}<T k={on ? 'strong' : 'text'} color={on ? t.on : t.ink} style={{ fontSize: 15, flexShrink: 1, textAlign: 'center' }}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
  return label ? <View style={{ gap: 6 }}><Label>{label}</Label>{track}</View> : track;
}
/** Lignes réunies sous un même titre, séparées par un filet. `minor` réduit le titre. */
export function Group({ title, hint, children, minor }: { title?: string; hint?: string; minor?: boolean; children: ReactNode }) {
  const t = useTheme();
  return (
    <View>
      {title && <T k={minor ? 'small' : 'head'} style={{ paddingBottom: 4 }}>{title}</T>}
      {hint && <T k="small" style={{ paddingBottom: 8 }}>{hint}</T>}
      {Children.toArray(children).map((c, i) => <View key={i} style={{ borderTopWidth: i || title ? 1 : 0, borderColor: t.primary + '26' }}>{c}</View>)}
    </View>
  );
}
export const Label = ({ children }: { children: string }) => <T k="strong" style={{ fontSize: 15, lineHeight: 20 }}>{children}</T>;
export function IconButton({ name, label, onPress, color }: { color?: string; name: string; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={28} color={color} /></Pressable>;
}
/** Le libellé est au-dessus ; toute la case, icône comprise, ouvre la saisie. */
export function Field({ label, icon, suffix, big, style, ...p }: { label: string; icon?: string; suffix?: string; big?: boolean; style?: ViewStyle } & Omit<TextInputProps, 'style'>) {
  const t = useTheme(), L = useL(), [on, set] = useState(false), [shown, setShown] = useState(false), input = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <View style={[{ gap: 6 }, style]}>
      <Label>{label}</Label>
      <Pressable accessible={false} focusable={false} onPress={() => input.current?.focus()} style={{ minHeight: big ? 80 : 54, borderRadius: 14, borderWidth: on ? 2.5 : 1.5, borderColor: on ? t.primary : t.line, backgroundColor: t.bg, paddingHorizontal: on ? 13 : 14, flexDirection: 'row', alignItems: 'center', gap: 10, cursor: 'auto' }}>
        {icon && <Icon name={icon} size={22} color={t.muted} />}
        <TextInput ref={input} accessibilityLabel={label} placeholderTextColor={t.muted} onFocus={() => set(true)} onBlur={() => set(false)} {...p} secureTextEntry={p.secureTextEntry && !shown} style={[big ? TYPE.huge : { fontFamily: FONT.text, fontSize: 17 }, { flex: 1, minWidth: 0, alignSelf: 'stretch', color: t.ink, padding: 0, paddingVertical: big ? 4 : 0, outlineStyle: 'none' } as unknown as TextStyle]} />
        {suffix && <T k={big ? 'title' : 'text'} color={big ? t.ink : t.muted}>{suffix}</T>}
        {p.secureTextEntry && <Pressable accessibilityRole="button" accessibilityLabel={shown ? L.hidePw : L.showPw} onPress={() => setShown(!shown)} style={{ width: 44, height: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}><Icon name={shown ? 'eye-off-outline' : 'eye-outline'} size={22} color={t.muted} /></Pressable>}
      </Pressable>
    </View>
  );
}
/** Filtres sur une seule ligne, qui défile si besoin. */
export function Chips<V extends string>({ options, value, onChange }: { options: [V, string][]; value: V; onChange: (v: V) => void }) {
  const t = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
      {options.map(([v, text]) => (
        <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: v === value }} aria-checked={v === value} hitSlop={4} onPress={() => onChange(v)} style={{ minHeight: 40, justifyContent: 'center', borderRadius: 20, paddingHorizontal: 15, borderWidth: 1.5, borderColor: v === value ? t.primary : t.soft, backgroundColor: v === value ? t.primary : t.bg }}>
          <T k={v === value ? 'strong' : 'text'} color={v === value ? t.on : t.ink} style={{ fontSize: 15 }}>{text}</T>
        </Pressable>
      ))}
    </ScrollView>
  );
}
/** Bouton posé sur l'eau : blanc plein, ou simple contour. */
export function Action({ label, a11y, icon, full, onPress }: { label: string; a11y?: string; icon?: string; full?: boolean; onPress: () => void }) {
  const t = useTheme(), color = full ? t.deep : '#fff';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? label} onPress={onPress} style={({ pressed }) => ({ flex: 1, minHeight: 56, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: full ? '#fff' : 'transparent', borderWidth: 2, borderColor: '#fff', transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      {icon && <Icon name={icon} size={22} color={color} />}<T k="strong" color={color} style={{ flexShrink: 1, textAlign: 'center' }}>{label}</T>
    </Pressable>
  );
}
export function Row({ icon, title, detail, value, onPress, pending, on }: { on?: boolean; pending?: boolean; icon: string; title: string; detail?: string; value?: string; onPress?: () => void }) {
  const L = useL();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} focusable={!!onPress} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, opacity: pressed && onPress ? 0.6 : 1 })}>
      <Tile name={icon} on={on} />
      <View style={{ flex: 1, minWidth: 0 }}><T k="strong">{title}</T>{detail ? <T k="small">{detail}</T> : null}</View>
      {pending && <View accessible accessibilityLabel={L.pending}><Icon name="cloud-upload-outline" size={20} /></View>}
      {value ? <T k="strong">{value}</T> : null}
    </Pressable>
  );
}
/** Partie d'une page, ouverte par un filet. */
export function Card({ children }: { children: ReactNode }) {
  return <View style={{ borderTopWidth: 1, borderColor: useTheme().primary + '26', paddingTop: 14, gap: 10 }}>{children}</View>;
}
export function Head({ title, right, onBack }: { title: string; right?: ReactNode; onBack?: () => void }) {
  const L = useL();
  return <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 4, marginLeft: onBack ? -12 : 0 }}>{onBack && <IconButton name="arrow-left" label={L.back} onPress={onBack} />}<View style={{ flex: 1 }}><T k="title">{title}</T></View>{right}</View>;
}
/** `banner` est le paysage en pleine largeur, `footer` reste visible en bas ; `fab` est le bouton flottant d'ajout. */
export function Page({ children, narrow, footer, fab, banner }: { children: ReactNode; banner?: ReactNode; narrow?: boolean; footer?: ReactNode; fab?: { label: string; onPress: () => void } }) {
  const t = useTheme(), box = { width: '100%', maxWidth: narrow ? 440 : 620, alignSelf: 'center' } as const;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" >{banner}<View style={{ ...box, padding: 20, paddingTop: banner ? 20 : 12, paddingBottom: fab ? 96 : 32, gap: 20 }}>{children}</View></ScrollView>
      {footer && <View style={{ borderTopWidth: 1, borderColor: t.primary + '1f', backgroundColor: t.bg }}><View style={{ ...box, paddingHorizontal: 20, paddingVertical: 12, gap: 8 }}>{footer}</View></View>}
      {fab && <Pressable accessibilityRole="button" onPress={fab.onPress} style={({ pressed }) => ({ position: 'absolute', right: 16, bottom: 16, minHeight: 56, borderRadius: 18, paddingLeft: 16, paddingRight: 20, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.primary, boxShadow: '0 3px 10px rgba(0,0,0,0.22)', opacity: pressed ? 0.85 : 1 })}>
        <Icon name="plus" color={t.on} /><T k="strong" color={t.on}>{fab.label}</T>
      </Pressable>}
    </View>
  );
}
export function Danger({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View accessibilityRole="alert"><T color={t.danger} k="strong">{children}</T></View>;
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
