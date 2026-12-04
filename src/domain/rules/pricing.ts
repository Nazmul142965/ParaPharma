import type { FulfillmentMethod, PackUnitType, ProductVariant, Shop, ShopPricing } from '../models';
import { roundCurrency } from './money';

export const SIMULATED_RIDER_FEE_BDT = 60;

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
