import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CatRow } from '../domain/calc';
import { Decimal, formatTL } from '../domain/money';
import { monthLabel, shiftMonth, formatDate } from '../domain/dates';
import { Kayit, TYPES } from '../domain/types';
import { useStore } from '../data/store';
import { useSheet } from './sheetContext';
import { FONT, MAX_W, TAB_BAR_H, useTheme } from './theme';

type Weight = 'r' | 's' | 'b';
type Tone = 'pos' | 'neg' | 'mute' | 'ink';

export function Txt({ w = 'r', size = 16, tone = 'ink', style, ...p }: React.ComponentProps<typeof Text> & { w?: Weight; size?: number; tone?: Tone }) {
  const c = useTheme();
  return <Text {...p} style={[{ fontFamily: FONT[w], fontSize: size, color: c[tone] }, style]} />;
}

export function Input(p: TextInputProps) {
  const c = useTheme();
  return (
    <TextInput
      placeholderTextColor={c.mute}
      {...p}
      style={[
        { fontFamily: FONT.r, fontSize: 16, padding: 11, minHeight: 44, borderWidth: 1, borderColor: c.line, borderRadius: 10, backgroundColor: c.bg, color: c.ink },
        p.style,
      ]}
    />
  );
}

export function Label({ text }: { text: string }) {
  return <Txt size={13} tone="mute" style={{ marginTop: 10, marginBottom: 3 }}>{text}</Txt>;
}

export function Hint({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  return <Txt size={13} tone="mute" style={[{ marginTop: 4, marginBottom: 6 }, style]}>{text}</Txt>;
}

export function H2({ text }: { text: string }) {
  return <Txt w="s" size={15} tone="mute" style={{ marginTop: 22, marginBottom: 8 }}>{text}</Txt>;
}

export function Empty({ text }: { text: string }) {
  return <Txt tone="mute" style={{ textAlign: 'center', paddingVertical: 26, paddingHorizontal: 10 }}>{text}</Txt>;
}

export function Big({ label, value }: { label: string; value: string }) {
  const c = useTheme();
  return (
    <View style={{ backgroundColor: c.acc, borderRadius: 16, padding: 18 }}>
      <Txt size={13} style={{ color: c.accfg, opacity: 0.75 }}>{label}</Txt>
      <Txt w="b" size={32} style={{ color: c.accfg, marginTop: 2 }}>{value}</Txt>
    </View>
  );
}

export function Stat({ label, value, tone = 'ink' }: { label: string; value: string; tone?: Tone }) {
  const c = useTheme();
  return (
    <View style={{ width: '48.5%', backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12 }}>
      <Txt size={13} tone="mute">{label}</Txt>
      <Txt w="b" size={19} tone={tone} style={{ marginTop: 2 }}>{value}</Txt>
    </View>
  );
}

export function Item({ children, onPress, style }: { children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const base: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12, marginBottom: 8, minHeight: 44 };
  return onPress ? (
    <Pressable onPress={onPress} style={[base, style]}>{children}</Pressable>
  ) : (
    <View style={[base, style]}>{children}</View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{ borderWidth: 1, borderColor: on ? c.acc : c.line, backgroundColor: on ? c.acc : 'transparent', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 10, minHeight: 44, justifyContent: 'center' }}
    >
      <Txt size={14} style={{ color: on ? c.accfg : c.ink }}>{label}</Txt>
    </Pressable>
  );
}

export function Chips({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 }}>{children}</View>;
}

export function Ghost({ label, onPress, style }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={[{ borderWidth: 1, borderColor: c.line, borderRadius: 10, paddingHorizontal: 13, minHeight: 44, justifyContent: 'center', alignItems: 'center' }, style]}>
      <Txt size={14}>{label}</Txt>
    </Pressable>
  );
}

/** Small text button that needs two taps ("Sil" -> "Emin misin?") */
export function ConfirmButton({ label, onConfirm, confirmLabel = 'Emin misin?' }: { label: string; onConfirm: () => void; confirmLabel?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <Pressable onPress={() => (armed ? onConfirm() : setArmed(true))} style={{ minHeight: 44, minWidth: 44, paddingHorizontal: 6, justifyContent: 'center', alignItems: 'center' }}>
      <Txt size={13} tone={armed ? 'neg' : 'mute'} w={armed ? 's' : 'r'}>{armed ? confirmLabel : label}</Txt>
    </Pressable>
  );
}

export function BarList({ rows, neg, emptyText }: { rows: CatRow[]; neg?: boolean; emptyText: string }) {
  const c = useTheme();
  if (!rows.length) return <Empty text={emptyText} />;
  return (
    <>
      {rows.map((r) => (
        <View key={r.key} style={{ backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12, marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Txt style={{ flexShrink: 1 }}>{r.key}</Txt>
            <Txt w="b">{formatTL(r.amount)}</Txt>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.line, marginTop: 6, overflow: 'hidden' }}>
            <View style={{ height: '100%', width: `${r.pct}%`, backgroundColor: neg ? c.neg : c.pos }} />
          </View>
        </View>
      ))}
    </>
  );
}

export function MonthBar({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const c = useTheme();
  const btn = { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <Pressable style={btn} onPress={() => onChange(shiftMonth(month, -1))}><Txt w="b" size={22}>‹</Txt></Pressable>
      <Txt w="s" size={17}>{monthLabel(month)}</Txt>
      <Pressable style={btn} onPress={() => onChange(shiftMonth(month, 1))}><Txt w="b" size={22}>›</Txt></Pressable>
    </View>
  );
}

export function RecordRow({ k }: { k: Kayit }) {
  const { deleteKayit } = useStore();
  const { openSheet } = useSheet();
  const t = TYPES[k.type];
  const pos = k.type === 'alacak' || k.type === 'tahsilat';
  return (
    <Item style={{ paddingVertical: 4, paddingRight: 4 }}>
      <Pressable onPress={() => openSheet({ edit: k })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 6 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt>
            <Txt w="b">{t.n}</Txt>
            {k.party ? ' · ' + k.party : ''}
            {k.person ? ' · ' + k.person : ''}
            {k.category ? ' · ' + k.category : ''}
          </Txt>
          <Txt size={13} tone="mute">{formatDate(k.date)}{k.note ? ' · ' + k.note : ''}</Txt>
        </View>
        <Txt w="b" tone={pos ? 'pos' : 'neg'}>{formatTL(k.amount)}</Txt>
      </Pressable>
      <ConfirmButton label="Sil" onConfirm={() => deleteKayit(k.id)} />
    </Item>
  );
}

export const signTone = (v: Decimal): Tone => (v.gt(0) ? 'pos' : v.lt(0) ? 'neg' : 'ink');

export function Screen({ title, back, inTabs, fab = true, right, children }: { title: string; back?: { label: string; onPress: () => void }; inTabs?: boolean; fab?: boolean; right?: React.ReactNode; children: React.ReactNode }) {
  const c = useTheme();
  const ins = useSafeAreaInsets();
  const { openQuick } = useSheet();
  const fabBottom = inTabs ? TAB_BAR_H + ins.bottom + 14 : ins.bottom + 18;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: ins.top + 12, paddingHorizontal: 16, paddingBottom: 110 }}
        >
          <View style={{ marginBottom: 14 }}>
            {back ? <Ghost label={back.label} onPress={back.onPress} style={{ alignSelf: 'flex-start', marginBottom: 10 }} /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Txt w="b" size={21} numberOfLines={1} style={{ flex: 1 }}>{title}</Txt>
              {right}
            </View>
          </View>
          {children}
        </ScrollView>
        {fab ? <Pressable
          onPress={openQuick}
          style={{ position: 'absolute', right: 16, bottom: fabBottom, backgroundColor: c.pos, borderRadius: 28, paddingHorizontal: 22, minHeight: 48, justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } }}
        >
          <Txt w="b" style={{ color: '#fff' }}>+ Kayıt ekle</Txt>
        </Pressable> : null}
      </View>
    </View>
  );
}
