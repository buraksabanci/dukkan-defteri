import { Figtree_400Regular, Figtree_600SemiBold, Figtree_800ExtraBold, useFonts } from '@expo-google-fonts/figtree';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SheetProvider } from '../src/components/sheet';
import { useTheme } from '../src/components/theme';
import { StoreProvider, useStore } from '../src/data/store';

function Gate({ fontsReady }: { fontsReady: boolean }) {
  const { ready } = useStore();
  const c = useTheme();
  if (!ready || !fontsReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
        <ActivityIndicator color={c.pos} />
      </View>
    );
  }
  return (
    <SheetProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
    </SheetProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Figtree_400Regular, Figtree_600SemiBold, Figtree_800ExtraBold });
  return (
    <StoreProvider>
      <StatusBar style="auto" />
      <Gate fontsReady={fontsLoaded || !!fontError} />
    </StoreProvider>
  );
}
