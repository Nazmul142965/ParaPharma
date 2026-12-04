import { getProductById, getVariantById } from '../../data/catalog';
import { getAreaById } from '../../data/shops';
import type { OnlineOrder } from '../../domain/models';
import {
  advanceOrder,
  allocateFefoUnits,
  calculateDistanceKm,
  canTransition,
  computeDeliveryFeeBdt,
  computeItemPriceBdt,
  consumeReservedUnits,
  convertToUnits,
  getFulfillmentBlocker,
  isExcludedProduct,
  releaseReservedUnits,
  reserveUnits,
  roundCurrency,
} from '../../domain/rules';
import type { AppState, OrderAction, PlaceOrderPayload } from '../types';
import { fail, normalizeUnitType, nowFor, ok, touchShopStock } from './shared';

function replaceOrder(state: AppState, order: OnlineOrder): OnlineOrder[] {
  return state.orders.map((o) => (o.id === order.id ? order : o));
}

function placeOrder(state: AppState, p: PlaceOrderPayload): AppState {
  const shop = state.shops.find((s) => s.id === p.shopId);
  const variant = getVariantById(p.variantId);
  const product = variant ? getProductById(variant.productId) : undefined;
  const area = getAreaById(state.selectedAreaId);

  if (!shop || !variant || !product) {
    return fail(state, 'Invalid pharmacy or medicine variant selected.');
  }
  if (isExcludedProduct(product)) {
    return fail(
      state,
      product.exclusionReason ||
        'Cold-chain and controlled products are excluded from online checkout.'
    );
  }
  if (!shop.verified) {
    return fail(state, 'This pharmacy is awaiting verification and cannot accept orders.');
  }
  if (!shop.isOpen) {
    return fail(state, `${shop.name} is currently closed.`);
  }
  const pricing = shop.pricing[variant.id];
  if (!pricing) {
    return fail(state, `${shop.name} does not carry ${variant.displayName}.`);
  }

  const unitType = normalizeUnitType(p.unitType, variant.supportsUnitSelection);
  const quantity = Math.floor(p.quantity);
  if (!Number.isFinite(p.quantity) || quantity <= 0) {
    return fail(state, 'Order quantity must be at least 1.');
  }

  const distanceKm = calculateDistanceKm(area.lat, area.lng, shop.lat, shop.lng);
  const blocker = getFulfillmentBlocker(shop, product, p.fulfillmentMethod, distanceKm);
  if (blocker) {
    return fail(state, blocker);
  }

  const { nowMs, nowIso } = nowFor(state);
  const totalUnits = convertToUnits(variant, unitType, quantity);
  const allocations = allocateFefoUnits(shop.id, variant.id, totalUnits, state.batches, nowMs);
  if (!allocations) {
    return fail(
      state,
      `Insufficient non-expired unreserved stock at ${shop.name} for ${totalUnits} ${variant.unitLabel}(s).`
    );
  }

  const itemSubtotalBdt = computeItemPriceBdt(pricing, unitType, quantity);
  const deliveryFeeBdt = computeDeliveryFeeBdt(shop, p.fulfillmentMethod);
  const orderIndex = state.orders.length + 1;

  const order: OnlineOrder = {
    id: `ord-${nowMs}-${orderIndex}`,
    orderNumber: `PP-${2000 + orderIndex}`,
    shopId: shop.id,
    shopName: shop.name,
    variantId: variant.id,
    variantDisplayName: variant.displayName,
    unitType,
    quantity,
    totalUnits,
    itemSubtotalBdt,
    deliveryFeeBdt,
    payableTotalBdt: roundCurrency(itemSubtotalBdt + deliveryFeeBdt),
    fulfillmentMethod: p.fulfillmentMethod,
    customerName: p.customerName.trim() || 'Walk-in Demo Customer',
    customerPhone: p.customerPhone.trim() || '+8801700000000',
    customerAreaName: area.name,
    deliveryAddress:
      p.fulfillmentMethod === 'pickup'
        ? `Counter pickup at ${shop.name}`
        : p.deliveryAddress.trim() || `${area.name}, Dhaka`,
    prescriptionAttached: p.prescriptionAttached,
    prescriptionFileName: p.prescriptionAttached
      ? p.prescriptionFileName || 'sample-rx-dhaka.jpg'
      : undefined,
    prescriptionNote: p.prescriptionNote?.trim() || undefined,
    prescriptionReviewed: false,
    status: 'confirmed',
    allocations,
    createdAt: nowIso,
    updatedAt: nowIso,
    statusHistory: [
      { status: 'confirmed', label: 'Reservation Confirmed & Stock Held', timestamp: nowIso },
    ],
  };

  return ok(state, {
    batches: reserveUnits(state.batches, allocations),
    orders: [order, ...state.orders],
    activeOrderId: order.id,
    selectedShopIdForCheckout: shop.id,
    storefrontView: 'tracking',
  });
}

export function ordersReducer(state: AppState, action: OrderAction): AppState {
  switch (action.type) {
    case 'PLACE_ONLINE_ORDER':
      return placeOrder(state, action.payload);

    case 'REVIEW_AND_CONFIRM_ORDER': {
      const { orderId, prescriptionReviewed } = action.payload;
      const order = state.orders.find((o) => o.id === orderId);
      if (!order || order.status !== 'confirmed') {
        return fail(state, 'Order is not awaiting confirmation.');
      }
      if (order.prescriptionAttached && !prescriptionReviewed) {
        return fail(
          state,
          'Authorized staff must confirm prescription review before confirming this order.'
        );
      }
      const { nowIso } = nowFor(state);
      const label = order.prescriptionAttached
        ? 'Rx Reviewed & Stock Confirmed by Staff'
        : 'Stock Confirmed by Pharmacist';
      return ok(state, {
        orders: replaceOrder(
          state,
          advanceOrder(order, 'review_and_stock_confirmed', label, nowIso, {
            prescriptionReviewed,
          })
        ),
      });
    }

    case 'ISSUE_ORDER_INVOICE': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (!order || !canTransition(order, 'invoice_issued') || order.invoiceNumber) {
        return fail(state, 'Order must be stock-confirmed and not yet invoiced.');
      }
      const { nowIso } = nowFor(state);
      const invoicedCount = state.orders.filter((o) => Boolean(o.invoiceNumber)).length;
      const invoiceNumber = `OINV-${4001 + invoicedCount}`;
      return ok(state, {
        batches: consumeReservedUnits(state.batches, order.allocations),
        shops: touchShopStock(state, order.shopId, nowIso),
        orders: replaceOrder(
          state,
          advanceOrder(order, 'invoice_issued', `Invoice ${invoiceNumber} Issued & Packed`, nowIso, {
            invoiceNumber,
          })
        ),
      });
    }

    case 'DISPATCH_ORDER': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (!order || !canTransition(order, 'dispatched')) {
        return fail(state, 'Order invoice must be issued before dispatch.');
      }
      const { nowIso } = nowFor(state);
      const simulatedTrackingId =
        order.fulfillmentMethod === 'third_party_pilot'
          ? `PATHAO-SIM-${order.orderNumber.replace('PP-', '')}`
          : undefined;
      const label =
        order.fulfillmentMethod === 'pickup'
          ? 'Ready for Counter Pickup'
          : order.fulfillmentMethod === 'third_party_pilot'
            ? `Dispatched via Pathao Pilot (${simulatedTrackingId})`
            : 'Dispatched via Shop Delivery';
      return ok(state, {
        orders: replaceOrder(
          state,
          advanceOrder(order, 'dispatched', label, nowIso, { simulatedTrackingId })
        ),
      });
    }

    case 'COMPLETE_ORDER': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (!order || !canTransition(order, 'completed')) {
        return fail(state, 'Order must be dispatched before marking completed.');
      }
      const { nowIso } = nowFor(state);
      return ok(state, {
        orders: replaceOrder(state, advanceOrder(order, 'completed', 'Order Completed', nowIso)),
      });
    }

    case 'DECLINE_ORDER': {
      const { orderId, reason } = action.payload;
      const order = state.orders.find((o) => o.id === orderId);
      if (!order || !canTransition(order, 'declined')) {
        return fail(state, 'Only pre-invoice orders can be declined.');
      }
      const { nowIso } = nowFor(state);
      const declineReason =
        reason?.trim() || 'Declined by pharmacist; reserved stock released.';
      return ok(state, {
        batches: releaseReservedUnits(state.batches, order.allocations),
        orders: replaceOrder(
          state,
          advanceOrder(order, 'declined', `Declined (${declineReason})`, nowIso, {
            declineReason,
          })
        ),
      });
    }
  }
}
