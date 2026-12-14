import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/components/theme';
import { kasa, monthSummary, totals, urunSummary } from '../../src/domain/calc';
import { currentMonth } from '../../src/domain/dates';
import { formatTL } from '../../src/domain/money';
import { useStore } from '../../src/data/store';
import { BarList, Big, H2, Item, MonthBar, Screen, Stat, Txt } from '../../src/components/ui';

export default function Ozet() {
  const { data } = useStore();
  const router = useRouter();
  const c = useTheme();
  const [month, setMonth] = useState(currentMonth());
  const { alacak, borc } = totals(data.kayitlar);
  const k = kasa(data);
  const m = monthSummary(data.kayitlar, month);
  const urunRows = urunSummary(data.kayitlar, data.urunler, month);
  return (
    <Screen
      title="Özet"
      inTabs
      right={
        <Pressable onPress={() => router.push('/ayarlar')} accessibilityLabel="Ayarlar" style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}>
          <Txt size={22}>⚙</Txt>
        </Pressable>
      }
    >
      <MonthBar month={month} onChange={setMonth} />
      <Big label="Net durum (kasa + alacak − borç)" value={formatTL(k.plus(alacak).minus(borc))} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 10 }}>
        <Stat label="Toplam alacağım" value={formatTL(alacak)} tone="pos" />
        <Stat label="Toplam borcum" value={formatTL(borc)} tone="neg" />
        <Stat label="Bu ay yapılan iş" value={formatTL(m.is)} />
        <Stat label="Bu ay tahsilat" value={formatTL(m.tahsilat)} tone="pos" />
        <Stat label="Bu ay gider" value={formatTL(m.gider)} tone="neg" />
        <Stat label="Kasa" value={formatTL(k)} />
      </View>
      <H2 text="Yapılan işler, kategoriye göre" />
      <BarList rows={m.isCats} emptyText="Bu ay kayıt yok." />
      <H2 text="Giderler, kategoriye göre" />
      <BarList rows={m.giderCats} neg emptyText="Bu ay kayıt yok." />
      {urunRows.length ? (
        <>
          <H2 text="Ürün Bazında" />
          {urunRows.map((r) => (
            <Item key={r.key}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt w="b">{r.name}</Txt>
                <Txt size={13} tone="mute">{r.adet} adet</Txt>
              </View>
              <Txt w="b">{formatTL(r.total)}</Txt>
            </Item>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
