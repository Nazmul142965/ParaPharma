import type {
  FulfillmentMethod,
  OnlineOrderStatus,
  PackUnitType,
  ProductVariant,
} from '../../domain/models';

/** Human label for a quantity, e.g. "2 strips (20 tablets)". */
export function describeQuantity(variant: ProductVariant, unitType: PackUnitType, qty: number): string {
  const plural = (s: string, n: number) => (n === 1 ? s : `${s}s`);
  if (unitType === 'unit') {
    return `${qty} ${plural(variant.unitLabel, qty)}`;
  }
  if (unitType === 'strip') {
    return `${qty} ${plural('strip', qty)} (${qty * variant.unitsPerStrip} ${plural(variant.unitLabel, 2)})`;
  }
  return `${qty} ${plural('pack', qty)} (${qty * variant.unitsPerPack} ${plural(variant.unitLabel, 2)})`;
}

export function unitTypeLabel(variant: ProductVariant, unitType: PackUnitType): string {
  if (unitType === 'unit') return `Single ${variant.unitLabel}`;
  if (unitType === 'strip') return `Strip of ${variant.unitsPerStrip}`;
  return `Full pack (${variant.unitsPerPack})`;
}

export const FULFILLMENT_LABEL: Record<FulfillmentMethod, string> = {
  pickup: 'Pickup at pharmacy',
  shop_delivery: 'Pharmacy delivery',
  third_party_pilot: 'Rider delivery (Pathao pilot · simulated)',
};

export const STATUS_TONE: Record<OnlineOrderStatus, 'info' | 'warning' | 'brand' | 'success' | 'danger' | 'neutral'> = {
  confirmed: 'warning',
  review_and_stock_confirmed: 'info',
  invoice_issued: 'brand',
  dispatched: 'info',
  completed: 'success',
  declined: 'danger',
};

/** Customer-facing progress steps (declined is shown separately). */
export const ORDER_STEPS: Array<{ status: OnlineOrderStatus; title: string; text: string }> = [
  { status: 'confirmed', title: 'Reserved', text: 'Stock is held for you at the pharmacy.' },
  { status: 'review_and_stock_confirmed', title: 'Confirmed by pharmacist', text: 'Prescription (if any) and stock checked.' },
  { status: 'invoice_issued', title: 'Packed & invoiced', text: 'Your medicine is packed and the invoice issued.' },
  { status: 'dispatched', title: 'On the way / ready', text: 'Out for delivery, or ready for pickup.' },
  { status: 'completed', title: 'Completed', text: 'Order delivered or picked up.' },
];

export function stepIndex(status: OnlineOrderStatus): number {
  return ORDER_STEPS.findIndex((s) => s.status === status);
}
