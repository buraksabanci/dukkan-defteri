import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { personSummary } from '../../src/domain/calc';
import { currentMonth } from '../../src/domain/dates';
import { formatTL } from '../../src/domain/money';
import { useStore } from '../../src/data/store';
import { Big, ConfirmButton, Empty, Ghost, H2, Hint, Input, Item, MonthBar, Screen, Txt } from '../../src/components/ui';

export default function Personel() {
  const { data, addPersonel, removePersonel } = useStore();
  const router = useRouter();
  const [month, setMonth] = useState(currentMonth());
  const [name, setName] = useState('');
  const { rows, total } = personSummary(data.kayitlar, data.personeller, month);
  const add = () => {
    addPersonel(name);
    setName('');
  };
  return (
    <Screen title="Personel" inTabs>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={name} onChangeText={setName} placeholder="Çalışan adı" onSubmitEditing={add} />
        <Ghost label="Ekle" onPress={add} />
      </View>
      <H2 text="Personel gideri" />
      <MonthBar month={month} onChange={setMonth} />
      <Big label="Toplam personel gideri" value={formatTL(total)} />
      <H2 text="Kişi bazında" />
      {rows.length ? (
        <>
          {rows.map((r) => (
            <Item key={r.name} onPress={() => router.push({ pathname: '/personel/[name]', params: { name: r.name, month } })} style={{ paddingVertical: 4, paddingRight: 4 }}>
              <View style={{ flex: 1, minWidth: 0, paddingVertical: 6 }}>
                <Txt w="b">{r.name}</Txt>
                <Txt size={13} tone="mute">{r.cats.map(([k, a]) => `${k} ${formatTL(a)}`).join(' · ') || 'Kayıt yok'}</Txt>
              </View>
              <Txt w="b" tone="neg">{formatTL(r.total)}</Txt>
              {data.personeller.includes(r.name) ? <ConfirmButton label="Çıkar" onConfirm={() => removePersonel(r.name)} /> : null}
            </Item>
          ))}
          <Hint text="Çıkardığın çalışanın eski giderleri raporda kalır." />
        </>
      ) : (
        <Empty text="Henüz çalışan yok." />
      )}
    </Screen>
  );
}
