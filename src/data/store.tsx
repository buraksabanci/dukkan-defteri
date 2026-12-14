import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { lc } from '../domain/calc';
import { AppData, Kayit, Urun, emptyData } from '../domain/types';
import { asyncStorageRepository, Repository } from './repository';

export type KayitDraft = Omit<Kayit, 'id' | 'createdAt'>;
export type UrunDraft = Omit<Urun, 'id' | 'createdAt'>;

interface Store {
  ready: boolean;
  data: AppData;
  /** returns the new ids */
  addKayitlar(list: KayitDraft[]): string[];
  updateKayit(id: string, draft: KayitDraft): void;
  deleteKayit(id: string): void;
  /** false if empty or duplicate */
  addPersonel(name: string): boolean;
  removePersonel(name: string): void;
  addUrun(d: UrunDraft): void;
  updateUrun(id: string, d: UrunDraft): void;
  deleteUrun(id: string): void;
  setAcilisKasa(v: string): void;
  replaceData(d: AppData): void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function StoreProvider({
  children,
  repository = asyncStorageRepository,
}: {
  children: React.ReactNode;
  repository?: Repository;
}) {
  const [data, setData] = useState<AppData>(emptyData);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    repository.load().then((d) => {
      setData(d);
      loaded.current = true;
      setReady(true);
    });
  }, [repository]);

  useEffect(() => {
    if (loaded.current) repository.save(data).catch(() => {});
  }, [data, repository]);

  const addKayitlar = useCallback((list: KayitDraft[]): string[] => {
    const now = new Date().toISOString();
    const made = list.map((d) => ({ ...d, id: uid(), createdAt: now }));
    setData((p) => ({ ...p, kayitlar: [...p.kayitlar, ...made] }));
    return made.map((m) => m.id);
  }, []);

  const updateKayit = useCallback((id: string, draft: KayitDraft) => {
    setData((p) => ({ ...p, kayitlar: p.kayitlar.map((k) => (k.id === id ? { ...draft, id, createdAt: k.createdAt } : k)) }));
  }, []);

  const deleteKayit = useCallback((id: string) => {
    setData((p) => ({ ...p, kayitlar: p.kayitlar.filter((k) => k.id !== id) }));
  }, []);

  const addPersonel = useCallback((name: string) => {
    const n = name.trim();
    if (!n || dataRef.current.personeller.some((p) => lc(p) === lc(n))) return false;
    setData((p) => ({ ...p, personeller: [...p.personeller, n] }));
    return true;
  }, []);

  const removePersonel = useCallback((name: string) => {
    setData((p) => ({ ...p, personeller: p.personeller.filter((x) => x !== name) }));
  }, []);

  const addUrun = useCallback((d: UrunDraft) => {
    setData((p) => ({ ...p, urunler: [...p.urunler, { ...d, id: uid(), createdAt: new Date().toISOString() }] }));
  }, []);

  const updateUrun = useCallback((id: string, d: UrunDraft) => {
    setData((p) => ({ ...p, urunler: p.urunler.map((u) => (u.id === id ? { ...d, id, createdAt: u.createdAt } : u)) }));
  }, []);

  const deleteUrun = useCallback((id: string) => {
    setData((p) => ({ ...p, urunler: p.urunler.filter((u) => u.id !== id) }));
  }, []);

  const setAcilisKasa = useCallback((v: string) => setData((p) => ({ ...p, acilisKasa: v })), []);
  const replaceData = useCallback((d: AppData) => setData(d), []);

  const value = useMemo<Store>(
    () => ({ ready, data, addKayitlar, updateKayit, deleteKayit, addPersonel, removePersonel, addUrun, updateUrun, deleteUrun, setAcilisKasa, replaceData }),
    [ready, data, addKayitlar, updateKayit, deleteKayit, addPersonel, removePersonel, addUrun, updateUrun, deleteUrun, setAcilisKasa, replaceData],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
