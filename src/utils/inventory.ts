import type {
  BatchAllocation,
  DhakaArea,
  FulfillmentMethod,
  IneligibleShopEntry,
  PackUnitType,
  Product,
  ProductVariant,
  Shop,
  ShopComparisonEntry,
  ShopPricing,
  SortMode,
  StockBatch,
} from '../types/domain';
import { toUtcYmd } from './format';

export const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000;
export const SIMULATED_RIDER_FEE_BDT = 60;

function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function isBatchExpired(
  expiryDate: string,
  nowMs: number = Date.now()
): boolean {
  return expiryDate <= toUtcYmd(nowMs);
}

export function isListingStale(
  lastStockUpdateAt: string,
  nowMs: number = Date.now()
): boolean {
  const parsed = Date.parse(lastStockUpdateAt);
  if (Number.isNaN(parsed)) {
    return true;
  }
  return nowMs - parsed > STALE_THRESHOLD_MS;
}

export function getAvailableUnits(
  shopId: string,
  variantId: string,
  batches: StockBatch[],
  nowMs: number = Date.now()
): {
  totalNonExpiredUnits: number;
  reservedUnits: number;
  availableUnits: number;
  expiredUnitsExcluded: number;
  earliestValidExpiry: string | null;
} {
  let totalNonExpiredUnits = 0;
  let reservedUnits = 0;
  let expiredUnitsExcluded = 0;
  let earliestValidExpiry: string | null = null;

  for (const batch of batches) {
    if (batch.shopId !== shopId || batch.variantId !== variantId) {
      continue;
    }
    if (isBatchExpired(batch.expiryDate, nowMs)) {
      expiredUnitsExcluded += Math.max(0, batch.totalUnits);
      continue;
    }
    const total = Math.max(0, batch.totalUnits);
    const reserved = Math.max(0, batch.reservedUnits);
    totalNonExpiredUnits += total;
    reservedUnits += reserved;

    if (total - reserved > 0) {
      if (earliestValidExpiry === null || batch.expiryDate < earliestValidExpiry) {
        earliestValidExpiry = batch.expiryDate;
      }
    }
  }

  const availableUnits = Math.max(0, totalNonExpiredUnits - reservedUnits);

  return {
    totalNonExpiredUnits,
    reservedUnits,
    availableUnits,
    expiredUnitsExcluded,
    earliestValidExpiry,
  };
}

export function convertToUnits(
  variant: ProductVariant,
  unitType: PackUnitType,
  quantity: number
): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return 0;
  }
  const cleanQty = Math.floor(quantity);
  switch (unitType) {
    case 'unit':
      return cleanQty;
    case 'strip':
      return cleanQty * variant.unitsPerStrip;
    case 'pack':
      return cleanQty * variant.unitsPerPack;
  }
}

export function computeItemPriceBdt(
  pricing: ShopPricing,
  unitType: PackUnitType,
  quantity: number
): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return 0;
  }
  const cleanQty = Math.floor(quantity);
  switch (unitType) {
    case 'unit':
      return roundCurrency(pricing.unitPriceBdt * cleanQty);
    case 'strip':
      return roundCurrency(pricing.stripPriceBdt * cleanQty);
    case 'pack':
      return roundCurrency(pricing.packPriceBdt * cleanQty);
  }
}

export function computeDeliveryFeeBdt(
  shop: Shop,
  fulfillmentMethod: FulfillmentMethod
): number {
  switch (fulfillmentMethod) {
    case 'pickup':
      return 0;
    case 'shop_delivery':
      return shop.freeDelivery ? 0 : shop.deliveryFeeBdt;
    case 'third_party_pilot':
      return SIMULATED_RIDER_FEE_BDT;
  }
}

export function checkRiderEligibility(
  shop: Shop,
  product: Product,
  distanceKm: number
): { eligible: boolean; reason?: string } {
  if (!shop.verified || !shop.isOpen) {
    return {
      eligible: false,
      reason: !shop.verified
        ? 'Pharmacy verification pending'
        : 'Pharmacy is currently closed',
    };
  }
  if (product.eligibility !== 'otc' && product.eligibility !== 'rx_recommended') {
    return {
      eligible: false,
      reason: 'Cold-chain and controlled products are excluded from rider handoff',
    };
  }
  if (!shop.supportsThirdPartyRider) {
    return {
      eligible: false,
      reason: 'Third-party rider handoff not enabled by this shop',
    };
  }
  if (distanceKm > shop.serviceRadiusKm) {
    return {
      eligible: false,
      reason: `Outside ${shop.serviceRadiusKm.toFixed(1)} km service radius`,
    };
  }
  return { eligible: true };
}

export function allocateFefoUnits(
  shopId: string,
  variantId: string,
  unitsNeeded: number,
  batches: StockBatch[],
  nowMs: number = Date.now()
): BatchAllocation[] | null {
  if (unitsNeeded <= 0) {
    return null;
  }

  const candidateBatches = batches
    .filter(
      (b) =>
        b.shopId === shopId &&
        b.variantId === variantId &&
        !isBatchExpired(b.expiryDate, nowMs) &&
        b.totalUnits - b.reservedUnits > 0
    )
    .sort((a, b) => {
      if (a.expiryDate !== b.expiryDate) {
        return a.expiryDate.localeCompare(b.expiryDate);
      }
      if (a.receivedAt !== b.receivedAt) {
        return a.receivedAt.localeCompare(b.receivedAt);
      }
      return a.id.localeCompare(b.id);
    });

  let remaining = unitsNeeded;
  const allocations: BatchAllocation[] = [];

  for (const batch of candidateBatches) {
    if (remaining <= 0) {
      break;
    }
    const availableInBatch = batch.totalUnits - batch.reservedUnits;
    const take = Math.min(remaining, availableInBatch);
    if (take > 0) {
      allocations.push({ batchId: batch.id, units: take });
      remaining -= take;
    }
  }

  if (remaining > 0) {
    return null;
  }
  return allocations;
}

export function compareShops(params: {
  area: DhakaArea;
  product: Product;
  variant: ProductVariant;
  unitType: PackUnitType;
  quantity: number;
  sortMode: SortMode;
  freeDeliveryOnly: boolean;
  shops: Shop[];
  batches: StockBatch[];
  nowMs?: number;
}): {
  eligible: ShopComparisonEntry[];
  ineligible: IneligibleShopEntry[];
} {
  const {
    area,
    product,
    variant,
    unitType,
    quantity,
    sortMode,
    freeDeliveryOnly,
    shops,
    batches,
    nowMs = Date.now(),
  } = params;

  if (
    product.eligibility === 'excluded_cold_chain' ||
    product.eligibility === 'excluded_controlled'
  ) {
    return { eligible: [], ineligible: [] };
  }

  const requestedUnits = convertToUnits(variant, unitType, quantity);
  const eligible: ShopComparisonEntry[] = [];
  const ineligible: IneligibleShopEntry[] = [];

  for (const shop of shops) {
    const distanceKm = calculateDistanceKm(area.lat, area.lng, shop.lat, shop.lng);
    const stock = getAvailableUnits(shop.id, variant.id, batches, nowMs);
    const isStale = isListingStale(shop.lastStockUpdateAt, nowMs);
    const pricing = shop.pricing[variant.id];

    let ineligibleReason: string | null = null;
    if (!shop.verified) {
      ineligibleReason = 'Account verification pending';
    } else if (!shop.isOpen) {
      ineligibleReason = 'Currently closed';
    } else if (!pricing) {
      ineligibleReason = 'Variant not carried';
    } else if (distanceKm > shop.serviceRadiusKm && !shop.supportsPickup) {
      ineligibleReason = 'Outside delivery service area';
    } else if (requestedUnits <= 0 || stock.availableUnits < requestedUnits) {
      ineligibleReason =
        stock.expiredUnitsExcluded > 0
          ? `Insufficient non-expired unreserved stock (${stock.expiredUnitsExcluded} expired units excluded)`
          : 'Insufficient non-expired unreserved stock';
    } else if (freeDeliveryOnly && !shop.freeDelivery) {
      ineligibleReason = 'Does not offer free delivery';
    }

    if (ineligibleReason !== null) {
      ineligible.push({
        shop,
        distanceKm,
        availableUnits: stock.availableUnits,
        expiredUnitsExcluded: stock.expiredUnitsExcluded,
        isStale,
        reason: ineligibleReason,
      });
      continue;
    }

    const deliveryInRadius = distanceKm <= shop.serviceRadiusKm;
    const itemSubtotalBdt = computeItemPriceBdt(pricing, unitType, quantity);
    const deliveryFeeBdt = deliveryInRadius
      ? computeDeliveryFeeBdt(shop, 'shop_delivery')
      : 0;
    const payableTotalBdt = roundCurrency(itemSubtotalBdt + deliveryFeeBdt);
    const effectiveUnitPriceBdt =
      requestedUnits > 0 ? roundCurrency(itemSubtotalBdt / requestedUnits) : 0;
    const riderCheck = checkRiderEligibility(shop, product, distanceKm);

    eligible.push({
      shop,
      distanceKm,
      availableUnits: stock.availableUnits,
      expiredUnitsExcluded: stock.expiredUnitsExcluded,
      earliestValidExpiry: stock.earliestValidExpiry,
      isStale,
      itemSubtotalBdt,
      deliveryFeeBdt,
      payableTotalBdt,
      effectiveUnitPriceBdt,
      deliveryInRadius,
      riderEligible: riderCheck.eligible,
      riderIneligibleReason: riderCheck.reason,
    });
  }

  eligible.sort((a, b) => {
    if (sortMode === 'nearest') {
      if (a.distanceKm !== b.distanceKm) {
        return a.distanceKm - b.distanceKm;
      }
      if (a.payableTotalBdt !== b.payableTotalBdt) {
        return a.payableTotalBdt - b.payableTotalBdt;
      }
      return a.shop.name.localeCompare(b.shop.name);
    }
    if (a.payableTotalBdt !== b.payableTotalBdt) {
      return a.payableTotalBdt - b.payableTotalBdt;
    }
    if (a.distanceKm !== b.distanceKm) {
      return a.distanceKm - b.distanceKm;
    }
    return a.shop.name.localeCompare(b.shop.name);
  });

  ineligible.sort((a, b) => {
    if (a.distanceKm !== b.distanceKm) {
      return a.distanceKm - b.distanceKm;
    }
    return a.shop.name.localeCompare(b.shop.name);
  });

  return { eligible, ineligible };
}
