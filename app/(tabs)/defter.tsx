import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { sortNewest } from '../../src/domain/calc';
import { D, parseAmount, toInputText } from '../../src/domain/money';
import { KayitType, TYPES, TYPE_ORDER } from '../../src/domain/types';
import { useStore } from '../../src/data/store';
import { Chip, Chips, Empty, Ghost, H2, Hint, Input, Label, RecordRow, Screen } from '../../src/components/ui';

export default function Defter() {
  const { data, setAcilisKasa } = useStore();
  const router = useRouter();
  const [filter, setFilter] = useState<KayitType | ''>('');
  const [kasaText, setKasaText] = useState(toInputText(data.acilisKasa));
  const [kasaMsg, setKasaMsg] = useState('');
  useEffect(() => setKasaText(toInputText(data.acilisKasa)), [data.acilisKasa]);

  const list = sortNewest(data.kayitlar.filter((k) => !filter || k.type === filter));

  const saveKasa = () => {
    const v = kasaText.trim() === '' ? '0' : parseAmount(kasaText);
    if (v === null) return setKasaMsg('Geçerli bir tutar yaz.');
    setAcilisKasa(D(v).toString());
    setKasaMsg('Kaydedildi.');
  };

  return (
    <Screen title="Defter" inTabs>
      <Chips>
        <Chip label="Hepsi" on={!filter} onPress={() => setFilter('')} />
        {TYPE_ORDER.map((k) => (
          <Chip key={k} label={TYPES[k].n} on={filter === k} onPress={() => setFilter(k)} />
        ))}
      </Chips>
      {list.length ? list.map((k) => <RecordRow key={k.id} k={k} />) : <Empty text="Kayıt yok." />}

      <H2 text="Ayarlar" />
      <Label text="Açılış kasası (₺)" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input style={{ flex: 1 }} value={kasaText} onChangeText={(t) => { setKasaText(t); setKasaMsg(''); }} keyboardType="decimal-pad" placeholder="0" />
        <Ghost label="Kaydet" onPress={saveKasa} />
      </View>
      {kasaMsg ? <Hint text={kasaMsg} /> : null}

      <Ghost label="Yedekler ve ürünler → Ayarlar" onPress={() => router.push('/ayarlar')} style={{ alignSelf: 'flex-start', marginTop: 14 }} />
    </Screen>
  );
}
