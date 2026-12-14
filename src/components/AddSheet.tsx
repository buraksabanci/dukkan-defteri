import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { balances, canon, lc } from '../domain/calc';
import { isValidDate, todayStr, yesterdayStr } from '../domain/dates';
import { D, formatTL, parseAmount, toInputText } from '../domain/money';
import { Bucket, Kayit, KayitType, TYPES, TYPE_ORDER, Urun } from '../domain/types';
import { KayitDraft, useStore } from '../data/store';
import { CariPicker, CategoryPicker } from './Picker';
import { SheetRequest } from './sheetContext';
import { MAX_W, useTheme } from './theme';
import { Chip, Chips, ConfirmButton, Ghost, Hint, Input, Label, Txt } from './ui';

let lastType: KayitType = 'alacak';

export function AddSheet({ req, onClose }: { req: SheetRequest | null; onClose: () => void }) {
  return (
    <Modal visible={!!req} transparent animationType="slide" onRequestClose={onClose}>
      {req ? <Body key={JSON.stringify(req)} req={req} onClose={onClose} /> : null}
    </Modal>
  );
}

/** Tappable read-only field that opens a picker. */
function Field({ value, placeholder, onPress }: { value: string; placeholder: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={{ minHeight: 48, padding: 11, borderWidth: 1, borderColor: c.line, borderRadius: 10, backgroundColor: c.bg, justifyContent: 'center', flexDirection: 'row', alignItems: 'center' }}>
      <Txt tone={value ? 'ink' : 'mute'} style={{ flex: 1 }}>{value || placeholder}</Txt>
      <Txt tone="mute">▾</Txt>
    </Pressable>
  );
}

function Body({ req, onClose }: { req: SheetRequest; onClose: () => void }) {
  const c = useTheme();
  const ins = useSafeAreaInsets();
  const { data, addKayitlar, updateKayit, deleteKayit } = useStore();
  const edit: Kayit | undefined = req.edit;

  const [type, setType] = useState<KayitType>(edit?.type ?? req.type ?? lastType);
  const [amt, setAmt] = useState(edit ? toInputText(edit.amount) : '');
  const [party, setParty] = useState(edit?.party ?? req.party ?? '');
  const [cariOpen, setCariOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [scope, setScope] = useState<'gen' | 'per'>(edit?.person ? 'per' : 'gen');
  const [picked, setPicked] = useState<string[]>(edit?.person ? [edit.person] : []);
  const [cat, setCat] = useState(edit?.category ?? '');
  const [date, setDate] = useState(edit?.date ?? todayStr());
  const [note, setNote] = useState(edit?.note ?? '');
  const [err, setErr] = useState('');
  const [urunId, setUrunId] = useState('');
  const [qtyText, setQtyText] = useState('1');
  const [amtAuto, setAmtAuto] = useState(false);
  const [noteAuto, setNoteAuto] = useState(false);

  const urunler = data.urunler.filter((u) => u.active);
  const urun = data.urunler.find((u) => u.id === urunId);
  const qtyOf = (t: string) => Math.max(1, parseInt(t, 10) || 1);
  const qty = qtyOf(qtyText);

  const fill = (u: Urun, n: number) => {
    if (amtAuto) setAmt(toInputText(D(u.price).times(n).toFixed(2)));
    if (noteAuto || !note.trim()) {
      setNote(`${n} adet ${u.name} × ${formatTL(u.price)}`);
      setNoteAuto(true);
    }
  };
  // category -> product autofill (new records only)
  const changeCat = (v: string) => {
    setCat(v);
    if (edit) return;
    const u = urunler.find((x) => lc(x.categoryId ?? x.name) === lc(v));
    if (!u) {
      if (urunId) {
        setUrunId('');
        setQtyText('1');
        if (amtAuto) setAmt('');
        if (noteAuto) setNote('');
        setAmtAuto(false);
        setNoteAuto(false);
      }
      return;
    }
    if (u.id === urunId) return;
    setUrunId(u.id);
    setQtyText('1');
    setType(u.defaultType);
    setErr('');
    if (!amt.trim() || amtAuto) {
      setAmt(toInputText(D(u.price).toFixed(2)));
      setAmtAuto(true);
    }
    if (!note.trim() || noteAuto) {
      setNote(`1 adet ${u.name} × ${formatTL(u.price)}`);
      setNoteAuto(true);
    }
  };
  const setQty = (n: number) => {
    const v = Math.max(1, n);
    setQtyText(String(v));
    if (urun && amtAuto) fill(urun, v);
    else if (urun && noteAuto) fill(urun, v);
  };

  const qtyRow = urun ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, marginBottom: 6 }}>
      <Ghost label="−" onPress={() => setQty(qty - 1)} />
      <Input style={{ width: 70, textAlign: 'center' }} value={qtyText} keyboardType="number-pad" onChangeText={(t) => { const d = t.replace(/\D/g, ''); setQtyText(d); if (d && (amtAuto || noteAuto)) fill(urun, qtyOf(d)); }} onBlur={() => setQtyText(String(qty))} />
      <Ghost label="+" onPress={() => setQty(qty + 1)} />
      <Txt tone="mute" size={14}>adet</Txt>
    </View>
  ) : null;

  const meta = TYPES[type];
  const g = type === 'gider';
  const bucket: Bucket | '' = meta.cat ? 'is' : g ? (scope === 'per' ? 'per' : 'gen') : '';

  // party balance hint
  const bals = balances(data.kayitlar);
  const q = lc(party);
  const found = bals.find((b) => lc(b.name) === q);
  const pbal =
    found && !found.balance.isZero()
      ? found.balance.gt(0)
        ? `${found.name} bana ${formatTL(found.balance)} borçlu.`
        : `${found.name} cariesine ${formatTL(found.balance.neg())} borcum var.`
      : '';

  // personnel
  const people = edit?.person && !data.personeller.includes(edit.person) ? [...data.personeller, edit.person] : data.personeller;
  const togglePerson = (n: string) => {
    if (edit) setPicked([n]);
    else setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  };
  const amtParsed = parseAmount(amt) ?? '0';
  const ptot = picked.length ? `${picked.length} kişi × ${formatTL(amtParsed)} = ${formatTL(D(amtParsed).times(picked.length))}` : '';

  const submit = () => {
    const a = parseAmount(amt);
    if (!a || D(a).lte(0)) return setErr('Tutarı gir.');
    const d = date.trim() || todayStr();
    if (!isValidDate(d)) return setErr('Geçerli bir tarih gir (YYYY-AA-GG).');
    const base: KayitDraft = { type, amount: a, date: d, note: note.trim(), category: cat.trim(), party: '', person: '' };
    if (edit?.urunId) {
      base.urunId = edit.urunId;
      if (edit.quantity) base.quantity = edit.quantity;
    } else if (urun) {
      base.urunId = urun.id;
      base.quantity = qty;
    }
    if (!g) {
      const p = party.trim();
      if (!p) return setErr('Cari adını yaz.');
      base.party = canon(data.kayitlar, p);
      if (!meta.cat) base.category = '';
    }
    let recs: KayitDraft[] = [base];
    if (g && scope === 'per') {
      if (!picked.length) return setErr('En az bir personel seç.');
      recs = picked.map((person) => ({ ...base, person }));
    }
    if (g) recs.forEach((r) => (r.category = r.category || 'Diğer'));
    lastType = type;
    if (edit) updateKayit(edit.id, recs[0]);
    else addKayitlar(recs);
    onClose();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end', alignItems: 'center' }}>
      <Pressable style={{ flex: 1, width: '100%' }} onPress={onClose} />
      <View style={{ width: '100%', maxWidth: MAX_W, maxHeight: '94%', backgroundColor: c.card, borderTopLeftRadius: 18, borderTopRightRadius: 18 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 16 + ins.bottom }}>
          <Txt w="b" size={18} style={{ marginBottom: 4 }}>{edit ? 'Kaydı düzenle' : 'Kayıt ekle'}</Txt>
          {edit?.urunId ? (
            <Hint text={`Ürün: ${data.urunler.find((u) => u.id === edit.urunId)?.name ?? 'Silinmiş ürün'} × ${edit.quantity ?? 1} adet`} />
          ) : null}
          <Chips>
            {TYPE_ORDER.map((k) => (
              <Chip key={k} label={TYPES[k].n} on={k === type} onPress={() => { setType(k); setErr(''); }} />
            ))}
          </Chips>
          <Hint text={meta.h} />

          <Label text="Tutar (₺)" />
          <Input value={amt} onChangeText={(t) => { setAmt(t); setAmtAuto(false); }} keyboardType="decimal-pad" placeholder="0" />

          {!g ? (
            <View>
              <Label text="Cari adı" />
              <Field value={party} placeholder="Cari seç" onPress={() => setCariOpen(true)} />
              {pbal ? <Hint text={pbal} /> : null}
              <CariPicker visible={cariOpen} onClose={() => setCariOpen(false)} onPick={(n) => { setParty(n); setCariOpen(false); }} />
            </View>
          ) : (
            <View>
              <Label text="Gider kimin için?" />
              <Chips>
                <Chip label="Genel (dükkan)" on={scope === 'gen'} onPress={() => setScope('gen')} />
                <Chip label="Personel" on={scope === 'per'} onPress={() => setScope('per')} />
              </Chips>
              {scope === 'per' ? (
                <View>
                  <Label text="Personeller (her birine bu tutar yazılır)" />
                  {people.length ? (
                    <>
                      {!edit ? <Ghost label="Hepsini seç" onPress={() => setPicked(people)} style={{ alignSelf: 'flex-start', marginBottom: 8 }} /> : null}
                      {people.map((n) => {
                        const on = picked.includes(n);
                        return (
                          <Pressable key={n} onPress={() => togglePerson(n)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, minHeight: 44, borderWidth: 1, borderColor: c.line, borderRadius: 10, marginBottom: 6 }}>
                            <View style={{ width: 22, height: 22, borderRadius: edit ? 11 : 5, borderWidth: 2, borderColor: on ? c.pos : c.mute, backgroundColor: on ? c.pos : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                              {on ? <Txt w="b" size={13} style={{ color: '#fff' }}>✓</Txt> : null}
                            </View>
                            <Txt>{n}</Txt>
                          </Pressable>
                        );
                      })}
                    </>
                  ) : (
                    <Hint text="Önce Personel ekranından çalışan ekle." />
                  )}
                  {ptot ? <Hint text={ptot} /> : null}
                </View>
              ) : null}
            </View>
          )}

          {bucket ? (
            <View>
              <Label text={bucket === 'is' ? 'Yapılan iş' : 'Kategori'} />
              <Field value={cat} placeholder={bucket === 'is' ? 'Yapılan iş' : 'Kategori'} onPress={() => setCatOpen(true)} />
              {urun && !edit ? qtyRow : null}
              <CategoryPicker visible={catOpen} bucket={bucket} urunler={bucket === 'is' && !edit ? urunler : []} onClose={() => setCatOpen(false)} onPick={(v) => { changeCat(v); setCatOpen(false); }} />
            </View>
          ) : urun && !edit ? qtyRow : null}

          <Label text="Tarih" />
          <Chips>
            <Chip label="Bugün" on={date === todayStr()} onPress={() => setDate(todayStr())} />
            <Chip label="Dün" on={date === yesterdayStr()} onPress={() => setDate(yesterdayStr())} />
          </Chips>
          <Input value={date} onChangeText={setDate} placeholder="YYYY-AA-GG" autoCorrect={false} />

          <Label text="Not" />
          <Input value={note} onChangeText={(t) => { setNote(t); setNoteAuto(false); }} />

          {err ? <Txt tone="neg" size={14} style={{ marginTop: 8 }}>{err}</Txt> : null}

          <Pressable onPress={submit} style={{ marginTop: 14, backgroundColor: c.pos, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Txt w="b" style={{ color: '#fff' }}>Kaydet</Txt>
          </Pressable>
          <Ghost label="Vazgeç" onPress={onClose} style={{ marginTop: 8 }} />
          {edit ? (
            <View style={{ alignItems: 'center', marginTop: 4 }}>
              <ConfirmButton label="Sil" onConfirm={() => { deleteKayit(edit.id); onClose(); }} />
            </View>
          ) : null}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
