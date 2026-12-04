/** Distributors and the purchase (re)orders a shop sends them. */
export interface Distributor {
  id: string;
  name: string;
  phone: string;
  /** Manufacturers this distributor supplies. */
  manufacturers: string[];
  cutoffTime: string;
  deliveryNote: string;
}

export interface PurchaseOrderLine {
  variantId: string;
  packs: number;
  unitCostBdt: number;
}

export type PurchaseOrderStatus = 'sent' | 'delivered';

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  shopId: string;
  distributorId: string;
  lines: PurchaseOrderLine[];
  status: PurchaseOrderStatus;
  createdAt: string;
  expectedDate: string;
}
