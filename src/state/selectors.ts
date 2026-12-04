import { getProductById, getVariantById } from '../data/catalog';
import { getAreaById } from '../data/shops';
import { compareShops, getAvailableUnits, isListingStale } from '../domain/rules';
import type { AppState } from './types';

/**
 * Pure read-models derived from state. UI should render these
 * instead of re-implementing business logic inline.
 */

/** Clock used for expiry/staleness; never earlier than the seed's reference time. */
export const selectNowMs = (s: AppState) => Math.max(Date.now(), s.referenceNowMs);

export const selectArea = (s: AppState) => getAreaById(s.selectedAreaId);
export const selectProduct = (s: AppState) => getProductById(s.selectedProductId);
export const selectVariant = (s: AppState) => getVariantById(s.selectedVariantId);
export const selectCheckoutShop = (s: AppState) =>
  s.shops.find((shop) => shop.id === s.selectedShopIdForCheckout);
export const selectActiveOrder = (s: AppState) =>
  s.orders.find((o) => o.id === s.activeOrderId);
export const selectPortalShop = (s: AppState) =>
  s.shops.find((shop) => shop.id === s.activePortalShopId);
export const selectPortalOrders = (s: AppState) =>
  s.orders.filter((o) => o.shopId === s.activePortalShopId);
export const selectPortalBatches = (s: AppState) =>
  s.batches.filter((b) => b.shopId === s.activePortalShopId);
export const selectPortalCounterInvoices = (s: AppState) =>
  s.counterInvoices.filter((inv) => inv.shopId === s.activePortalShopId);

export function selectIsShopStale(s: AppState, shopId: string): boolean {
  const shop = s.shops.find((x) => x.id === shopId);
  return shop ? isListingStale(shop.lastStockUpdateAt, selectNowMs(s)) : false;
}

export function selectStock(s: AppState, shopId: string, variantId: string) {
  return getAvailableUnits(shopId, variantId, s.batches, selectNowMs(s));
}

/** Shop comparison for the current storefront selection (null if nothing selected). */
export function selectComparison(s: AppState) {
  const product = selectProduct(s);
  const variant = selectVariant(s);
  if (!product || !variant) {
    return null;
  }
  return compareShops({
    area: selectArea(s),
    product,
    variant,
    unitType: s.selectedUnitType,
    quantity: s.selectedQuantity,
    sortMode: s.sortMode,
    freeDeliveryOnly: s.freeDeliveryOnly,
    shops: s.shops,
    batches: s.batches,
    nowMs: selectNowMs(s),
  });
}

export interface InventoryRow {
  variant: NonNullable<ReturnType<typeof getVariantById>>;
  pricing: AppState['shops'][number]['pricing'][string];
  available: number;
  reserved: number;
  expired: number;
  earliestExpiry: string | null;
  batches: AppState['batches'];
}

/** Per-variant stock summary for a shop (every variant it prices). */
export function selectShopInventory(s: AppState, shopId: string): InventoryRow[] {
  const shop = s.shops.find((x) => x.id === shopId);
  if (!shop) return [];
  const nowMs = selectNowMs(s);
  return Object.values(shop.pricing)
    .map((pricing) => {
      const variant = getVariantById(pricing.variantId);
      if (!variant) return null;
      const stock = getAvailableUnits(shopId, variant.id, s.batches, nowMs);
      return {
        variant,
        pricing,
        available: stock.availableUnits,
        reserved: stock.reservedUnits,
        expired: stock.expiredUnitsExcluded,
        earliestExpiry: stock.earliestValidExpiry,
        batches: s.batches
          .filter((b) => b.shopId === shopId && b.variantId === variant.id)
          .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)),
      };
    })
    .filter((r): r is InventoryRow => r !== null)
    .sort((a, b) => a.variant.displayName.localeCompare(b.variant.displayName));
}

/* ---------- Revenue (pharmacy) ---------- */

export interface SaleLine {
  variantId: string;
  units: number;
  amountBdt: number;
  at: string;
  channel: 'counter' | 'online';
}

/** Every invoiced sale for a shop: counter invoices + invoiced online orders. */
export function selectShopSales(s: AppState, shopId: string): SaleLine[] {
  const counter = s.counterInvoices
    .filter((i) => i.shopId === shopId)
    .map((i) => ({ variantId: i.variantId, units: i.totalUnits, amountBdt: i.totalAmountBdt, at: i.issuedAt, channel: 'counter' as const }));
  const online = s.orders
    .filter((o) => o.shopId === shopId && o.invoiceNumber)
    .map((o) => ({
      variantId: o.variantId,
      units: o.totalUnits,
      amountBdt: o.itemSubtotalBdt,
      at: o.statusHistory.find((h) => h.status === 'invoice_issued')?.timestamp ?? o.updatedAt,
      channel: 'online' as const,
    }));
  return [...counter, ...online].sort((a, b) => b.at.localeCompare(a.at));
}

/** Average purchase cost per unit for a variant at a shop (0 if unknown). */
export function selectAvgUnitCost(s: AppState, shopId: string, variantId: string): number {
  const batches = s.batches.filter((b) => b.shopId === shopId && b.variantId === variantId);
  const units = batches.reduce((n, b) => n + b.totalUnits, 0);
  if (units === 0) return 0;
  return batches.reduce((n, b) => n + b.purchaseCostPerUnitBdt * b.totalUnits, 0) / units;
}
