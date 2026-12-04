/** Pharmacy (shop) profile, verification and per-variant pricing. */

export type VerificationStatus = 'unverified' | 'pending_review' | 'verified';

export interface ShopPricing {
  variantId: string;
  unitPriceBdt: number;
  stripPriceBdt: number;
  packPriceBdt: number;
}

export interface Shop {
  id: string;
  name: string;
  areaId: string;
  areaName: string;
  address: string;
  lat: number;
  lng: number;
  licenseNumber: string;
  verified: boolean;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
  isOpen: boolean;
  openingHours: string;
  serviceRadiusKm: number;
  deliveryFeeBdt: number;
  freeDelivery: boolean;
  supportsPickup: boolean;
  supportsShopDelivery: boolean;
  supportsThirdPartyRider: boolean;
  lastStockUpdateAt: string;
  pricing: Record<string, ShopPricing>;
}

