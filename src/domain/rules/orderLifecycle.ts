import type { OnlineOrder, OnlineOrderStatus } from '../models';

/** Allowed status transitions for an online order. */
export const ORDER_TRANSITIONS: Record<OnlineOrderStatus, OnlineOrderStatus[]> = {
  confirmed: ['review_and_stock_confirmed', 'declined'],
  review_and_stock_confirmed: ['invoice_issued', 'declined'],
  invoice_issued: ['dispatched'],
  dispatched: ['completed'],
  completed: [],
  declined: [],
};

export function canTransition(order: OnlineOrder, next: OnlineOrderStatus): boolean {
  return ORDER_TRANSITIONS[order.status].includes(next);
}

/** Returns a copy of the order moved to `status`, with a history entry appended. */
export function advanceOrder(
  order: OnlineOrder,
  status: OnlineOrderStatus,
  label: string,
  nowIso: string,
  patch: Partial<OnlineOrder> = {}
): OnlineOrder {
  return {
    ...order,
    ...patch,
    status,
    updatedAt: nowIso,
    statusHistory: [...order.statusHistory, { status, label, timestamp: nowIso }],
  };
}
