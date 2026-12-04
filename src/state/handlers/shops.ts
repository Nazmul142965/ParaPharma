import type { Shop } from '../../domain/models';
import type { AppState, ShopAction, UpdateShopProfilePayload } from '../types';
import { ok } from './shared';

function updateShop(state: AppState, shopId: string, fn: (shop: Shop) => Shop): AppState {
  return ok(state, { shops: state.shops.map((s) => (s.id === shopId ? fn(s) : s)) });
}

function trimmedOr(next: string | undefined, current: string): string {
  return next !== undefined ? next.trim() || current : current;
}

function applyProfile(shop: Shop, u: Omit<UpdateShopProfilePayload, 'shopId'>): Shop {
  const freeDelivery = u.freeDelivery ?? shop.freeDelivery;
  const deliveryFeeBdt = freeDelivery
    ? 0
    : u.deliveryFeeBdt !== undefined
      ? Math.max(0, u.deliveryFeeBdt)
      : shop.deliveryFeeBdt;
  return {
    ...shop,
    name: trimmedOr(u.name, shop.name),
    address: trimmedOr(u.address, shop.address),
    openingHours: trimmedOr(u.openingHours, shop.openingHours),
    isOpen: u.isOpen ?? shop.isOpen,
    serviceRadiusKm:
      u.serviceRadiusKm !== undefined ? Math.max(0.5, u.serviceRadiusKm) : shop.serviceRadiusKm,
    freeDelivery,
    deliveryFeeBdt,
    supportsPickup: u.supportsPickup ?? shop.supportsPickup,
    supportsShopDelivery: u.supportsShopDelivery ?? shop.supportsShopDelivery,
    supportsThirdPartyRider: u.supportsThirdPartyRider ?? shop.supportsThirdPartyRider,
  };
}

export function shopsReducer(state: AppState, action: ShopAction): AppState {
  switch (action.type) {
    case 'SUBMIT_SHOP_VERIFICATION': {
      const { shopId, licenseNumber, verificationNote } = action.payload;
      return updateShop(state, shopId, (shop) => ({
        ...shop,
        licenseNumber: licenseNumber.trim() || shop.licenseNumber,
        verificationNote:
          verificationNote?.trim() || 'License submitted for regulatory verification review.',
        verificationStatus: 'pending_review',
        verified: false,
      }));
    }

    case 'SET_SHOP_VERIFICATION_STATUS': {
      const { shopId, status } = action.payload;
      return updateShop(state, shopId, (shop) => ({
        ...shop,
        verificationStatus: status,
        verified: status === 'verified',
      }));
    }

    case 'UPDATE_SHOP_PROFILE': {
      const { shopId, ...updates } = action.payload;
      return updateShop(state, shopId, (shop) => applyProfile(shop, updates));
    }
  }
}
