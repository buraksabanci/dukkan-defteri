import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { lc, sortNewest } from '../../src/domain/calc';
import { currentMonth } from '../../src/domain/dates';
import { formatTL, sum } from '../../src/domain/money';
import { useStore } from '../../src/data/store';
import { Big, Empty, H2, MonthBar, RecordRow, Screen } from '../../src/components/ui';

export default function PersonelDetay() {
  const p = useLocalSearchParams<{ name: string; month?: string }>();
  const name = String(p.name ?? '');
  const router = useRouter();
  const { data } = useStore();
  const [month, setMonth] = useState(p.month ? String(p.month) : currentMonth());
  const list = sortNewest(data.kayitlar.filter((k) => k.type === 'gider' && k.person && lc(k.person) === lc(name) && k.date.startsWith(month)));
  return (
    <Screen title={name} back={{ label: '‹ Tüm personel', onPress: () => (router.canGoBack() ? router.back() : router.replace('/personel')) }}>
      <MonthBar month={month} onChange={setMonth} />
      <Big label={`${name} toplam`} value={formatTL(sum(list.map((k) => k.amount)))} />
      <H2 text="Hareketler" />
      {list.length ? list.map((k) => <RecordRow key={k.id} k={k} />) : <Empty text="Bu dönemde kayıt yok." />}
    </Screen>
  );
}
