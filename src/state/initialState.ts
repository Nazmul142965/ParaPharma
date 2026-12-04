import { createInitialSeedData } from '../data/shops';
import type { AppState } from './types';

export function createInitialState(nowMs: number = Date.now()): AppState {
  const seed = createInitialSeedData(nowMs);
  return {
    referenceNowMs: nowMs,
    // UI
    portalMode: 'storefront',
    storefrontView: 'search',
    portalTab: 'orders',
    activePortalShopId: 'shop-b',
    lastError: null,
    // Storefront selection
    selectedAreaId: 'area-dhanmondi',
    simulatedGpsActive: false,
    searchQuery: '',
    selectedProductId: null,
    selectedVariantId: null,
    selectedUnitType: 'pack',
    selectedQuantity: 1,
    sortMode: 'nearest',
    freeDeliveryOnly: false,
    selectedShopIdForCheckout: null,
    activeOrderId: null,
    // Domain data
    shops: seed.shops,
    batches: seed.batches,
    counterInvoices: seed.counterInvoices,
    orders: seed.orders,
    purchaseOrders: [],
  };
}
