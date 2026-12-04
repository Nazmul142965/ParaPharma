import type { DhakaArea, IneligibleShopEntry, PackUnitType, Product, ProductVariant, Shop, ShopComparisonEntry, SortMode, StockBatch } from '../models';
import { checkRiderEligibility, isExcludedProduct } from './fulfillment';
import { calculateDistanceKm } from './geo';
import { roundCurrency } from './money';
import { computeDeliveryFeeBdt, computeItemPriceBdt, convertToUnits } from './pricing';
import { getAvailableUnits, isListingStale } from './stock';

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

  if (isExcludedProduct(product)) {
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
