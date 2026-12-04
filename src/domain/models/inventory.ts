import type { PackUnitType } from './catalog';

/** Stock ledger: invoice-synced batches and counter (walk-in) sales. */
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

