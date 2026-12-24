import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useApp } from '../app-context';
import { setFace, setItem, setSize } from '../data';
import { ANIMALS, Face, FACE_COLORS, useFace } from '../faces';
import { Castor, Hut } from '../hut';
import { useL } from '../lang';
import { type Animal, EARN, FREE_FACES, type ItemId, ITEMS, monthsOf, SIZES, streakBonus } from '../lodge';
import { NIGHT, Scene, Stamp, useLodge, useLook, useNow, useSky, useTravel } from '../scene';
import { useTheme } from '../theme';
import { Button, Chips, Group, Head, Icon, IconButton, Label, Link, Page, Row, T } from '../ui';

type Cat = 'hut' | 'wear' | 'season' | 'face';
export function LodgePage({ cat: start = 'hut' }: { cat?: Cat }) {
  const a = useApp(), L = useL(), t = useTheme(), home = useLodge(), look = useLook(), still = useReducedMotion(), travel = useTravel(look.month), face = useFace(), today = useNow().getMonth() + 1;
  const [w, setW] = useState(390), SKY_H = Math.min(270, Math.round(useWindowDimensions().height * 0.33)), [cat, setCat] = useState<Cat>(start), [trying, setTrying] = useState<ItemId | 'size' | null>(null);
  useSky(!a.wide, look);
  const price = SIZES[home.level], lack = (price ?? 0) - home.points, item = trying !== 'size' ? trying : null, room = SKY_H - 56, wear = cat === 'wear', faces = cat === 'face';
  const size = Math.min(300, w * 0.72, (room * 260) / 170), lit = look.phase !== 'day', plus = (list: ItemId[]) => (item && !list.includes(item) ? [...list, item] : list);
  // Dans l'onglet des saisons, on montre l'objet essayé même hors de ses mois ; ailleurs, seulement ceux du moment.
  const seen = plus(home.shown.filter(i => { const x = ITEMS.find(y => y.id === i); return !x || !('months' in x) || monthsOf(x)!.includes(Number(look.month.slice(5, 7))); }));
  const banner = (
    <View onLayout={e => setW(Math.round(e.nativeEvent.layout.width))} style={{ height: SKY_H + 26, overflow: 'hidden', backgroundColor: look.phase === 'night' ? NIGHT.water : look.colors.water }}>
      <Scene w={w} h={SKY_H} beaver={false} bare look={look} night={false} quick travel={travel} still={still} />
      <View aria-hidden pointerEvents="none" style={wear ? { position: 'absolute', left: (w - 270) / 2, top: SKY_H - 270 * 0.44, height: 270 * 0.44, overflow: 'hidden' } : faces ? { position: 'absolute', left: (w - 130) / 2, top: 62 } : { position: 'absolute', left: (w - size) / 2, top: SKY_H - (size * 170) / 260 + 2 }}>
        {wear ? <View style={{ flexShrink: 0, height: 146 }}><Castor worn={plus(home.worn)} width={270} /></View> : faces ? <Face size={130} face={{ ...face(a.uid), animal: (item as Animal | null) ?? face(a.uid).animal }} /> : <Hut level={home.level + (trying === 'size' ? 1 : 0)} items={seen} lit={lit} snow={look.season === 'winter'} width={size} />}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 6, paddingHorizontal: 8 }}>
        <IconButton name="arrow-left" label={L.back} color={look.ink} onPress={a.close} /><T k="head" color={look.ink} style={{ flex: 1 }}>{L.lodge}</T>
        <View accessible accessibilityLabel={L.points(home.points)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingRight: 12 }}><Icon name="star-four-points" size={20} color={look.ink} /><T k="title" color={look.ink}>{String(home.points)}</T></View>
      </View>
    </View>
  );
  const goods = ITEMS.filter(i => i.kind === cat).map(i => {
    const mine = i.id in a.owned, on = !!a.owned[i.id], short = i.price - home.points, test = trying === i.id, months = monthsOf(i), closed = !!months && !months.includes(today);
    const flip = () => a.run(setItem(a.cid, i.id, !on)), cost = short > 0 ? `${L.points(i.price)}, ${L.missing(short)}` : L.points(i.price);
    const back = months ? L.backIn(L.monthIn(`2000-${String(months.find(m => m > today) ?? months[0]).padStart(2, '0')}`)) : '';
    const detail = mine ? (faces ? L.yours : closed && on ? back : on ? (wear ? L.wornNow : L.shownNow) : L.hiddenNow) : test ? L.trying : closed ? `${L.points(i.price)}. ${back}` : cost;
    return (
      <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, minWidth: 0 }}><Row icon={i.icon} lead={faces ? <Face size={42} face={{ animal: i.id as Animal, color: face(a.uid).color }} /> : undefined} on={test} title={L.items[i.id]} detail={detail} onPress={() => (mine && !faces ? flip() : setTrying(test ? null : i.id))} /></View>
        {mine ? (faces ? <Link label={L.choose} onPress={() => a.open({ k: 'face' })} /> : <Link label={on ? L.hide : L.show} onPress={flip} />) : short <= 0 && !closed ? <Button small label={L.buy} onPress={() => { setTrying(null); a.run(setItem(a.cid, i.id, true)); }} /> : <Icon name="lock-outline" size={20} color={t.muted} />}
      </View>
    );
  });
  const line = (label: string, value: string) => <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 11 }}><T style={{ flex: 1 }}>{label}</T><T k="strong">{value}</T></View>;
  return (
    <View style={{ flex: 1 }}>{banner}<Page>
      <View><T k="title">{L.sizes[home.level - 1]}</T>{price === undefined && <T>{L.topLevel}</T>}</View>
      <Group>
        <Row icon="notebook" title={L.journal} detail={L.stampsOf(Object.keys(home.stamps).length)} value="›" onPress={() => a.open({ k: 'journal' })} />
        <Row icon="fire" title={L.streak} detail={L.streakHint(streakBonus(home.streak + 1) || streakBonus(2))} value={String(home.streak)} />
      </Group>
      <Chips<Cat> options={(['hut', 'wear', 'season', 'face'] as const).map(c => [c, L.cats[c]])} value={cat} onChange={c => { setCat(c); setTrying(null); }} />
      {cat === 'hut' && price !== undefined && <Group title={L.grow} hint={L.growHint(L.sizes[home.level].toLowerCase())}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, minWidth: 0 }}><Row icon="arrow-up-bold" on={trying === 'size'} title={L.sizes[home.level]} detail={trying === 'size' ? L.trying : lack > 0 ? `${L.points(price)}, ${L.missing(lack)}` : L.points(price)} onPress={() => setTrying(trying === 'size' ? null : 'size')} /></View>
        {lack <= 0 ? <Button small label={L.buy} onPress={() => { setTrying(null); a.run(setSize(a.cid, home.level + 1)); }} /> : <Icon name="lock-outline" size={20} color={t.muted} />}
      </View></Group>}
      <Group title={L.shop} hint={{ hut: L.tryHint, wear: L.wearHint, season: L.seasonHint, face: L.faceHint }[cat]}>{goods}</Group>
      <Group title={L.earnTitle}>{[...(Object.keys(EARN) as (keyof typeof EARN)[]).map(k => line(L.earn[k], L.times(home.n[k], EARN[k]))), line(L.streakTotal, `+${home.bonus}`)]}</Group>
      <T k="small">{L.shopHint}</T>
    </Page></View>
  );
}

/** Douze tampons, un par lieu. Le carnet plein donne la statue dorée. */
export function JournalPage() {
  const a = useApp(), L = useL(), t = useTheme(), home = useLodge(), count = Object.keys(home.stamps).length, statue = a.owned.statue !== false;
  return (
    <Page>
      <Head title={L.journal} onBack={a.close} />
      <View><T k="title">{L.stampsOf(count)}</T><T>{L.journalHint}</T></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 }}>
        {L.places.map((name, i) => {
          const won = home.stamps[i + 1] ?? [];
          return (
            <View key={name} accessible accessibilityLabel={`${name}, ${won.length ? L.month(won.at(-1)!, true) : L.stampMissing}`} style={{ width: '33.33%', alignItems: 'center', paddingHorizontal: 4, gap: 5 }}>
              <Stamp n={i + 1} on={won.length > 0} size={92} />
              <T k="strong" color={won.length ? undefined : t.muted} style={{ fontSize: 14, lineHeight: 18, textAlign: 'center' }}>{name}</T>
              <T k="small" style={{ fontSize: 13, lineHeight: 17, textAlign: 'center' }}>{won.length > 1 ? L.timesWon(won.length) : L.month(won[0] ?? `2000-${String(i + 1).padStart(2, '0')}`, won.length > 0)}</T>
            </View>
          );
        })}
      </View>
      <Group title={L.reward}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 }}>
          <View aria-hidden style={{ width: 76, height: 76, borderRadius: 16, overflow: 'hidden', backgroundColor: t.surface, opacity: home.full ? 1 : 0.55 }}><View style={{ position: 'absolute', right: -6, bottom: 0 }}><Hut level={1} items={['statue']} lit={false} width={270} /></View></View>
          <T style={{ flex: 1 }}>{home.full ? L.rewardWon : L.rewardHint}</T>
        </View>
        {home.full && <View style={{ paddingVertical: 10 }}><Button kind="outline" label={statue ? L.hide : L.show} onPress={() => a.run(setItem(a.cid, 'statue', !statue))} /></View>}
      </Group>
    </Page>
  );
}

export function FacePage() {
  const a = useApp(), L = useL(), t = useTheme(), mine = useFace()(a.uid), save = (f: Partial<typeof mine>) => a.run(setFace(a.cid, a.uid, { ...mine, ...f }));
  const free = (x: Animal) => (FREE_FACES as readonly string[]).includes(x) || x in a.owned;
  return (
    <Page>
      <Head title={L.face} onBack={a.close} />
      <View style={{ alignItems: 'center', gap: 8 }}><Face face={mine} size={132} /><T k="title">{a.name(a.uid)}</T></View>
      <View accessibilityRole="radiogroup" accessibilityLabel={L.face} style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
        {ANIMALS.map(x => {
          const on = x === mine.animal, ok = free(x);
          return (
            <Pressable key={x} accessibilityRole="radio" accessibilityLabel={ok ? L.animals[x] : `${L.animals[x]}, ${L.inShop}`} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => (ok ? save({ animal: x }) : a.open({ k: 'lodge', cat: 'face' }))} style={{ width: '25%', alignItems: 'center', gap: 4 }}>
              <View style={{ borderRadius: 50, borderWidth: 3, borderColor: on ? t.primary : 'transparent', padding: 3 }}><View style={{ opacity: ok ? 1 : 0.4 }}><Face face={{ animal: x, color: mine.color }} size={60} /></View>{!ok && <View style={{ position: 'absolute', right: 0, bottom: 0, backgroundColor: t.bg, borderRadius: 14, padding: 4 }}><Icon name="lock" size={16} color={t.muted} /></View>}</View>
              <T k={on ? 'strong' : 'small'} style={{ fontSize: 14 }}>{L.animals[x]}</T>
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 8 }}><Label>{L.faceColour}</Label><View accessibilityRole="radiogroup" accessibilityLabel={L.faceColour} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {FACE_COLORS.map((c, i) => <Pressable key={c} accessibilityRole="radio" accessibilityLabel={`${L.faceColour} ${i + 1}`} accessibilityState={{ checked: c === mine.color }} aria-checked={c === mine.color} onPress={() => save({ color: c })} style={{ borderRadius: 30, borderWidth: 3, borderColor: c === mine.color ? t.primary : 'transparent', padding: 3 }}><View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c, borderWidth: 1, borderColor: t.soft }} /></Pressable>)}
      </View></View>
    </Page>
  );
}
