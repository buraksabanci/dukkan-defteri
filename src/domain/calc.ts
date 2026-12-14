import { AppData, Bucket, DEFAULT_CATS, Kayit, TYPES, Urun } from './types';
import { D, Decimal, sum } from './money';

/** Turkish-locale case-insensitive key */
export const lc = (s: string) => (s ?? '').trim().toLocaleLowerCase('tr');

export function bucketOf(k: Pick<Kayit, 'type' | 'person'>): Bucket | '' {
  if (TYPES[k.type].cat) return 'is';
  if (k.type === 'gider') return k.person ? 'per' : 'gen';
  return '';
}

/** defaults + every category previously used in the bucket */
export function categoriesFor(kayitlar: Kayit[], b: Bucket): string[] {
  const used = kayitlar.filter((k) => bucketOf(k) === b && k.category).map((k) => k.category);
  return [...new Set([...DEFAULT_CATS[b], ...used])];
}

/** reuse existing spelling of a cari name */
export function canon(kayitlar: Kayit[], name: string): string {
  const n = name.trim();
  const f = kayitlar.find((k) => k.party && lc(k.party) === lc(n));
  return f ? f.party : n;
}

/** unique cari names (any record with a party), most recently used first */
export function recentCariler(kayitlar: Kayit[]): string[] {
  const m = new Map<string, { name: string; at: string }>();
  for (const k of kayitlar) {
    if (!k.party || !k.party.trim()) continue;
    const key = lc(k.party);
    const cur = m.get(key);
    if (!cur || k.createdAt > cur.at) m.set(key, { name: cur?.name ?? k.party, at: k.createdAt });
  }
  return [...m.values()].sort((a, b) => b.at.localeCompare(a.at)).map((x) => x.name);
}

export function sortNewest(list: Kayit[]): Kayit[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
}

export interface CariBalance {
  name: string;
  balance: Decimal;
}

/** derived cari list (only records that affect a cari balance) */
export function balances(kayitlar: Kayit[]): CariBalance[] {
  const m = new Map<string, CariBalance>();
  for (const k of kayitlar) {
    const dir = TYPES[k.type].b;
    if (!dir || !k.party) continue;
    const key = lc(k.party);
    const cur = m.get(key) ?? { name: k.party, balance: new Decimal(0) };
    cur.balance = cur.balance.plus(D(k.amount).times(dir));
    m.set(key, cur);
  }
  return [...m.values()];
}

export function balanceOf(kayitlar: Kayit[], name: string): Decimal {
  return balances(kayitlar).find((b) => lc(b.name) === lc(name))?.balance ?? new Decimal(0);
}

export function kasa(data: AppData): Decimal {
  let t = D(data.acilisKasa);
  for (const k of data.kayitlar) {
    const c = TYPES[k.type].cash;
    if (c) t = t.plus(D(k.amount).times(c));
  }
  return t;
}

export function totals(kayitlar: Kayit[]): { alacak: Decimal; borc: Decimal } {
  let alacak = new Decimal(0);
  let borc = new Decimal(0);
  for (const b of balances(kayitlar)) {
    if (b.balance.gt(0)) alacak = alacak.plus(b.balance);
    else if (b.balance.lt(0)) borc = borc.minus(b.balance);
  }
  return { alacak, borc };
}

export interface CatRow {
  key: string;
  amount: Decimal;
  /** 0..100, for bar width only */
  pct: number;
}

function toRows(o: Map<string, Decimal>): CatRow[] {
  const e = [...o.entries()].sort((a, b) => b[1].comparedTo(a[1]));
  const t = sum(e.map(([, v]) => v));
  return e.map(([key, amount]) => ({ key, amount, pct: t.isZero() ? 0 : amount.div(t).times(100).toNumber() }));
}

const addTo = (m: Map<string, Decimal>, k: string, v: Decimal) => m.set(k, (m.get(k) ?? new Decimal(0)).plus(v));

export interface MonthSummary {
  is: Decimal;
  tahsilat: Decimal;
  gider: Decimal;
  isCats: CatRow[];
  giderCats: CatRow[];
}

export function monthSummary(kayitlar: Kayit[], month: string): MonthSummary {
  let is = new Decimal(0);
  let tahsilat = new Decimal(0);
  let gider = new Decimal(0);
  const ci = new Map<string, Decimal>();
  const cg = new Map<string, Decimal>();
  for (const k of kayitlar) {
    if (!k.date.startsWith(month)) continue;
    const a = D(k.amount);
    if (k.type === 'alacak') {
      is = is.plus(a);
      addTo(ci, k.category || 'Diğer', a);
    } else if (k.type === 'tahsilat') tahsilat = tahsilat.plus(a);
    else if (k.type === 'gider') {
      gider = gider.plus(a);
      const c = k.category || 'Diğer';
      addTo(cg, k.person ? 'Personel · ' + c : c, a);
    }
  }
  return { is, tahsilat, gider, isCats: toRows(ci), giderCats: toRows(cg) };
}

export interface PersonRow {
  name: string;
  total: Decimal;
  cats: [string, Decimal][];
}

export function personSummary(kayitlar: Kayit[], personeller: string[], month: string): { rows: PersonRow[]; total: Decimal } {
  const m = new Map<string, { name: string; total: Decimal; cats: Map<string, Decimal> }>();
  for (const p of personeller) m.set(lc(p), { name: p, total: new Decimal(0), cats: new Map() });
  for (const k of kayitlar) {
    if (k.type !== 'gider' || !k.person || !k.date.startsWith(month)) continue;
    const key = lc(k.person);
    const s = m.get(key) ?? { name: k.person, total: new Decimal(0), cats: new Map() };
    const a = D(k.amount);
    s.total = s.total.plus(a);
    addTo(s.cats, k.category || 'Diğer', a);
    m.set(key, s);
  }
  const rows = [...m.values()].map((s) => ({ name: s.name, total: s.total, cats: [...s.cats.entries()] }));
  return { rows, total: sum(rows.map((r) => r.total)) };
}

export interface UrunRow {
  key: string;
  name: string;
  adet: number;
  total: Decimal;
}

/** per-product totals for a month (only records linked to a product) */
export function urunSummary(kayitlar: Kayit[], urunler: Urun[], month: string): UrunRow[] {
  const m = new Map<string, UrunRow>();
  for (const k of kayitlar) {
    if (!k.urunId || !k.date.startsWith(month)) continue;
    const r = m.get(k.urunId) ?? { key: k.urunId, name: urunler.find((u) => u.id === k.urunId)?.name ?? 'Silinmiş ürün', adet: 0, total: new Decimal(0) };
    r.adet += k.quantity ?? 1;
    r.total = r.total.plus(D(k.amount));
    m.set(k.urunId, r);
  }
  return [...m.values()].sort((a, b) => b.total.comparedTo(a.total));
}

/** existing 'is' category spelling matching name (Turkish-insensitive), else the trimmed name */
export function resolveCategory(kayitlar: Kayit[], name: string): string {
  const n = name.trim();
  return categoriesFor(kayitlar, 'is').find((c) => lc(c) === lc(n)) ?? n;
}

