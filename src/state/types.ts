import type {
  CounterInvoice,
  FulfillmentMethod,
  OnlineOrder,
  PurchaseOrder,
  PackUnitType,
  PurchaseOrderLine,
  Shop,
  SortMode,
  StockBatch,
  VerificationStatus,
} from '../domain/models';

/* ------------------------------------------------------------------ */
/* UI navigation                                                       */
/* ------------------------------------------------------------------ */

export type PortalMode = 'storefront' | 'portal';
export type StorefrontView = 'search' | 'compare' | 'checkout' | 'tracking';
export type PortalTab = 'orders' | 'inventory' | 'profile';

/* ------------------------------------------------------------------ */
/* App state                                                           */
/* ------------------------------------------------------------------ */

/** Pure UI / session state. Safe to reshape when redesigning screens. */
export interface UiState {
  portalMode: PortalMode;
  storefrontView: StorefrontView;
  portalTab: PortalTab;
  activePortalShopId: string;
  lastError: string | null;
}

/** What the customer is searching for / about to buy. */
export interface StorefrontSelection {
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
}

/** Persisted business records (the "database"). */
export interface DomainData {
  shops: Shop[];
  batches: StockBatch[];
  counterInvoices: CounterInvoice[];
  orders: OnlineOrder[];
  purchaseOrders: PurchaseOrder[];
}

/**
 * Flat app state (kept flat for persistence compatibility).
 * `referenceNowMs` anchors seed data so demo timestamps stay consistent.
 */
export interface AppState extends UiState, StorefrontSelection, DomainData {
  referenceNowMs: number;
}

/* ------------------------------------------------------------------ */
/* Action payloads                                                     */
/* ------------------------------------------------------------------ */

export interface PlaceOrderPayload {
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
}

export interface SubmitVerificationPayload {
  shopId: string;
  licenseNumber: string;
  verificationNote?: string;
}

export interface SetVerificationStatusPayload {
  shopId: string;
  status: VerificationStatus;
}

export interface UpdateShopProfilePayload {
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
}

export interface ReceiveStockBatchPayload {
  shopId: string;
  variantId: string;
  batchNumber: string;
  expiryDate: string;
  purchaseUnitLabel: string;
  purchaseCostPerUnitBdt: number;
  saleUnitLabel: string;
  totalUnits: number;
}

export interface IssueCounterInvoicePayload {
  shopId: string;
  variantId: string;
  unitType: PackUnitType;
  quantity: number;
  customerNote?: string;
}

export interface ReviewOrderPayload {
  orderId: string;
  prescriptionReviewed: boolean;
}

export interface DeclineOrderPayload {
  orderId: string;
  reason?: string;
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export type NavigationAction =
  | { type: 'SET_PORTAL_MODE'; mode: PortalMode }
  | { type: 'SET_STOREFRONT_VIEW'; view: StorefrontView }
  | { type: 'SET_PORTAL_TAB'; tab: PortalTab }
  | { type: 'SET_ACTIVE_PORTAL_SHOP'; shopId: string }
  | { type: 'CLEAR_ERROR' }
  | { type: 'RESET_DEMO_STATE' };

export type StorefrontAction =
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
  | { type: 'SET_ACTIVE_ORDER'; orderId: string };

export type OrderAction =
  | { type: 'PLACE_ONLINE_ORDER'; payload: PlaceOrderPayload }
  | { type: 'REVIEW_AND_CONFIRM_ORDER'; payload: ReviewOrderPayload }
  | { type: 'ISSUE_ORDER_INVOICE'; orderId: string }
  | { type: 'DISPATCH_ORDER'; orderId: string }
  | { type: 'COMPLETE_ORDER'; orderId: string }
  | { type: 'DECLINE_ORDER'; payload: DeclineOrderPayload };

export type ShopAction =
  | { type: 'SUBMIT_SHOP_VERIFICATION'; payload: SubmitVerificationPayload }
  | { type: 'SET_SHOP_VERIFICATION_STATUS'; payload: SetVerificationStatusPayload }
  | { type: 'UPDATE_SHOP_PROFILE'; payload: UpdateShopProfilePayload };

export type InventoryAction =
  | { type: 'RECEIVE_STOCK_BATCH'; payload: ReceiveStockBatchPayload }
  | { type: 'RECONFIRM_SHOP_STOCK'; shopId: string }
  | { type: 'ISSUE_COUNTER_INVOICE'; payload: IssueCounterInvoicePayload };

export interface PlacePurchaseOrderPayload {
  shopId: string;
  distributorId: string;
  lines: PurchaseOrderLine[];
}

export type ProcurementAction =
  | { type: 'PLACE_PURCHASE_ORDER'; payload: PlacePurchaseOrderPayload }
  | { type: 'MARK_PURCHASE_DELIVERED'; poId: string };

export type AppAction =
  | ProcurementAction
  | NavigationAction
  | StorefrontAction
  | OrderAction
  | ShopAction
  | InventoryAction;
