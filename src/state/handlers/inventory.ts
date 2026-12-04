import { getVariantById } from '../../data/catalog';
import type { CounterInvoice, StockBatch } from '../../domain/models';
import {
  allocateFefoUnits,
  computeItemPriceBdt,
  convertToUnits,
  deductCounterSale,
} from '../../domain/rules';
import type { AppState, InventoryAction } from '../types';
import { fail, normalizeUnitType, nowFor, ok, touchShopStock } from './shared';

export function inventoryReducer(state: AppState, action: InventoryAction): AppState {
  switch (action.type) {
    case 'RECEIVE_STOCK_BATCH': {
      const p = action.payload;
      const shop = state.shops.find((s) => s.id === p.shopId);
      const variant = getVariantById(p.variantId);
      if (!shop || !variant) {
        return fail(state, 'Cannot receive stock for unknown shop or variant.');
      }
      if (!Number.isFinite(p.totalUnits) || Math.floor(p.totalUnits) <= 0) {
        return fail(state, 'Received batch quantity must be greater than zero.');
      }
      if (!p.batchNumber.trim() || !p.expiryDate.trim()) {
        return fail(state, 'Batch number and UTC expiry date are required.');
      }

      const { nowMs, nowIso } = nowFor(state);
      const batch: StockBatch = {
        id: `batch-${p.shopId}-${nowMs}-${state.batches.length + 1}`,
        shopId: p.shopId,
        variantId: p.variantId,
        batchNumber: p.batchNumber.trim(),
        expiryDate: p.expiryDate.trim(),
        purchaseUnitLabel: p.purchaseUnitLabel.trim() || 'Box',
        purchaseCostPerUnitBdt: Math.max(0, p.purchaseCostPerUnitBdt),
        saleUnitLabel: p.saleUnitLabel.trim() || variant.unitLabel,
        totalUnits: Math.floor(p.totalUnits),
        reservedUnits: 0,
        receivedAt: nowIso,
      };
      return ok(state, {
        batches: [...state.batches, batch],
        shops: touchShopStock(state, p.shopId, nowIso),
      });
    }

    case 'RECONFIRM_SHOP_STOCK': {
      const { nowIso } = nowFor(state);
      return ok(state, { shops: touchShopStock(state, action.shopId, nowIso) });
    }

    case 'ISSUE_COUNTER_INVOICE': {
      const { shopId, variantId, unitType, quantity, customerNote } = action.payload;
      const shop = state.shops.find((s) => s.id === shopId);
      const variant = getVariantById(variantId);
      if (!shop || !variant) {
        return fail(state, 'Invalid shop or variant for counter invoice.');
      }
      const pricing = shop.pricing[variant.id];
      if (!pricing) {
        return fail(state, `${shop.name} has no pricing configured for ${variant.displayName}.`);
      }
      const cleanUnitType = normalizeUnitType(unitType, variant.supportsUnitSelection);
      const cleanQty = Math.floor(quantity);
      if (!Number.isFinite(quantity) || cleanQty <= 0) {
        return fail(state, 'Counter invoice quantity must be at least 1.');
      }

      const { nowMs, nowIso } = nowFor(state);
      const totalUnits = convertToUnits(variant, cleanUnitType, cleanQty);
      const allocations = allocateFefoUnits(shop.id, variant.id, totalUnits, state.batches, nowMs);
      if (!allocations) {
        return fail(
          state,
          `Insufficient non-expired unreserved stock at ${shop.name} to issue counter invoice for ${totalUnits} ${variant.unitLabel}(s).`
        );
      }

      const idx = state.counterInvoices.length + 1;
      const invoice: CounterInvoice = {
        id: `cinv-${nowMs}-${idx}`,
        invoiceNumber: `CINV-${3000 + idx}`,
        shopId: shop.id,
        variantId: variant.id,
        unitType: cleanUnitType,
        quantity: cleanQty,
        totalUnits,
        totalAmountBdt: computeItemPriceBdt(pricing, cleanUnitType, cleanQty),
        customerNote: customerNote?.trim() || undefined,
        issuedAt: nowIso,
      };
      return ok(state, {
        batches: deductCounterSale(state.batches, allocations),
        counterInvoices: [invoice, ...state.counterInvoices],
        shops: touchShopStock(state, shop.id, nowIso),
      });
    }
  }
}
