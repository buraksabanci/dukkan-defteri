import { useColorScheme } from 'react-native';

export const LIGHT = {
  bg: '#EEF3F2', card: '#fff', ink: '#14262B', mute: '#5E7378', line: '#D5E0DE',
  pos: '#0B7A6B', neg: '#B42318', acc: '#14262B', accfg: '#fff',
};
export const DARK = {
  bg: '#0E1A1D', card: '#162428', ink: '#E6F0EE', mute: '#8FA7AB', line: '#263A3F',
  pos: '#4FD1B8', neg: '#FF8A7D', acc: '#E6F0EE', accfg: '#0E1A1D',
};
export type Colors = typeof LIGHT;

export const useTheme = (): Colors => (useColorScheme() === 'dark' ? DARK : LIGHT);

export const FONT = { r: 'Figtree_400Regular', s: 'Figtree_600SemiBold', b: 'Figtree_800ExtraBold' } as const;

export const TAB_BAR_H = 56;
export const MAX_W = 560;
