import type { FulfillmentMethod, Product, Shop } from '../models';

export function isExcludedProduct(product: Product): boolean {
  return product.eligibility === 'excluded_cold_chain' || product.eligibility === 'excluded_controlled';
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

/**
 * Validates that a shop can fulfil an order by the chosen method.
 * Returns a user-facing reason when it cannot, or null when allowed.
 */
export function getFulfillmentBlocker(
  shop: Shop,
  product: Product,
  method: FulfillmentMethod,
  distanceKm: number
): string | null {
  if (method === 'pickup' && !shop.supportsPickup) {
    return `${shop.name} does not support counter pickup.`;
  }
  if (method === 'shop_delivery') {
    if (!shop.supportsShopDelivery) {
      return `${shop.name} does not offer shop-managed delivery.`;
    }
    if (distanceKm > shop.serviceRadiusKm) {
      return `${shop.name} only delivers within ${shop.serviceRadiusKm.toFixed(1)} km.`;
    }
  }
  if (method === 'third_party_pilot') {
    const rider = checkRiderEligibility(shop, product, distanceKm);
    if (!rider.eligible) {
      return rider.reason || 'Third-party rider handoff is unavailable.';
    }
  }
  return null;
}
