export type KayitType = 'alacak' | 'tahsilat' | 'borc' | 'odeme' | 'gider';

export interface Kayit {
  id: string;
  type: KayitType;
  /** decimal string */
  amount: string;
  /** YYYY-MM-DD */
  date: string;
  note: string;
  category: string;
  /** cari name, '' for gider */
  party: string;
  /** '' unless personnel gider */
  person: string;
  createdAt: string;
  /** set when created via a fixed-price product */
  urunId?: string;
  /** integer count (not money) */
  quantity?: number;
}

export interface Urun {
  id: string;
  name: string;
  /** decimal string (unit price) */
  price: string;
  /** name of the linked category */
  categoryId?: string;
  defaultType: 'alacak' | 'tahsilat';
  active: boolean;
  createdAt: string;
}

export interface AppData {
  version: 2;
  kayitlar: Kayit[];
  personeller: string[];
  /** decimal string */
  acilisKasa: string;
  urunler: Urun[];
}

export const emptyData = (): AppData => ({ version: 2, kayitlar: [], personeller: [], acilisKasa: '0', urunler: [] });

export interface TypeMeta {
  n: string;
  h: string;
  /** cari balance direction */
  b: -1 | 0 | 1;
  /** kasa direction */
  cash: -1 | 0 | 1;
  /** has "is" category bucket */
  cat: boolean;
}

export const TYPES: Record<KayitType, TypeMeta> = {
  alacak: { n: 'Alacak', h: 'Yaptığım iş için cariye alacak yaz.', b: 1, cash: 0, cat: true },
  tahsilat: { n: 'Tahsilat', h: 'Cariden alacağımı aldım.', b: -1, cash: 1, cat: false },
  borc: { n: 'Borç', h: 'Cariye yaptırdığım iş için borçlandım.', b: -1, cash: 0, cat: true },
  odeme: { n: 'Borç ödeme', h: 'Cariye olan borcumu ödedim.', b: 1, cash: -1, cat: false },
  gider: { n: 'Diğer gider', h: 'Kira, fatura, yemek, personel gideri...', b: 0, cash: -1, cat: false },
};

export const TYPE_ORDER: KayitType[] = ['alacak', 'tahsilat', 'borc', 'odeme', 'gider'];

export type Bucket = 'is' | 'gen' | 'per';

export const DEFAULT_CATS: Record<Bucket, string[]> = {
  is: ['İşçilik', 'Disk', 'Malzeme', 'Torna', 'Freze'],
  gen: ['Kira', 'Fatura', 'Yemek', 'Malzeme', 'Diğer'],
  per: ['Maaş', 'Yemek', 'Yol', 'Avans', 'Prim'],
};
