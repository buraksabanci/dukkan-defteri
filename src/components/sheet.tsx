import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddSheet } from './AddSheet';
import { QuickSheet } from './QuickSheet';
import { SheetCtx, SheetRequest } from './sheetContext';
import { MAX_W, useTheme } from './theme';
import { Txt } from './ui';

interface Toast { text: string; undo?: () => void; nonce: number }

export function SheetProvider({ children }: { children: React.ReactNode }) {
  const c = useTheme();
  const ins = useSafeAreaInsets();
  const [req, setReq] = useState<(SheetRequest & { nonce: number }) | null>(null);
  const [quick, setQuick] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideToast = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setToast(null);
  }, []);
  const showToast = useCallback((text: string, undo?: () => void) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ text, undo, nonce: Date.now() });
    timer.current = setTimeout(() => setToast(null), 5000);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const api = useMemo(
    () => ({
      openSheet: (r: SheetRequest) => setReq({ ...r, nonce: Date.now() }),
      openQuick: () => setQuick(true),
      showToast,
    }),
    [showToast],
  );

  return (
    <SheetCtx.Provider value={api}>
      {children}
      <QuickSheet
        visible={quick}
        onClose={() => setQuick(false)}
        onDetailed={(r) => { setQuick(false); setReq({ ...r, nonce: Date.now() }); }}
      />
      <AddSheet req={req} onClose={() => setReq(null)} />
      {toast ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: ins.bottom + 76, alignItems: 'center', paddingHorizontal: 16 }}>
          <View style={{ width: '100%', maxWidth: MAX_W, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.acc, borderRadius: 14, paddingLeft: 16, paddingRight: 4, minHeight: 52, elevation: 8 }}>
            <Txt style={{ flex: 1, color: c.accfg }} size={14} numberOfLines={2}>{toast.text}</Txt>
            {toast.undo ? (
              <Pressable onPress={() => { toast.undo?.(); hideToast(); }} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
                <Txt w="b" size={14} style={{ color: c.accfg, textDecorationLine: 'underline' }}>Geri al</Txt>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </SheetCtx.Provider>
  );
}
