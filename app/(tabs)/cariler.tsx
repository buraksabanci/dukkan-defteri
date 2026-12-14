import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { balances } from '../../src/domain/calc';
import { formatTL } from '../../src/domain/money';
import { useStore } from '../../src/data/store';
import { Empty, Item, Screen, Txt, signTone } from '../../src/components/ui';

export default function Cariler() {
  const { data } = useStore();
  const router = useRouter();
  const list = balances(data.kayitlar).sort((a, b) => b.balance.abs().comparedTo(a.balance.abs()));
  return (
    <Screen title="Cariler" inTabs>
      {list.length ? (
        list.map((c) => (
          <Item key={c.name} onPress={() => router.push({ pathname: '/cari/[name]', params: { name: c.name } })}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt w="b">{c.name}</Txt>
              <Txt size={13} tone="mute">{c.balance.gt(0) ? 'Bana borçlu' : c.balance.lt(0) ? 'Ben borçluyum' : 'Hesap kapalı'}</Txt>
            </View>
            <Txt w="b" tone={signTone(c.balance)}>{formatTL(c.balance.abs())}</Txt>
          </Item>
        ))
      ) : (
        <Empty text="Henüz cari yok. “Kayıt ekle” ile ilk alacağı yaz, cari otomatik oluşur." />
      )}
    </Screen>
  );
}
