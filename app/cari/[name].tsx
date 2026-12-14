import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { balanceOf, lc, sortNewest } from '../../src/domain/calc';
import { formatTL } from '../../src/domain/money';
import { TYPES } from '../../src/domain/types';
import { useStore } from '../../src/data/store';
import { useSheet } from '../../src/components/sheetContext';
import { Big, Chip, Chips, Empty, H2, RecordRow, Screen } from '../../src/components/ui';

export default function CariDetay() {
  const { name: raw } = useLocalSearchParams<{ name: string }>();
  const name = String(raw ?? '');
  const router = useRouter();
  const { data } = useStore();
  const { openSheet } = useSheet();
  const v = balanceOf(data.kayitlar, name);
  const list = sortNewest(data.kayitlar.filter((k) => TYPES[k.type].b !== 0 && lc(k.party) === lc(name)));
  const shown = list[0]?.party ?? name;
  return (
    <Screen title={shown} back={{ label: '‹ Tüm cariler', onPress: () => (router.canGoBack() ? router.back() : router.replace('/cariler')) }}>
      <Big label={v.gt(0) ? 'Bu cari bana borçlu' : v.lt(0) ? 'Ben bu cariye borçluyum' : 'Hesap kapalı'} value={formatTL(v.abs())} />
      <Chips>
        <Chip label="+ Alacak" onPress={() => openSheet({ type: 'alacak', party: shown })} />
        <Chip label={v.lt(0) ? 'Borç öde' : 'Tahsilat al'} onPress={() => openSheet({ type: v.lt(0) ? 'odeme' : 'tahsilat', party: shown })} />
        <Chip label="+ Borç" onPress={() => openSheet({ type: 'borc', party: shown })} />
      </Chips>
      <H2 text="Hareketler" />
      {list.length ? list.map((k) => <RecordRow key={k.id} k={k} />) : <Empty text="Kayıt yok." />}
    </Screen>
  );
}
