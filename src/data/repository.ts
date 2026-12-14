import AsyncStorage from '@react-native-async-storage/async-storage';
import { D } from '../domain/money';
import { AppData, Kayit, Urun, TYPES, emptyData } from '../domain/types';
import { isValidDate } from '../domain/dates';

/** Swap this interface's implementation (e.g. SQLite) without touching the store/UI. */
export interface Repository {
  load(): Promise<AppData>;
  save(data: AppData): Promise<void>;
}

// New key: old v1 data is intentionally ignored.
const KEY = 'dukkan-defteri:data:v2';

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Validates unknown JSON (storage or backup) into AppData, or null if invalid. */
export function parseAppData(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  if (p.version !== 2 || !Array.isArray(p.kayitlar)) return null;
  const kayitlar: Kayit[] = [];
  for (const x of p.kayitlar as Record<string, unknown>[]) {
    if (!x || typeof x !== 'object') return null;
    const type = x.type as Kayit['type'];
    if (!(type in TYPES)) return null;
    const amount = str(x.amount);
    const date = str(x.date);
    if (!amount || D(amount).lte(0) || !isValidDate(date)) return null;
    const qn = Number(x.quantity);
    kayitlar.push({
      id: str(x.id) || Math.random().toString(36).slice(2),
      type,
      amount: D(amount).toString(),
      date,
      note: str(x.note),
      category: str(x.category),
      party: str(x.party),
      person: str(x.person),
      createdAt: str(x.createdAt) || new Date(0).toISOString(),
      ...(str(x.urunId) ? { urunId: str(x.urunId) } : {}),
      ...(Number.isInteger(qn) && qn > 0 ? { quantity: qn } : {}),
    });
  }
  // Older saved data has no urunler key: default to [] (never reject/wipe).
  const urunler: Urun[] = [];
  if (Array.isArray(p.urunler)) {
    for (const u of p.urunler as Record<string, unknown>[]) {
      if (!u || typeof u !== 'object' || !str(u.id) || !str(u.name)) continue;
      urunler.push({
        id: str(u.id),
        name: str(u.name),
        price: D(str(u.price)).toString(),
        ...(str(u.categoryId) ? { categoryId: str(u.categoryId) } : {}),
        defaultType: u.defaultType === 'tahsilat' ? 'tahsilat' : 'alacak',
        active: u.active !== false,
        createdAt: str(u.createdAt) || new Date(0).toISOString(),
      });
    }
  }
  const personeller = Array.isArray(p.personeller) ? (p.personeller as unknown[]).filter((n): n is string => typeof n === 'string') : [];
  return { version: 2, kayitlar, personeller, acilisKasa: D(str(p.acilisKasa)).toString(), urunler };
}

// ---- In-app backups (separate key; main data key/format untouched) ----
const BACKUP_KEY = 'muhasebe:backups:v1';
const MAX_BACKUPS = 30;

export interface Backup {
  id: string;
  /** may be '' */
  name: string;
  createdAt: string;
  data: AppData;
}

/** Newest first. */
export async function listBackups(): Promise<Backup[]> {
  try {
    const raw = await AsyncStorage.getItem(BACKUP_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const out: Backup[] = [];
    for (const b of arr as Record<string, unknown>[]) {
      const data = parseAppData(b?.data);
      if (!b || !str(b.id) || !data) continue;
      out.push({ id: str(b.id), name: str(b.name), createdAt: str(b.createdAt) || new Date(0).toISOString(), data });
    }
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function saveBackup(name: string, data: AppData): Promise<Backup[]> {
  const list = await listBackups();
  const b: Backup = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: name.trim(), createdAt: new Date().toISOString(), data };
  const next = [b, ...list].slice(0, MAX_BACKUPS);
  await AsyncStorage.setItem(BACKUP_KEY, JSON.stringify(next));
  return next;
}

export async function deleteBackup(id: string): Promise<Backup[]> {
  const next = (await listBackups()).filter((b) => b.id !== id);
  await AsyncStorage.setItem(BACKUP_KEY, JSON.stringify(next));
  return next;
}

export const asyncStorageRepository: Repository = {
  async load() {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (!raw) return emptyData();
      return parseAppData(JSON.parse(raw)) ?? emptyData();
    } catch {
      return emptyData();
    }
  },
  async save(data) {
    await AsyncStorage.setItem(KEY, JSON.stringify(data));
  },
};
