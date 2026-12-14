import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Backup, deleteBackup, listBackups, parseAppData, saveBackup } from '../../src/data/repository';
import { useStore } from '../../src/data/store';
import { fromWorkbook, templateWorkbook, toWorkbook, workbookFromBase64, workbookToBytes } from '../../src/data/excel';
import { MIME_JSON, MIME_XLSX, pickFile, shareFile } from '../../src/data/files';
import { AppData } from '../../src/domain/types';
import { useTheme } from '../../src/components/theme';
import { UrunlerSection } from '../../src/components/UrunlerSection';
import { ConfirmButton, Ghost, Hint, Input, Item, Screen, Txt } from '../../src/components/ui';

const AUTO_NAME = 'Geri yükleme öncesi otomatik yedek';
const pad = (n: number) => String(n).padStart(2, '0');
const dmy = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
};
const hm = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const stamp = () => new Date().toISOString().slice(0, 10);

interface Pending {
  data: AppData;
  title: string;
  errors: string[];
}

function SectionTitle({ text }: { text: string }) {
  const c = useTheme();
  return (
    <View style={{ marginTop: 26, marginBottom: 10, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.line }}>
      <Txt w="b" size={19}>{text}</Txt>
    </View>
  );
}

function SubTitle({ text }: { text: string }) {
  return <Txt w="s" size={15} tone="mute" style={{ marginTop: 16, marginBottom: 8 }}>{text}</Txt>;
}

export default function Ayarlar() {
  const router = useRouter();
  const c = useTheme();
  const { data, replaceData } = useStore();
  const [backups, setBackups] = useState<Backup[]>([]);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [msg, setMsg] = useState('');
  const [bad, setBad] = useState(false);

  const say = (m: string, isBad = false) => { setMsg(m); setBad(isBad); };

  useEffect(() => {
    listBackups().then(setBackups);
  }, []);

  /** Auto-backs up the current data, then replaces it. */
  const restore = useCallback(async (next: AppData, okText: string) => {
    try {
      setBackups(await saveBackup(AUTO_NAME, data));
    } catch {
      return say('Otomatik yedek alınamadı; veri değiştirilmedi.', true);
    }
    replaceData(next);
    setPending(null);
    say(okText);
  }, [data, replaceData]);

  const makeBackup = async () => {
    try {
      setBackups(await saveBackup(name, data));
      setName('');
      setNaming(false);
      say('Yedek alındı.');
    } catch {
      say('Yedek alınamadı.', true);
    }
  };

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      say(e instanceof Error && e.message ? e.message : 'İşlem başarısız oldu.', true);
    }
  };

  const loadJson = () => run(async () => {
    const f = await pickFile();
    if (!f) return;
    let parsed: AppData | null = null;
    try {
      parsed = parseAppData(JSON.parse(await f.text()));
    } catch {
      parsed = null;
    }
    if (!parsed) return say('Dosya okunamadı veya geçerli bir yedek değil.', true);
    setPending({ data: parsed, title: `${parsed.kayitlar.length} kayıt, ${parsed.urunler.length} ürün bulundu.`, errors: [] });
    say('');
  });

  const loadExcel = () => run(async () => {
    const f = await pickFile();
    if (!f) return;
    let res;
    try {
      res = fromWorkbook(workbookFromBase64(await f.base64()));
    } catch {
      return say('Excel dosyası okunamadı.', true);
    }
    const { data: d, errors } = res;
    if (!d.kayitlar.length && !d.urunler.length && !d.personeller.length) {
      return say(errors.length ? `İçe aktarılacak geçerli satır yok. ${errors.slice(0, 5).join(' ')}` : 'Dosyada kayıt bulunamadı.', true);
    }
    setPending({ data: d, title: `${d.kayitlar.length} kayıt, ${d.urunler.length} ürün bulundu.`, errors });
    say('');
  });

  return (
    <Screen title="Ayarlar" fab={false} back={{ label: '‹ Geri', onPress: () => router.back() }}>
      <SectionTitle text="Yedekler" />
      <Hint text="Veriler bu cihazda durur. Düzenli yedek al." style={{ marginTop: 0 }} />

      {naming ? (
        <View style={{ marginBottom: 8 }}>
          <Input value={name} onChangeText={setName} placeholder="Yedek adı (isteğe bağlı)" autoFocus />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <Pressable onPress={makeBackup} style={{ flex: 1, backgroundColor: c.pos, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Txt w="b" style={{ color: '#fff' }}>Kaydet</Txt>
            </Pressable>
            <Ghost label="Vazgeç" onPress={() => { setNaming(false); setName(''); }} />
          </View>
        </View>
      ) : (
        <Ghost label="Yedek al" onPress={() => setNaming(true)} style={{ alignSelf: 'flex-start' }} />
      )}

      <SubTitle text={`Kayıtlı yedekler (${backups.length})`} />
      {backups.length ? (
        backups.map((b) => (
          <Item key={b.id} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 2 }}>
            <Txt w="b">{b.name || `${dmy(b.createdAt)} tarihli yedek`}</Txt>
            <Txt size={13} tone="mute">{dmy(b.createdAt)} {hm(b.createdAt)} · {b.data.kayitlar.length} kayıt</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <ConfirmButton
                label="Yükle"
                onConfirm={() => run(() => restore(b.data, 'Yedek yüklendi.'))}
              />
              <Ghost label="Paylaş" onPress={() => run(() => shareFile(`yedek-${b.createdAt.slice(0, 10)}.json`, JSON.stringify(b.data), MIME_JSON))} />
              <ConfirmButton label="Sil" onConfirm={() => run(async () => setBackups(await deleteBackup(b.id)))} />
            </View>
          </Item>
        ))
      ) : (
        <Hint text="Henüz yedek yok." />
      )}

      <SubTitle text="Dosyadan yükle" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Ghost label="Dosyadan yükle (JSON)" onPress={loadJson} />
        <Ghost label="Excel'den yükle" onPress={loadExcel} />
      </View>

      {pending ? (
        <View style={{ marginTop: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12 }}>
          <Txt w="b">{pending.title}</Txt>
          <Txt size={14} tone="mute" style={{ marginTop: 4 }}>
            Mevcut veri önce "{AUTO_NAME}" olarak saklanır, sonra bununla değiştirilir.
          </Txt>
          {pending.errors.length ? (
            <View style={{ marginTop: 8 }}>
              <Txt size={14} tone="neg" w="s">{pending.errors.length} satır atlanacak:</Txt>
              {pending.errors.slice(0, 5).map((e, i) => <Txt key={i} size={13} tone="neg">{e}</Txt>)}
              {pending.errors.length > 5 ? <Txt size={13} tone="mute">… ve {pending.errors.length - 5} hata daha</Txt> : null}
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Pressable onPress={() => run(() => restore(pending.data, 'Veri yüklendi.'))} style={{ flex: 1, backgroundColor: c.pos, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Txt w="b" style={{ color: '#fff' }}>{pending.errors.length ? 'Geçerlileri yükle' : 'Yükle'}</Txt>
            </Pressable>
            <Ghost label="Vazgeç" onPress={() => setPending(null)} />
          </View>
        </View>
      ) : null}

      <SubTitle text="Excel" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Ghost label="Excel'e aktar" onPress={() => run(() => shareFile(`muhasebe-${stamp()}.xlsx`, workbookToBytes(toWorkbook(data)), MIME_XLSX))} />
        <Ghost label="Boş Excel şablonu" onPress={() => run(() => shareFile('muhasebe-sablon.xlsx', workbookToBytes(templateWorkbook()), MIME_XLSX))} />
      </View>

      {msg ? <Txt size={14} tone={bad ? 'neg' : 'mute'} style={{ marginTop: 10 }}>{msg}</Txt> : null}

      <SectionTitle text="Sabit Fiyatlı Ürünler" />
      <UrunlerSection />
    </Screen>
  );
}
