import Decimal from 'decimal.js';

export { Decimal };

export const D = (v?: Decimal.Value | null): Decimal => {
  if (v === undefined || v === null || v === '') return new Decimal(0);
  try {
    return new Decimal(v);
  } catch {
    return new Decimal(0);
  }
};

export const sum = (list: Decimal.Value[]): Decimal => list.reduce<Decimal>((s, v) => s.plus(D(v)), new Decimal(0));

/** tr-TR display: 1.250,5 ₺ (max 2 decimals, trailing zeros dropped) */
export function formatTL(v: Decimal.Value): string {
  const d = D(v).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const neg = d.isNegative() && !d.isZero();
  const [intPart, frac] = d.abs().toFixed(2).split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const f = frac.replace(/0+$/, '');
  return `${neg ? '-' : ''}${grouped}${f ? ',' + f : ''} ₺`;
}

/**
 * Parses user input ("1250,50", "1250.5", "1.250,50") into a normalized
 * decimal string (max 2 decimals), or null if invalid or negative.
 */
export function parseAmount(input: string): string | null {
  let s = input.replace(/[\s₺]/g, '');
  if (!s) return null;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // Turkish thousands separators without decimals: "1.250", "1.250.000"
    s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return new Decimal(s).toFixed(2);
}

/** Decimal string -> editable input text ("1250,5") */
export function toInputText(v: string): string {
  const d = D(v).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  if (d.isZero()) return '';
  return d.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
}
