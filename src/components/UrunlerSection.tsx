import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { lc, resolveCategory } from '../domain/calc';
import { formatTL, parseAmount, toInputText } from '../domain/money';
import { TYPES, Urun } from '../domain/types';
import { useStore } from '../data/store';
import { useTheme } from './theme';
import { Chip, Chips, ConfirmButton, Empty, Ghost, H2, Input, Item, Label, Txt } from './ui';

type DType = Urun['defaultType'];

/** Fixed-price product list + add/edit form (used inside the Ayarlar screen). */
export function UrunlerSection() {
  const { data, addUrun, updateUrun, deleteUrun } = useStore();
  const c = useTheme();
  const [editId, setEditId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [dtype, setDtype] = useState<DType>('alacak');
  const [err, setErr] = useState('');

  const reset = () => {
    setOpen(false);
    setEditId(null);
    setName('');
    setPrice('');
    setDtype('alacak');
    setErr('');
  };

  const startEdit = (u: Urun) => {
    setEditId(u.id);
    setName(u.name);
    setPrice(toInputText(u.price));
    setDtype(u.defaultType);
    setErr('');
    setOpen(true);
  };

  const save = () => {
    const n = name.trim();
    if (!n) return setErr('Ürün adını yaz.');
    const p = parseAmount(price);
    if (!p || Number(p) <= 0) return setErr('Geçerli bir fiyat gir.');
    if (data.urunler.some((u) => u.id !== editId && lc(u.name) === lc(n))) return setErr('Bu isimde bir ürün var.');
    const prev = data.urunler.find((u) => u.id === editId);
    const draft = {
      name: n,
      price: p,
      categoryId: resolveCategory(data.kayitlar, n),
      defaultType: dtype,
      active: prev ? prev.active : true,
    };
    if (editId) updateUrun(editId, draft);
    else addUrun(draft);
    reset();
  };

  return (
    <View>
      {open ? (
        <View style={{ marginBottom: 14 }}>
          <H2 text={editId ? 'Ürünü düzenle' : 'Yeni ürün'} />
          <Label text="Ürün adı" />
          <Input value={name} onChangeText={(t) => { setName(t); setErr(''); }} placeholder="Örn. Disk" />
          <Label text="Fiyat (₺)" />
          <Input value={price} onChangeText={(t) => { setPrice(t); setErr(''); }} keyboardType="decimal-pad" placeholder="0" />
          <Label text="Varsayılan tür" />
          <Chips>
            <Chip label="Alacak" on={dtype === 'alacak'} onPress={() => setDtype('alacak')} />
            <Chip label="Tahsilat" on={dtype === 'tahsilat'} onPress={() => setDtype('tahsilat')} />
          </Chips>
          {err ? <Txt tone="neg" size={14} style={{ marginTop: 6 }}>{err}</Txt> : null}
          <Pressable onPress={save} style={{ marginTop: 14, backgroundColor: c.pos, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Txt w="b" style={{ color: '#fff' }}>Kaydet</Txt>
          </Pressable>
          <Ghost label="Vazgeç" onPress={reset} style={{ marginTop: 8 }} />
        </View>
      ) : (
        <Ghost label="+ Ürün ekle" onPress={() => setOpen(true)} style={{ alignSelf: 'flex-start', marginBottom: 14 }} />
      )}

      {data.urunler.length ? (
        data.urunler.map((u) => (
          <Item key={u.id} style={{ paddingVertical: 4, paddingRight: 4, opacity: u.active ? 1 : 0.55 }}>
            <Pressable onPress={() => startEdit(u)} style={{ flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center' }}>
              <Txt w="b">{u.name}</Txt>
              <Txt size={13} tone="mute">{formatTL(u.price)} · {TYPES[u.defaultType].n}</Txt>
            </Pressable>
            <Ghost label={u.active ? 'Aktif' : 'Pasif'} onPress={() => updateUrun(u.id, { name: u.name, price: u.price, categoryId: u.categoryId, defaultType: u.defaultType, active: !u.active })} style={{ borderColor: u.active ? c.pos : c.line }} />
            <ConfirmButton label="Sil" onConfirm={() => { deleteUrun(u.id); if (editId === u.id) reset(); }} />
          </Item>
        ))
      ) : (
        <Empty text="Henüz ürün yok. Sık yaptığın işi sabit fiyatla ekle." />
      )}
    </View>
  );
}
