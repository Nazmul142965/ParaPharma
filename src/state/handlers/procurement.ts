import { getVariantById } from '../../data/catalog';
import type { PurchaseOrder, StockBatch } from '../../domain/models';
import { toUtcYmd } from '../../shared/lib/format';
import type { AppState, ProcurementAction } from '../types';
import { fail, nowFor, ok, touchShopStock } from './shared';

const DAY_MS = 86400000;

export function procurementReducer(state: AppState, action: ProcurementAction): AppState {
  switch (action.type) {
    case 'PLACE_PURCHASE_ORDER': {
      const { shopId, distributorId, lines } = action.payload;
      const clean = lines.filter((l) => l.packs > 0 && getVariantById(l.variantId));
      if (clean.length === 0) {
        return fail(state, 'Add at least one item to the reorder.');
      }
      const { nowMs, nowIso } = nowFor(state);
      const idx = state.purchaseOrders.length + 1;
      const po: PurchaseOrder = {
        id: `po-${nowMs}-${idx}`,
        poNumber: `PO-${5000 + idx}`,
        shopId,
        distributorId,
        lines: clean,
        status: 'sent',
        createdAt: nowIso,
        expectedDate: toUtcYmd(nowMs + DAY_MS),
      };
      return ok(state, { purchaseOrders: [po, ...state.purchaseOrders] });
    }

    case 'MARK_PURCHASE_DELIVERED': {
      const po = state.purchaseOrders.find((p) => p.id === action.poId);
      if (!po || po.status !== 'sent') {
        return fail(state, 'This purchase order is not awaiting delivery.');
      }
      const { nowMs, nowIso } = nowFor(state);
      const newBatches: StockBatch[] = po.lines.map((line, i) => {
        const variant = getVariantById(line.variantId)!;
        return {
          id: `batch-${po.shopId}-${nowMs}-${state.batches.length + i + 1}`,
          shopId: po.shopId,
          variantId: line.variantId,
          batchNumber: `${po.poNumber}-${i + 1}`,
          expiryDate: toUtcYmd(nowMs + 540 * DAY_MS),
          purchaseUnitLabel: 'Pack',
          purchaseCostPerUnitBdt: line.unitCostBdt,
          saleUnitLabel: variant.unitLabel,
          totalUnits: line.packs * variant.unitsPerPack,
          reservedUnits: 0,
          receivedAt: nowIso,
        };
      });
      return ok(state, {
        batches: [...state.batches, ...newBatches],
        shops: touchShopStock(state, po.shopId, nowIso),
        purchaseOrders: state.purchaseOrders.map((p) => (p.id === po.id ? { ...p, status: 'delivered' } : p)),
      });
    }
  }
}
