import { createInitialState } from './initialState';
import type { AppState } from './types';

export const STORAGE_KEY = 'parapharma_demo_state_v1';

const PORTAL_MODES = ['storefront', 'portal'];
const STOREFRONT_VIEWS = ['search', 'compare', 'checkout', 'tracking'];
const PORTAL_TABS = ['orders', 'inventory', 'profile'];

function isObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isValidShopRecord(candidate: unknown): boolean {
  return (
    isObject(candidate) &&
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.lastStockUpdateAt === 'string' &&
    isObject(candidate.pricing)
  );
}

export function isValidPersistedState(candidate: unknown): candidate is AppState {
  if (!isObject(candidate)) {
    return false;
  }
  const obj = candidate as Partial<AppState>;
  return (
    typeof obj.referenceNowMs === 'number' &&
    Number.isFinite(obj.referenceNowMs) &&
    PORTAL_MODES.includes(obj.portalMode as string) &&
    STOREFRONT_VIEWS.includes(obj.storefrontView as string) &&
    PORTAL_TABS.includes(obj.portalTab as string) &&
    typeof obj.activePortalShopId === 'string' &&
    typeof obj.selectedAreaId === 'string' &&
    Array.isArray(obj.shops) &&
    obj.shops.length > 0 &&
    obj.shops.every(isValidShopRecord) &&
    Array.isArray(obj.batches) &&
    Array.isArray(obj.counterInvoices) &&
    Array.isArray(obj.orders)
  );
}

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Saved demo state if valid, otherwise fresh seed state. */
export function loadState(): AppState {
  try {
    const raw = storage()?.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidPersistedState(parsed)) {
        // Older saves predate purchase orders.
        return { ...parsed, purchaseOrders: parsed.purchaseOrders ?? [] };
      }
    }
  } catch {
    // Corrupted storage: fall back to fresh seed state.
  }
  return createInitialState(Date.now());
}

export function saveState(state: AppState): void {
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota / private browsing: ignore.
  }
}

export function clearState(): void {
  try {
    storage()?.removeItem(STORAGE_KEY);
  } catch {
    // Ignore.
  }
}
