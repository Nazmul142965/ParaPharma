import React, { createContext, useContext, useEffect, useReducer } from 'react';
import type { AppAction, AppState } from '../types/domain';
import { appReducer, createInitialState } from './appReducer';

export const STORAGE_KEY = 'parapharma_demo_state_v1';

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function isValidShopRecord(candidate: unknown): boolean {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return false;
  }
  const s = candidate as Record<string, unknown>;
  return (
    typeof s.id === 'string' &&
    typeof s.name === 'string' &&
    typeof s.lastStockUpdateAt === 'string' &&
    Boolean(s.pricing) &&
    typeof s.pricing === 'object' &&
    !Array.isArray(s.pricing)
  );
}

function isValidPersistedState(candidate: unknown): candidate is AppState {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return false;
  }
  const obj = candidate as Partial<AppState>;
  return (
    typeof obj.referenceNowMs === 'number' &&
    Number.isFinite(obj.referenceNowMs) &&
    (obj.portalMode === 'storefront' || obj.portalMode === 'portal') &&
    (obj.storefrontView === 'search' ||
      obj.storefrontView === 'compare' ||
      obj.storefrontView === 'checkout' ||
      obj.storefrontView === 'tracking') &&
    (obj.portalTab === 'orders' ||
      obj.portalTab === 'inventory' ||
      obj.portalTab === 'profile') &&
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

function loadInitialState(): AppState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValidPersistedState(parsed)) {
          return parsed;
        }
      }
    }
  } catch {
    // Fall back cleanly to fresh sample state if storage is unavailable or corrupted.
  }
  return createInitialState(Date.now());
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(appReducer, undefined, loadInitialState);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore storage quota or private browsing errors gracefully.
    }
  }, [state]);

  const dispatch: React.Dispatch<AppAction> = (action) => {
    if (action.type === 'RESET_DEMO_STATE') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors.
      }
    }
    rawDispatch(action);
  };

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
