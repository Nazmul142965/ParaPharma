import type { PackUnitType } from '../../domain/models';
import type { AppState } from '../types';

/** A handler receives the full state and a narrowed action, returns next state. */
export type Handler<A> = (state: AppState, action: A) => AppState;

/** Action timestamps never go behind the seed's reference time. */
export function nowFor(state: AppState): { nowMs: number; nowIso: string } {
  const nowMs = Math.max(Date.now(), state.referenceNowMs);
  return { nowMs, nowIso: new Date(nowMs).toISOString() };
}

export function fail(state: AppState, message: string): AppState {
  return { ...state, lastError: message };
}

export function ok(state: AppState, patch: Partial<AppState>): AppState {
  return { ...state, ...patch, lastError: null };
}

export function normalizeQuantity(qty: number | undefined, fallback = 1): number {
  if (qty === undefined || !Number.isFinite(qty)) {
    return fallback;
  }
  return Math.max(1, Math.floor(qty));
}

export function normalizeUnitType(
  unitType: PackUnitType,
  supportsUnitSelection: boolean
): PackUnitType {
  return supportsUnitSelection ? unitType : 'pack';
}

export function touchShopStock(state: AppState, shopId: string, nowIso: string) {
  return state.shops.map((s) => (s.id === shopId ? { ...s, lastStockUpdateAt: nowIso } : s));
}
