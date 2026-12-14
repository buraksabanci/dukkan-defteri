import { createContext, useContext } from 'react';
import { Kayit, KayitType } from '../domain/types';

export interface SheetRequest {
  type?: KayitType;
  party?: string;
  edit?: Kayit;
}

export interface SheetApi {
  /** detailed form (AddSheet) */
  openSheet(req: SheetRequest): void;
  /** tap-only quick entry (QuickSheet) */
  openQuick(): void;
  /** bottom toast with optional undo action */
  showToast(text: string, undo?: () => void): void;
}

export const SheetCtx = createContext<SheetApi>({ openSheet: () => {}, openQuick: () => {}, showToast: () => {} });
export const useSheet = () => useContext(SheetCtx);
