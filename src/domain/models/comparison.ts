import type { Shop } from './shop';

/** Read-models produced by shop comparison for a selected variant. */
export type SortMode = 'nearest' | 'lowest_total';

export interface ShopComparisonEntry {
  shop: Shop;
  distanceKm: number;
  availableUnits: number;
  expiredUnitsExcluded: number;
  earliestValidExpiry: string | null;
  isStale: boolean;
  itemSubtotalBdt: number;
  deliveryFeeBdt: number;
  payableTotalBdt: number;
  effectiveUnitPriceBdt: number;
  deliveryInRadius: boolean;
  riderEligible: boolean;
  riderIneligibleReason?: string;
}

export interface IneligibleShopEntry {
  shop: Shop;
  distanceKm: number;
  availableUnits: number;
  expiredUnitsExcluded: number;
  isStale: boolean;
  reason: string;
}

