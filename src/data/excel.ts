import * as XLSX from 'xlsx';
import { lc, resolveCategory, sortNewest } from '../domain/calc';
import { isValidDate } from '../domain/dates';
import { D, parseAmount } from '../domain/money';
import { AppData, Kayit, KayitType, TYPE_ORDER, Urun, emptyData } from '../domain/types';

export const SHEET_KAYIT = 'Kayitlar';
export const SHEET_URUN = 'Urunler';
export const SHEET_PERSONEL = 'Personel';
export const SHEET_AYAR = 'Ayarlar';
export const SHEET_INFO = 'Açıklama';

const H_KAYIT = ['Tarih', 'Tür', 'Tutar', 'Cari', 'Kategori', 'Personel', 'Not', 'Ürün', 'Adet'];
const H_URUN = ['Ad', 'Fiyat', 'Varsayılan tür', 'Aktif'];
const H_PERSONEL = ['Ad'];
const H_AYAR = ['Açılış kasa'];

/** lowercase, Turkish letters folded to ASCII, only a-z0-9 kept */
const norm = (s: unknown): string =>
  lc(String(s ?? ''))
    .replace(/ı/g, 'i').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]/g, '');

const TYPE_LOOKUP: Record<string, KayitType> = {
  alacak: 'alacak',
  tahsilat: 'tahsilat',
  borc: 'borc',
  borcodeme: 'odeme',
  odeme: 'odeme',
  digergider: 'gider',
  gider: 'gider',
};

const TYPE_LABEL: Record<KayitType, string> = { alacak: 'Alacak', tahsilat: 'Tahsilat', borc: 'Borç', odeme: 'Borç ödeme', gider: 'Diğer gider' };

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

type Row = unknown[];

function sheetOf(aoa: Row[], widths: number[]): XLSX.WorkSheet {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = widths.map((wch) => ({ wch }));
  return ws;
}

/** Export: current data -> workbook. */
export function toWorkbook(data: AppData): XLSX.WorkBook {
  const urunName = new Map(data.urunler.map((u) => [u.id, u.name]));
  const kayit: Row[] = [H_KAYIT];
  // oldest first reads naturally in Excel
  for (const k of [...sortNewest(data.kayitlar)].reverse()) {
    kayit.push([
      k.date,
      TYPE_LABEL[k.type],
      Number(D(k.amount).toFixed(2)),
      k.party,
      k.category,
      k.person,
      k.note,
      (k.urunId && urunName.get(k.urunId)) || '',
      k.quantity ?? '',
    ]);
  }
  const urun: Row[] = [H_URUN, ...data.urunler.map((u) => [u.name, Number(D(u.price).toFixed(2)), TYPE_LABEL[u.defaultType], u.active ? 'Evet' : 'Hayır'])];
  const personel: Row[] = [H_PERSONEL, ...data.personeller.map((p) => [p])];
  const ayar: Row[] = [H_AYAR, [Number(D(data.acilisKasa).toFixed(2))]];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheetOf(kayit, [12, 12, 12, 20, 16, 16, 28, 18, 8]), SHEET_KAYIT);
  XLSX.utils.book_append_sheet(wb, sheetOf(urun, [22, 12, 16, 8]), SHEET_URUN);
  XLSX.utils.book_append_sheet(wb, sheetOf(personel, [22]), SHEET_PERSONEL);
  XLSX.utils.book_append_sheet(wb, sheetOf(ayar, [14]), SHEET_AYAR);
  return wb;
}

/** Blank template: same sheets/headers, no data rows; examples live only in the explanation sheet. */
export function templateWorkbook(): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheetOf([H_KAYIT], [12, 12, 12, 20, 16, 16, 28, 18, 8]), SHEET_KAYIT);
  XLSX.utils.book_append_sheet(wb, sheetOf([H_URUN], [22, 12, 16, 8]), SHEET_URUN);
  XLSX.utils.book_append_sheet(wb, sheetOf([H_PERSONEL], [22]), SHEET_PERSONEL);
  XLSX.utils.book_append_sheet(wb, sheetOf([H_AYAR], [14]), SHEET_AYAR);
  const info: Row[] = [
    ['Sayfa', 'Sütun', 'Açıklama', 'İzin verilen değerler'],
    [SHEET_KAYIT, 'Tarih', 'Kaydın tarihi', 'YYYY-AA-GG (örn. 2026-11-16), GG.AA.YYYY veya Excel tarihi'],
    [SHEET_KAYIT, 'Tür', 'Kayıt türü', TYPE_ORDER.map((t) => TYPE_LABEL[t]).join(' | ')],
    [SHEET_KAYIT, 'Tutar', 'Pozitif tutar', 'Sayı veya metin: 1250,50 / 1.250,50'],
    [SHEET_KAYIT, 'Cari', 'Cari adı (Diğer gider dışında zorunlu)', 'Serbest metin'],
    [SHEET_KAYIT, 'Kategori', 'İsteğe bağlı kategori', 'Serbest metin'],
    [SHEET_KAYIT, 'Personel', 'Personel gideri ise çalışan adı', 'Sadece Diğer gider için'],
    [SHEET_KAYIT, 'Not', 'İsteğe bağlı not', 'Serbest metin'],
    [SHEET_KAYIT, 'Ürün', 'İsteğe bağlı ürün adı', 'Urunler sayfasındaki bir ad'],
    [SHEET_KAYIT, 'Adet', 'İsteğe bağlı adet', 'Pozitif tam sayı'],
    [SHEET_URUN, 'Ad', 'Ürün adı', 'Serbest metin'],
    [SHEET_URUN, 'Fiyat', 'Birim fiyat', 'Pozitif sayı'],
    [SHEET_URUN, 'Varsayılan tür', 'Hızlı kayıtta varsayılan', 'Alacak | Tahsilat'],
    [SHEET_URUN, 'Aktif', 'Hızlı kayıtta görünsün mü', 'Evet | Hayır'],
    [SHEET_PERSONEL, 'Ad', 'Çalışan adı', 'Serbest metin'],
    [SHEET_AYAR, 'Açılış kasa', 'Başlangıç kasa tutarı', 'Sayı'],
    [],
    ['ÖRNEK satırlar (bu sayfa içe aktarılmaz)'],
    [SHEET_KAYIT, '2026-11-16 | Alacak | 1250,50 | Ahmet Usta | Disk | | 5 adet disk | Disk | 5'],
    [SHEET_KAYIT, '2026-11-16 | Tahsilat | 1000 | Ahmet Usta'],
    [SHEET_KAYIT, '2026-11-17 | Diğer gider | 500 | | Maaş | Mehmet'],
    [SHEET_URUN, 'Disk | 250 | Alacak | Evet'],
  ];
  XLSX.utils.book_append_sheet(wb, sheetOf(info, [16, 18, 40, 60]), SHEET_INFO);
  return wb;
}

export interface ImportResult {
  data: AppData;
  errors: string[];
}

function findSheet(wb: XLSX.WorkBook, name: string): XLSX.WorkSheet | null {
  const key = norm(name);
  const n = wb.SheetNames.find((s) => norm(s) === key);
  return n ? wb.Sheets[n] : null;
}

interface Table {
  /** normalized header -> column index */
  col: Record<string, number>;
  rows: { n: number; cells: Row }[];
}

function readTable(ws: XLSX.WorkSheet | null): Table | null {
  if (!ws) return null;
  const aoa = XLSX.utils.sheet_to_json<Row>(ws, { header: 1, raw: true, defval: '', blankrows: true });
  if (!aoa.length) return null;
  const col: Record<string, number> = {};
  aoa[0].forEach((h, i) => {
    const k = norm(h);
    if (k && !(k in col)) col[k] = i;
  });
  const rows = aoa
    .slice(1)
    .map((cells, i) => ({ n: i + 2, cells }))
    .filter((r) => r.cells.some((c) => String(c ?? '').trim() !== ''));
  return { col, rows };
}

const cell = (t: Table, r: Row, key: string): unknown => (key in t.col ? r[t.col[key]] : '');
const text = (t: Table, r: Row, key: string): string => {
  const v = cell(t, r, key);
  return v === undefined || v === null ? '' : String(v).trim();
};

/** number or text -> "1250.50"; null when invalid / not positive-parsable */
function toAmount(v: unknown): string | null {
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || v < 0) return null;
    return D(String(v)).toDecimalPlaces(2, 4).toFixed(2);
  }
  return parseAmount(String(v ?? ''));
}

const pad = (n: number) => String(n).padStart(2, '0');

function toDate(v: unknown): string | null {
  if (typeof v === 'number') {
    const p = XLSX.SSF.parse_date_code(v);
    if (!p) return null;
    const s = `${p.y}-${pad(p.m)}-${pad(p.d)}`;
    return isValidDate(s) ? s : null;
  }
  if (v instanceof Date) {
    const s = `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
    return isValidDate(s) ? s : null;
  }
  const s = String(v ?? '').trim();
  if (isValidDate(s)) return s;
  const m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(s);
  if (m) {
    const t = `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
    return isValidDate(t) ? t : null;
  }
  const m2 = /^(\d{4})[./](\d{1,2})[./](\d{1,2})$/.exec(s);
  if (m2) {
    const t = `${m2[1]}-${pad(+m2[2])}-${pad(+m2[3])}`;
    return isValidDate(t) ? t : null;
  }
  return null;
}

/** Import: workbook -> fresh AppData (new ids/createdAt) + row errors. Bad rows are skipped. */
export function fromWorkbook(wb: XLSX.WorkBook): ImportResult {
  const errors: string[] = [];
  const data = emptyData();
  const base = Date.now();
  let seq = 0;
  const stamp = () => new Date(base + seq++).toISOString();

  const tK = readTable(findSheet(wb, SHEET_KAYIT));
  const tU = readTable(findSheet(wb, SHEET_URUN));
  const tP = readTable(findSheet(wb, SHEET_PERSONEL));
  const tA = readTable(findSheet(wb, SHEET_AYAR));
  if (!tK && !tU && !tP && !tA) {
    return { data, errors: ['Dosyada Kayitlar, Urunler, Personel veya Ayarlar sayfası bulunamadı.'] };
  }

  // Ayarlar
  if (tA && tA.rows.length) {
    const v = cell(tA, tA.rows[0].cells, 'aciliskasa');
    if (String(v ?? '').trim() !== '') {
      const a = toAmount(v);
      if (a === null) errors.push(`Ayarlar, Satır ${tA.rows[0].n}: Açılış kasa geçersiz.`);
      else data.acilisKasa = D(a).toString();
    }
  }

  // Personel
  const addPerson = (name: string) => {
    if (name && !data.personeller.some((p) => lc(p) === lc(name))) data.personeller.push(name);
  };
  if (tP) for (const r of tP.rows) addPerson(text(tP, r.cells, 'ad'));

  // Urunler
  if (tU) {
    for (const r of tU.rows) {
      const name = text(tU, r.cells, 'ad');
      if (!name) { errors.push(`Urunler, Satır ${r.n}: Ad boş.`); continue; }
      const price = toAmount(cell(tU, r.cells, 'fiyat'));
      if (!price || D(price).lte(0)) { errors.push(`Urunler, Satır ${r.n}: Fiyat geçersiz.`); continue; }
      if (data.urunler.some((u) => lc(u.name) === lc(name))) { errors.push(`Urunler, Satır ${r.n}: "${name}" tekrar ediyor.`); continue; }
      const dt = norm(text(tU, r.cells, 'varsayilantur'));
      if (dt && dt !== 'alacak' && dt !== 'tahsilat') { errors.push(`Urunler, Satır ${r.n}: Varsayılan tür Alacak veya Tahsilat olmalı.`); continue; }
      const ak = norm(text(tU, r.cells, 'aktif'));
      const u: Urun = {
        id: uid() + seq,
        name,
        price: D(price).toString(),
        defaultType: dt === 'tahsilat' ? 'tahsilat' : 'alacak',
        active: !(ak === 'hayir' || ak === 'h' || ak === 'pasif' || ak === 'false' || ak === '0' || ak === 'no'),
        createdAt: stamp(),
      };
      data.urunler.push(u);
    }
  }

  // Kayitlar
  if (tK) {
    for (const r of tK.rows) {
      const err = (m: string) => errors.push(`Satır ${r.n}: ${m}`);
      const date = toDate(cell(tK, r.cells, 'tarih'));
      if (!date) { err('Tarih geçersiz (YYYY-AA-GG olmalı).'); continue; }
      const type = TYPE_LOOKUP[norm(text(tK, r.cells, 'tur'))];
      if (!type) { err(`Tür geçersiz ("${text(tK, r.cells, 'tur')}"). Alacak, Tahsilat, Borç, Borç ödeme veya Diğer gider olmalı.`); continue; }
      const amount = toAmount(cell(tK, r.cells, 'tutar'));
      if (!amount || D(amount).lte(0)) { err('Tutar geçersiz.'); continue; }
      const party = text(tK, r.cells, 'cari');
      if (type !== 'gider' && !party) { err('Cari adı boş.'); continue; }
      const person = type === 'gider' ? text(tK, r.cells, 'personel') : '';
      const prod = text(tK, r.cells, 'urun');
      let urunId: string | undefined;
      if (prod) {
        const u = data.urunler.find((x) => lc(x.name) === lc(prod));
        if (!u) { err(`Ürün bulunamadı ("${prod}"); Urunler sayfasına ekle.`); continue; }
        urunId = u.id;
      }
      const adetRaw = cell(tK, r.cells, 'adet');
      let quantity: number | undefined;
      if (String(adetRaw ?? '').trim() !== '') {
        const q = Number(String(adetRaw).replace(',', '.'));
        if (!Number.isInteger(q) || q <= 0) { err('Adet pozitif tam sayı olmalı.'); continue; }
        quantity = q;
      }
      if (person) addPerson(person);
      const k: Kayit = {
        id: uid() + seq,
        type,
        amount: D(amount).toString(),
        date,
        note: text(tK, r.cells, 'not'),
        category: text(tK, r.cells, 'kategori'),
        party: type === 'gider' ? '' : party,
        person,
        createdAt: stamp(),
        ...(urunId ? { urunId } : {}),
        ...(quantity ? { quantity } : {}),
      };
      data.kayitlar.push(k);
    }
  }

  // match product categories to the "is" bucket like the manual form does
  data.urunler = data.urunler.map((u) => ({ ...u, categoryId: resolveCategory(data.kayitlar, u.name) }));
  return { data, errors };
}

/** Workbook -> bytes for writing to a file. */
export const workbookToBytes = (wb: XLSX.WorkBook): Uint8Array => new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
export const workbookToBase64 = (wb: XLSX.WorkBook): string => XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
export const workbookFromBase64 = (b64: string): XLSX.WorkBook => XLSX.read(b64, { type: 'base64' });
