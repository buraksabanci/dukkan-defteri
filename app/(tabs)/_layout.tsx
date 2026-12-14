import { Tabs } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT, TAB_BAR_H, useTheme } from '../../src/components/theme';

export default function TabsLayout() {
  const c = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.pos,
        tabBarInactiveTintColor: c.mute,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line, height: TAB_BAR_H + ins.bottom, paddingBottom: ins.bottom },
        tabBarIconStyle: { display: 'none' },
        tabBarItemStyle: { justifyContent: 'center' },
        tabBarLabelStyle: { fontFamily: FONT.b, fontSize: 14 },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Özet' }} />
      <Tabs.Screen name="cariler" options={{ title: 'Cariler' }} />
      <Tabs.Screen name="personel" options={{ title: 'Personel' }} />
      <Tabs.Screen name="defter" options={{ title: 'Defter' }} />
    </Tabs>
  );
}
