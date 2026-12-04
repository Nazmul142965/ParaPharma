/** Generic money helpers (BDT, 2-decimal rounding). */
export function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}
