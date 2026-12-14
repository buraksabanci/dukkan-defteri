import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { recentCariler, canon, categoriesFor, lc } from '../domain/calc';
import { formatTL } from '../domain/money';
import { Bucket, Urun } from '../domain/types';
import { useStore } from '../data/store';
import { MAX_W, useTheme } from './theme';
import { Ghost, Input, Txt } from './ui';

/** Bottom-sheet modal shell shared by the pickers. */
export function PickerModal({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const c = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end', alignItems: 'center' }}>
        <Pressable style={{ flex: 1, width: '100%' }} onPress={onClose} />
        <View style={{ width: '100%', maxWidth: MAX_W, maxHeight: '80%', backgroundColor: c.card, borderTopLeftRadius: 18, borderTopRightRadius: 18 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 16 + ins.bottom }}>
            <Txt w="b" size={18} style={{ marginBottom: 10 }}>{title}</Txt>
            {children}
            <Ghost label="Vazgeç" onPress={onClose} style={{ marginTop: 6 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function PickRow({ label, right, onPress, tone }: { label: string; right?: string; onPress: () => void; tone?: 'mute' }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 52, paddingHorizontal: 12, borderWidth: 1, borderColor: c.line, borderRadius: 12, marginBottom: 6 }}>
      <Txt tone={tone} style={{ flexShrink: 1 }}>{label}</Txt>
      {right ? <Txt tone="mute" size={14}>{right}</Txt> : null}
    </Pressable>
  );
}

/** Text input + live filtered cari list + "add as new" button. The only keyboard in the quick flow. */
export function CariSearch({ onPick }: { onPick: (name: string) => void }) {
  const { data } = useStore();
  const c = useTheme();
  const [q, setQ] = useState('');
  const all = recentCariler(data.kayitlar);
  const key = lc(q);
  const list = (key ? all.filter((n) => lc(n).includes(key)) : all).slice(0, 8);
  const exact = all.some((n) => lc(n) === key);
  return (
    <View>
      <Input value={q} onChangeText={setQ} placeholder="Cari adı yaz" autoFocus autoCorrect={false} returnKeyType="done" onSubmitEditing={() => { if (q.trim()) onPick(all.find((n) => lc(n) === key) ?? canon(data.kayitlar, q)); }} />
      <View style={{ marginTop: 8 }}>
        {list.map((n) => (
          <PickRow key={n} label={n} onPress={() => onPick(n)} />
        ))}
        {q.trim() && !exact ? (
          <Pressable onPress={() => onPick(canon(data.kayitlar, q))} style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.pos }}>
            <Txt w="b" style={{ color: '#fff' }}>{`‘${q.trim()}’ olarak ekle`}</Txt>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function CariPicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (name: string) => void }) {
  const { data } = useStore();
  const [search, setSearch] = useState(false);
  const recent = recentCariler(data.kayitlar).slice(0, 12);
  const close = () => { setSearch(false); onClose(); };
  const pick = (n: string) => { setSearch(false); onPick(n); };
  return (
    <PickerModal visible={visible} title="Cari seç" onClose={close}>
      {search ? (
        <CariSearch onPick={pick} />
      ) : (
        <>
          {recent.map((n) => (
            <PickRow key={n} label={n} onPress={() => pick(n)} />
          ))}
          <PickRow label="🔍 Ara / Yeni cari" tone="mute" onPress={() => setSearch(true)} />
        </>
      )}
    </PickerModal>
  );
}

export function CategoryPicker({
  visible, onClose, onPick, bucket, urunler,
}: { visible: boolean; onClose: () => void; onPick: (cat: string) => void; bucket: Bucket; urunler: Urun[] }) {
  const { data } = useStore();
  const c = useTheme();
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const isJob = bucket === 'is';
  const productCats = new Set(urunler.map((u) => lc(u.categoryId ?? u.name)));
  const cats = categoriesFor(data.kayitlar, bucket).filter((x) => !productCats.has(lc(x)));
  const close = () => { setTyping(false); setText(''); onClose(); };
  const pick = (v: string) => { setTyping(false); setText(''); onPick(v); };
  const key = lc(text);
  const prodHits = isJob ? urunler.filter((u) => !key || lc(u.name).includes(key)) : [];
  const catHits = cats.filter((x) => !key || lc(x).includes(key));
  const exactProd = isJob ? urunler.find((u) => lc(u.name) === key || lc(u.categoryId ?? u.name) === key) : undefined;
  const exactCat = cats.find((x) => lc(x) === key);
  /** finish typing: existing match (same spelling) or the new text */
  const submit = () => {
    if (!text.trim()) return;
    pick(exactProd ? (exactProd.categoryId ?? exactProd.name) : exactCat ?? text.trim());
  };
  return (
    <PickerModal visible={visible} title={isJob ? 'Yapılan iş seç' : 'Kategori seç'} onClose={close}>
      {typing ? (
        <View>
          <Input value={text} onChangeText={setText} placeholder={isJob ? 'Yapılan işi yaz' : 'Kategori yaz'} autoFocus autoCorrect={false} returnKeyType="done" onSubmitEditing={submit} />
          <View style={{ marginTop: 8 }}>
            {prodHits.map((u) => (
              <PickRow key={u.id} label={u.name} right={formatTL(u.price)} onPress={() => pick(u.categoryId ?? u.name)} />
            ))}
            {catHits.map((x) => (
              <PickRow key={x} label={x} onPress={() => pick(x)} />
            ))}
            {text.trim() && !exactProd && !exactCat ? (
              <Pressable onPress={submit} style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.pos }}>
                <Txt w="b" style={{ color: '#fff' }}>{`‘${text.trim()}’ olarak ekle`}</Txt>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : (
        <>
          {bucket === 'is' ? urunler.map((u) => (
            <PickRow key={u.id} label={u.name} right={formatTL(u.price)} onPress={() => pick(u.categoryId ?? u.name)} />
          )) : null}
          {cats.map((x) => (
            <PickRow key={x} label={x} onPress={() => pick(x)} />
          ))}
          <PickRow label={isJob ? '🔍 Ara / Yeni iş' : '🔍 Ara / Yeni kategori'} tone="mute" onPress={() => setTyping(true)} />
        </>
      )}
    </PickerModal>
  );
}
