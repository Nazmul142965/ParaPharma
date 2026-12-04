import type { PackUnitType } from './catalog';
import type { BatchAllocation } from './inventory';

/** Online reservation order and its lifecycle. */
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

