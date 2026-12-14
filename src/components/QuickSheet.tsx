import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { recentCariler } from '../domain/calc';
import { todayStr } from '../domain/dates';
import { D, formatTL } from '../domain/money';
import { KayitType, TYPES, TYPE_ORDER, Urun } from '../domain/types';
import { KayitDraft, useStore } from '../data/store';
import { CariSearch } from './Picker';
import { SheetRequest, useSheet } from './sheetContext';
import { MAX_W, useTheme } from './theme';
import { Chip, Chips, Ghost, Hint, Txt } from './ui';

type Step = 1 | 2 | 3 | 4;

export function QuickSheet({ visible, onClose, onDetailed }: { visible: boolean; onClose: () => void; onDetailed: (r: SheetRequest) => void }) {
  return visible ? <Body onClose={onClose} onDetailed={onDetailed} /> : null;
}

function Tile({ children, onPress, on, cols = 3 }: { children: React.ReactNode; onPress: () => void; on?: boolean; cols?: 2 | 3 }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{ width: cols === 3 ? '31.5%' : '48.5%', minHeight: 56, paddingVertical: 8, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: on ? c.pos : c.line, backgroundColor: on ? c.pos : c.bg }}
    >
      {children}
    </Pressable>
  );
}

const Grid = ({ children }: { children: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{children}</View>
);

function Body({ onClose, onDetailed }: { onClose: () => void; onDetailed: (r: SheetRequest) => void }) {
  const c = useTheme();
  const ins = useSafeAreaInsets();
  const router = useRouter();
  const { data, addKayitlar, deleteKayit } = useStore();
  const { showToast } = useSheet();

  const [step, setStep] = useState<Step>(1);
  const [urun, setUrun] = useState<Urun | null>(null);
  const [qty, setQty] = useState(0);
  const [more, setMore] = useState(false);
  const [moreN, setMoreN] = useState(13);
  const [party, setParty] = useState('');
  const [search, setSearch] = useState(false);

  const urunler = data.urunler.filter((u) => u.active);
  const cariler = recentCariler(data.kayitlar).slice(0, 12);

  const back = () => {
    if (step === 1) return onClose();
    if (step === 3 && search) return setSearch(false);
    setStep((s) => (s - 1) as Step);
  };

  const summary = [urun?.name, qty ? `${qty} adet` : '', party].filter(Boolean).join(' · ');

  const save = (cash: boolean) => {
    if (!urun || !qty || !party) return;
    const total = D(urun.price).times(qty).toFixed(2);
    const date = todayStr();
    const alacak: KayitDraft = {
      type: 'alacak', amount: total, date, category: urun.categoryId ?? urun.name, party, person: '',
      note: `${qty} adet ${urun.name} × ${formatTL(urun.price)}`, urunId: urun.id, quantity: qty,
    };
    const list: KayitDraft[] = [alacak];
    if (cash) list.push({ type: 'tahsilat', amount: total, date, category: '', party, person: '', note: 'Peşin' });
    const ids = addKayitlar(list);
    showToast(`✓ ${party} · ${qty} ${urun.name} · ${formatTL(total)}`, () => ids.forEach(deleteKayit));
    onClose();
  };

  const detailed = (type?: KayitType) => onDetailed(type ? { type } : {});

  const pickUrun = (u: Urun) => { setUrun(u); setStep(2); };
  const pickQty = (n: number) => { setQty(n); setStep(3); };
  const pickParty = (n: string) => { setParty(n); setSearch(false); setStep(4); };

  const total = urun && qty ? D(urun.price).times(qty) : null;
  const title = step === 1 ? 'Ne yaptın?' : step === 2 ? 'Kaç adet?' : step === 3 ? 'Kime?' : 'Ödeme?';

  return (
    <Modal visible transparent animationType="slide" onRequestClose={back}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end', alignItems: 'center' }}>
      <Pressable style={{ flex: 1, width: '100%' }} onPress={onClose} />
      <View style={{ width: '100%', maxWidth: MAX_W, maxHeight: '94%', backgroundColor: c.card, borderTopLeftRadius: 18, borderTopRightRadius: 18 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 16 + ins.bottom }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {step > 1 ? (
              <Pressable onPress={back} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Txt w="b" size={22}>←</Txt>
              </Pressable>
            ) : null}
            <Txt tone="mute" size={14} numberOfLines={1} style={{ flex: 1 }}>{summary || 'Hızlı kayıt'}</Txt>
            <Pressable onPress={onClose} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Txt w="b" size={20}>✕</Txt>
            </Pressable>
          </View>
          <Txt w="b" size={22} style={{ marginTop: 2 }}>{title}</Txt>

          {step === 1 ? (
            <View>
              {urunler.length ? (
                <Grid>
                  {urunler.map((u) => (
                    <Tile key={u.id} onPress={() => pickUrun(u)}>
                      <Txt w="b" size={15} style={{ textAlign: 'center' }}>{u.name}</Txt>
                      <Txt tone="mute" size={13}>{formatTL(u.price)}</Txt>
                    </Tile>
                  ))}
                </Grid>
              ) : (
                <View style={{ marginTop: 8 }}>
                  <Hint text="Sık yaptığın işleri Ayarlar › Sabit Fiyatlı Ürünler'den ekle, burada tek dokunuşla çıksın." />
                  <Ghost label="Ürünleri ekle" onPress={() => { onClose(); router.push('/ayarlar'); }} />
                </View>
              )}
              <Txt size={13} tone="mute" style={{ marginTop: 16 }}>Diğer kayıtlar</Txt>
              <Chips>
                {TYPE_ORDER.map((k) => (
                  <Chip key={k} label={TYPES[k].n} onPress={() => detailed(k)} />
                ))}
              </Chips>
            </View>
          ) : null}

          {step === 2 && urun ? (
            <View>
              <Grid>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <Tile key={n} on={n === qty} onPress={() => pickQty(n)}>
                    <Txt w="b" size={22}>{n}</Txt>
                  </Tile>
                ))}
              </Grid>
              {more ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }}>
                  <Ghost label="−" onPress={() => setMoreN((n) => Math.max(1, n - 1))} style={{ minWidth: 56 }} />
                  <Txt w="b" size={22} style={{ minWidth: 48, textAlign: 'center' }}>{moreN}</Txt>
                  <Ghost label="+" onPress={() => setMoreN((n) => n + 1)} style={{ minWidth: 56 }} />
                  <Pressable onPress={() => pickQty(moreN)} style={{ flex: 1, minHeight: 56, borderRadius: 12, backgroundColor: c.pos, alignItems: 'center', justifyContent: 'center' }}>
                    <Txt w="b" style={{ color: '#fff' }}>Devam</Txt>
                  </Pressable>
                </View>
              ) : (
                <Ghost label="Daha fazla" onPress={() => setMore(true)} style={{ marginTop: 14, alignSelf: 'flex-start' }} />
              )}
              <Txt tone="mute" style={{ marginTop: 12 }}>
                {more
                  ? `${moreN} × ${formatTL(urun.price)} = ${formatTL(D(urun.price).times(moreN))}`
                  : `1 adet = ${formatTL(urun.price)}`}
              </Txt>
            </View>
          ) : null}

          {step === 3 ? (
            search ? (
              <View style={{ marginTop: 8 }}>
                <CariSearch onPick={pickParty} />
              </View>
            ) : (
              <Grid>
                {cariler.map((n) => (
                  <Tile key={n} onPress={() => pickParty(n)}>
                    <Txt w="b" size={15} style={{ textAlign: 'center' }} numberOfLines={2}>{n}</Txt>
                  </Tile>
                ))}
                <Tile onPress={() => setSearch(true)}>
                  <Txt size={14} style={{ textAlign: 'center' }}>🔍 Ara / Yeni cari</Txt>
                </Tile>
              </Grid>
            )
          ) : null}

          {step === 4 && urun ? (
            <View>
              {total ? <Txt tone="mute" style={{ marginTop: 4 }}>{`${qty} × ${formatTL(urun.price)} = ${formatTL(total)}`}</Txt> : null}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                {([
                  { cash: false, label: 'Veresiye', sub: 'Alacak yaz', hint: urun.defaultType === 'alacak' },
                  { cash: true, label: 'Peşin aldım', sub: 'Alacak + tahsilat', hint: urun.defaultType === 'tahsilat' },
                ]).map((o) => (
                  <Pressable
                    key={o.label}
                    onPress={() => save(o.cash)}
                    style={{ flex: 1, minHeight: 96, borderRadius: 14, borderWidth: 2, borderColor: o.hint ? c.pos : c.line, backgroundColor: o.hint ? c.pos : c.bg, alignItems: 'center', justifyContent: 'center', padding: 8 }}
                  >
                    <Txt w="b" size={18} style={{ color: o.hint ? '#fff' : c.ink }}>{o.label}</Txt>
                    <Txt size={13} style={{ color: o.hint ? '#fff' : c.mute, marginTop: 2 }}>{o.sub}</Txt>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
    </Modal>
  );
}
