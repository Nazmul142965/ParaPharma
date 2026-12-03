export type PortalMode = 'storefront' | 'portal';
export type StorefrontView = 'search' | 'compare' | 'checkout' | 'tracking';
export type PortalTab = 'orders' | 'inventory' | 'profile';

export type VerificationStatus = 'unverified' | 'pending_review' | 'verified';

export type ProductEligibility =
  | 'otc'
  | 'rx_recommended'
  | 'excluded_cold_chain'
  | 'excluded_controlled';

export type DosageForm =
  | 'Tablet'
  | 'Capsule'
  | 'Syrup'
  | 'Suppository'
  | 'Injection'
  | 'Drops';

export type PackUnitType = 'unit' | 'strip' | 'pack';
export type SortMode = 'nearest' | 'lowest_total';

export type FulfillmentMethod =
  | 'pickup'
  | 'shop_delivery'
  | 'third_party_pilot';

export type OnlineOrderStatus =
  | 'confirmed'
  | 'review_and_stock_confirmed'
  | 'invoice_issued'
  | 'dispatched'
  | 'completed'
  | 'declined';

export interface DhakaArea {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface Product {
  id: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  category: string;
  eligibility: ProductEligibility;
  exclusionReason?: string;
  requiresPrescription: boolean;
  aliasesEn: string[];
  aliasesBn: string[];
  aliasesTranslit: string[];
}

export interface ProductVariant {
  id: string;
  productId: string;
  displayName: string;
  strength: string;
  dosageForm: DosageForm;
  unitLabel: string;
  unitsPerStrip: number;
  stripsPerPack: number;
  unitsPerPack: number;
  packLabel: string;
  supportsUnitSelection: boolean;
  aliases: string[];
}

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

export interface StockBatch {
  id: string;
  shopId: string;
  variantId: string;
  batchNumber: string;
  expiryDate: string;
  purchaseUnitLabel: string;
  purchaseCostPerUnitBdt: number;
  saleUnitLabel: string;
  totalUnits: number;
  reservedUnits: number;
  receivedAt: string;
}

export interface BatchAllocation {
  batchId: string;
  units: number;
}

export interface CounterInvoice {
  id: string;
  invoiceNumber: string;
  shopId: string;
  variantId: string;
  unitType: PackUnitType;
  quantity: number;
  totalUnits: number;
  totalAmountBdt: number;
  customerNote?: string;
  issuedAt: string;
}

export interface OnlineOrder {
  id: string;
  orderNumber: string;
  shopId: string;
  shopName: string;
  variantId: string;
  variantDisplayName: string;
  unitType: PackUnitType;
  quantity: number;
  totalUnits: number;
  itemSubtotalBdt: number;
  deliveryFeeBdt: number;
  payableTotalBdt: number;
  fulfillmentMethod: FulfillmentMethod;
  customerName: string;
  customerPhone: string;
  customerAreaName: string;
  deliveryAddress: string;
  prescriptionAttached: boolean;
  prescriptionFileName?: string;
  prescriptionNote?: string;
  prescriptionReviewed: boolean;
  status: OnlineOrderStatus;
  allocations: BatchAllocation[];
  invoiceNumber?: string;
  simulatedTrackingId?: string;
  declineReason?: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: Array<{
    status: OnlineOrderStatus;
    label: string;
    timestamp: string;
  }>;
}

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

export interface AppState {
  referenceNowMs: number;
  portalMode: PortalMode;
  storefrontView: StorefrontView;
  portalTab: PortalTab;
  activePortalShopId: string;
  selectedAreaId: string;
  simulatedGpsActive: boolean;
  searchQuery: string;
  selectedProductId: string | null;
  selectedVariantId: string | null;
  selectedUnitType: PackUnitType;
  selectedQuantity: number;
  sortMode: SortMode;
  freeDeliveryOnly: boolean;
  selectedShopIdForCheckout: string | null;
  activeOrderId: string | null;
  lastError: string | null;
  shops: Shop[];
  batches: StockBatch[];
  counterInvoices: CounterInvoice[];
  orders: OnlineOrder[];
}

export type AppAction =
  | { type: 'SET_PORTAL_MODE'; mode: PortalMode }
  | { type: 'SET_STOREFRONT_VIEW'; view: StorefrontView }
  | { type: 'SET_PORTAL_TAB'; tab: PortalTab }
  | { type: 'SET_ACTIVE_PORTAL_SHOP'; shopId: string }
  | { type: 'SET_AREA'; areaId: string }
  | { type: 'TOGGLE_SIMULATED_GPS'; enabled?: boolean }
  | { type: 'SET_SEARCH_QUERY'; query: string }
  | {
      type: 'SELECT_PRODUCT_VARIANT';
      productId: string;
      variantId: string;
      unitType?: PackUnitType;
      quantity?: number;
    }
  | { type: 'SET_QUANTITY'; unitType: PackUnitType; quantity: number }
  | { type: 'SET_SORT_MODE'; sortMode: SortMode }
  | { type: 'TOGGLE_FREE_DELIVERY_ONLY'; value?: boolean }
  | { type: 'START_CHECKOUT'; shopId: string }
  | { type: 'SET_ACTIVE_ORDER'; orderId: string }
  | {
      type: 'PLACE_ONLINE_ORDER';
      payload: {
        shopId: string;
        variantId: string;
        unitType: PackUnitType;
        quantity: number;
        fulfillmentMethod: FulfillmentMethod;
        customerName: string;
        customerPhone: string;
        deliveryAddress: string;
        prescriptionAttached: boolean;
        prescriptionFileName?: string;
        prescriptionNote?: string;
      };
    }
  | {
      type: 'SUBMIT_SHOP_VERIFICATION';
      payload: {
        shopId: string;
        licenseNumber: string;
        verificationNote?: string;
      };
    }
  | {
      type: 'SET_SHOP_VERIFICATION_STATUS';
      payload: {
        shopId: string;
        status: VerificationStatus;
      };
    }
  | {
      type: 'UPDATE_SHOP_PROFILE';
      payload: {
        shopId: string;
        name?: string;
        address?: string;
        openingHours?: string;
        isOpen?: boolean;
        serviceRadiusKm?: number;
        deliveryFeeBdt?: number;
        freeDelivery?: boolean;
        supportsPickup?: boolean;
        supportsShopDelivery?: boolean;
        supportsThirdPartyRider?: boolean;
      };
    }
  | {
      type: 'RECEIVE_STOCK_BATCH';
      payload: {
        shopId: string;
        variantId: string;
        batchNumber: string;
        expiryDate: string;
        purchaseUnitLabel: string;
        purchaseCostPerUnitBdt: number;
        saleUnitLabel: string;
        totalUnits: number;
      };
    }
  | { type: 'RECONFIRM_SHOP_STOCK'; shopId: string }
  | {
      type: 'ISSUE_COUNTER_INVOICE';
      payload: {
        shopId: string;
        variantId: string;
        unitType: PackUnitType;
        quantity: number;
        customerNote?: string;
      };
    }
  | {
      type: 'REVIEW_AND_CONFIRM_ORDER';
      payload: {
        orderId: string;
        prescriptionReviewed: boolean;
      };
    }
  | { type: 'ISSUE_ORDER_INVOICE'; orderId: string }
  | { type: 'DISPATCH_ORDER'; orderId: string }
  | { type: 'COMPLETE_ORDER'; orderId: string }
  | {
      type: 'DECLINE_ORDER';
      payload: {
        orderId: string;
        reason?: string;
      };
    }
  | { type: 'CLEAR_ERROR' }
  | { type: 'RESET_DEMO_STATE' };
