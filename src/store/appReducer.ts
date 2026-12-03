import { getProductById, getVariantById } from '../data/catalog';
import { createInitialSeedData, getAreaById } from '../data/shops';
import type {
  AppAction,
  AppState,
  CounterInvoice,
  OnlineOrder,
  PackUnitType,
  StockBatch,
} from '../types/domain';
import {
  allocateFefoUnits,
  calculateDistanceKm,
  checkRiderEligibility,
  computeDeliveryFeeBdt,
  computeItemPriceBdt,
  convertToUnits,
} from '../utils/inventory';

function getActionNowMs(state: AppState): number {
  return Math.max(Date.now(), state.referenceNowMs);
}

function normalizeQuantity(qty: number | undefined, fallback = 1): number {
  if (qty === undefined || !Number.isFinite(qty)) {
    return fallback;
  }
  return Math.max(1, Math.floor(qty));
}

function normalizeUnitType(
  unitType: PackUnitType,
  supportsUnitSelection: boolean
): PackUnitType {
  if (!supportsUnitSelection) {
    return 'pack';
  }
  return unitType;
}

export function createInitialState(nowMs: number = Date.now()): AppState {
  const seed = createInitialSeedData(nowMs);
  return {
    referenceNowMs: nowMs,
    portalMode: 'storefront',
    storefrontView: 'search',
    portalTab: 'orders',
    activePortalShopId: 'shop-b',
    selectedAreaId: 'area-dhanmondi',
    simulatedGpsActive: false,
    searchQuery: '',
    selectedProductId: null,
    selectedVariantId: null,
    selectedUnitType: 'pack',
    selectedQuantity: 1,
    sortMode: 'nearest',
    freeDeliveryOnly: false,
    selectedShopIdForCheckout: null,
    activeOrderId: null,
    lastError: null,
    shops: seed.shops,
    batches: seed.batches,
    counterInvoices: seed.counterInvoices,
    orders: seed.orders,
  };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_PORTAL_MODE':
      return {
        ...state,
        portalMode: action.mode,
        lastError: null,
      };

    case 'SET_STOREFRONT_VIEW':
      return {
        ...state,
        storefrontView: action.view,
        lastError: null,
      };

    case 'SET_PORTAL_TAB':
      return {
        ...state,
        portalTab: action.tab,
        lastError: null,
      };

    case 'SET_ACTIVE_PORTAL_SHOP':
      return {
        ...state,
        activePortalShopId: action.shopId,
        lastError: null,
      };

    case 'SET_AREA':
      return {
        ...state,
        selectedAreaId: action.areaId,
        simulatedGpsActive: false,
        lastError: null,
      };

    case 'TOGGLE_SIMULATED_GPS': {
      const enabled =
        action.enabled !== undefined ? action.enabled : !state.simulatedGpsActive;
      return {
        ...state,
        simulatedGpsActive: enabled,
        selectedAreaId: enabled ? 'area-dhanmondi' : state.selectedAreaId,
        lastError: null,
      };
    }

    case 'SET_SEARCH_QUERY':
      return {
        ...state,
        searchQuery: action.query,
        lastError: null,
      };

    case 'SELECT_PRODUCT_VARIANT': {
      const product = getProductById(action.productId);
      const variant = getVariantById(action.variantId);
      if (!product || !variant || variant.productId !== product.id) {
        return {
          ...state,
          lastError: 'Selected product variant was not found in the catalog.',
        };
      }
      if (
        product.eligibility === 'excluded_cold_chain' ||
        product.eligibility === 'excluded_controlled'
      ) {
        return {
          ...state,
          lastError:
            product.exclusionReason ||
            'Cold-chain and controlled medicines are excluded from ParaPharma MVP.',
        };
      }

      const rawUnitType = action.unitType ?? state.selectedUnitType;
      const unitType = normalizeUnitType(rawUnitType, variant.supportsUnitSelection);
      const quantity = normalizeQuantity(action.quantity, state.selectedQuantity);

      return {
        ...state,
        selectedProductId: product.id,
        selectedVariantId: variant.id,
        selectedUnitType: unitType,
        selectedQuantity: quantity,
        selectedShopIdForCheckout: null,
        storefrontView: 'compare',
        lastError: null,
      };
    }

    case 'SET_QUANTITY': {
      const variant = getVariantById(state.selectedVariantId);
      const unitType = variant
        ? normalizeUnitType(action.unitType, variant.supportsUnitSelection)
        : action.unitType;
      return {
        ...state,
        selectedUnitType: unitType,
        selectedQuantity: normalizeQuantity(action.quantity, 1),
        lastError: null,
      };
    }

    case 'SET_SORT_MODE':
      return {
        ...state,
        sortMode: action.sortMode,
        lastError: null,
      };

    case 'TOGGLE_FREE_DELIVERY_ONLY': {
      const value =
        action.value !== undefined ? action.value : !state.freeDeliveryOnly;
      return {
        ...state,
        freeDeliveryOnly: value,
        lastError: null,
      };
    }

    case 'START_CHECKOUT': {
      const product = getProductById(state.selectedProductId);
      const variant = getVariantById(state.selectedVariantId);
      const shop = state.shops.find((s) => s.id === action.shopId);

      if (!product || !variant) {
        return {
          ...state,
          lastError: 'Select a specific medicine strength and dosage form first.',
        };
      }
      if (
        product.eligibility === 'excluded_cold_chain' ||
        product.eligibility === 'excluded_controlled'
      ) {
        return {
          ...state,
          lastError:
            product.exclusionReason ||
            'Cold-chain and controlled products cannot be reserved online.',
        };
      }
      if (!shop || !shop.verified || !shop.isOpen) {
        return {
          ...state,
          lastError: 'Selected pharmacy is unavailable for checkout.',
        };
      }

      return {
        ...state,
        selectedShopIdForCheckout: shop.id,
        storefrontView: 'checkout',
        lastError: null,
      };
    }

    case 'SET_ACTIVE_ORDER':
      return {
        ...state,
        activeOrderId: action.orderId,
        storefrontView: 'tracking',
        portalMode: 'storefront',
        lastError: null,
      };

    case 'PLACE_ONLINE_ORDER': {
      const {
        shopId,
        variantId,
        unitType,
        quantity,
        fulfillmentMethod,
        customerName,
        customerPhone,
        deliveryAddress,
        prescriptionAttached,
        prescriptionFileName,
        prescriptionNote,
      } = action.payload;

      const shop = state.shops.find((s) => s.id === shopId);
      const variant = getVariantById(variantId);
      const product = variant ? getProductById(variant.productId) : undefined;
      const area = getAreaById(state.selectedAreaId);

      if (!shop || !variant || !product) {
        return {
          ...state,
          lastError: 'Invalid pharmacy or medicine variant selected.',
        };
      }
      if (
        product.eligibility === 'excluded_cold_chain' ||
        product.eligibility === 'excluded_controlled'
      ) {
        return {
          ...state,
          lastError:
            product.exclusionReason ||
            'Cold-chain and controlled products are excluded from online checkout.',
        };
      }
      if (!shop.verified) {
        return {
          ...state,
          lastError: 'This pharmacy is awaiting verification and cannot accept orders.',
        };
      }
      if (!shop.isOpen) {
        return {
          ...state,
          lastError: `${shop.name} is currently closed.`,
        };
      }

      const pricing = shop.pricing[variant.id];
      if (!pricing) {
        return {
          ...state,
          lastError: `${shop.name} does not carry ${variant.displayName}.`,
        };
      }

      const cleanUnitType = normalizeUnitType(unitType, variant.supportsUnitSelection);
      const cleanQty = Math.floor(quantity);
      if (!Number.isFinite(quantity) || cleanQty <= 0) {
        return {
          ...state,
          lastError: 'Order quantity must be at least 1.',
        };
      }

      const distanceKm = calculateDistanceKm(area.lat, area.lng, shop.lat, shop.lng);

      if (fulfillmentMethod === 'pickup' && !shop.supportsPickup) {
        return {
          ...state,
          lastError: `${shop.name} does not support counter pickup.`,
        };
      }
      if (fulfillmentMethod === 'shop_delivery') {
        if (!shop.supportsShopDelivery) {
          return {
            ...state,
            lastError: `${shop.name} does not offer shop-managed delivery.`,
          };
        }
        if (distanceKm > shop.serviceRadiusKm) {
          return {
            ...state,
            lastError: `${shop.name} only delivers within ${shop.serviceRadiusKm.toFixed(1)} km.`,
          };
        }
      }
      if (fulfillmentMethod === 'third_party_pilot') {
        const riderCheck = checkRiderEligibility(shop, product, distanceKm);
        if (!riderCheck.eligible) {
          return {
            ...state,
            lastError: riderCheck.reason || 'Third-party rider handoff is unavailable.',
          };
        }
      }

      const nowMs = getActionNowMs(state);
      const nowIso = new Date(nowMs).toISOString();
      const totalUnits = convertToUnits(variant, cleanUnitType, cleanQty);
      const allocations = allocateFefoUnits(
        shop.id,
        variant.id,
        totalUnits,
        state.batches,
        nowMs
      );

      if (!allocations) {
        return {
          ...state,
          lastError: `Insufficient non-expired unreserved stock at ${shop.name} for ${totalUnits} ${variant.unitLabel}(s).`,
        };
      }

      const allocMap = new Map<string, number>();
      for (const alloc of allocations) {
        allocMap.set(alloc.batchId, (allocMap.get(alloc.batchId) ?? 0) + alloc.units);
      }

      const updatedBatches = state.batches.map((batch) => {
        const reservedAdd = allocMap.get(batch.id);
        if (!reservedAdd) {
          return batch;
        }
        return {
          ...batch,
          reservedUnits: batch.reservedUnits + reservedAdd,
        };
      });

      const itemSubtotalBdt = computeItemPriceBdt(pricing, cleanUnitType, cleanQty);
      const deliveryFeeBdt = computeDeliveryFeeBdt(shop, fulfillmentMethod);
      const payableTotalBdt = Math.round((itemSubtotalBdt + deliveryFeeBdt) * 100) / 100;

      const orderIndex = state.orders.length + 1;
      const newOrder: OnlineOrder = {
        id: `ord-${nowMs}-${orderIndex}`,
        orderNumber: `PP-${2000 + orderIndex}`,
        shopId: shop.id,
        shopName: shop.name,
        variantId: variant.id,
        variantDisplayName: variant.displayName,
        unitType: cleanUnitType,
        quantity: cleanQty,
        totalUnits,
        itemSubtotalBdt,
        deliveryFeeBdt,
        payableTotalBdt,
        fulfillmentMethod,
        customerName: customerName.trim() || 'Walk-in Demo Customer',
        customerPhone: customerPhone.trim() || '+8801700000000',
        customerAreaName: area.name,
        deliveryAddress:
          fulfillmentMethod === 'pickup'
            ? `Counter pickup at ${shop.name}`
            : deliveryAddress.trim() || `${area.name}, Dhaka`,
        prescriptionAttached,
        prescriptionFileName: prescriptionAttached
          ? prescriptionFileName || 'sample-rx-dhaka.jpg'
          : undefined,
        prescriptionNote: prescriptionNote?.trim() || undefined,
        prescriptionReviewed: false,
        status: 'confirmed',
        allocations,
        createdAt: nowIso,
        updatedAt: nowIso,
        statusHistory: [
          {
            status: 'confirmed',
            label: 'Reservation Confirmed & Stock Held',
            timestamp: nowIso,
          },
        ],
      };

      return {
        ...state,
        batches: updatedBatches,
        orders: [newOrder, ...state.orders],
        activeOrderId: newOrder.id,
        selectedShopIdForCheckout: shop.id,
        storefrontView: 'tracking',
        lastError: null,
      };
    }

    case 'SUBMIT_SHOP_VERIFICATION': {
      const { shopId, licenseNumber, verificationNote } = action.payload;
      return {
        ...state,
        shops: state.shops.map((shop) =>
          shop.id === shopId
            ? {
                ...shop,
                licenseNumber: licenseNumber.trim() || shop.licenseNumber,
                verificationNote:
                  verificationNote?.trim() ||
                  'License submitted for regulatory verification review.',
                verificationStatus: 'pending_review',
                verified: false,
              }
            : shop
        ),
        lastError: null,
      };
    }

    case 'SET_SHOP_VERIFICATION_STATUS': {
      const { shopId, status } = action.payload;
      return {
        ...state,
        shops: state.shops.map((shop) =>
          shop.id === shopId
            ? {
                ...shop,
                verificationStatus: status,
                verified: status === 'verified',
              }
            : shop
        ),
        lastError: null,
      };
    }

    case 'UPDATE_SHOP_PROFILE': {
      const { shopId, ...updates } = action.payload;
      return {
        ...state,
        shops: state.shops.map((shop) => {
          if (shop.id !== shopId) {
            return shop;
          }
          const nextFreeDelivery =
            updates.freeDelivery !== undefined
              ? updates.freeDelivery
              : shop.freeDelivery;
          const nextDeliveryFee = nextFreeDelivery
            ? 0
            : updates.deliveryFeeBdt !== undefined
              ? Math.max(0, updates.deliveryFeeBdt)
              : shop.deliveryFeeBdt;

          return {
            ...shop,
            name: updates.name !== undefined ? updates.name.trim() || shop.name : shop.name,
            address:
              updates.address !== undefined
                ? updates.address.trim() || shop.address
                : shop.address,
            openingHours:
              updates.openingHours !== undefined
                ? updates.openingHours.trim() || shop.openingHours
                : shop.openingHours,
            isOpen: updates.isOpen !== undefined ? updates.isOpen : shop.isOpen,
            serviceRadiusKm:
              updates.serviceRadiusKm !== undefined
                ? Math.max(0.5, updates.serviceRadiusKm)
                : shop.serviceRadiusKm,
            freeDelivery: nextFreeDelivery,
            deliveryFeeBdt: nextDeliveryFee,
            supportsPickup:
              updates.supportsPickup !== undefined
                ? updates.supportsPickup
                : shop.supportsPickup,
            supportsShopDelivery:
              updates.supportsShopDelivery !== undefined
                ? updates.supportsShopDelivery
                : shop.supportsShopDelivery,
            supportsThirdPartyRider:
              updates.supportsThirdPartyRider !== undefined
                ? updates.supportsThirdPartyRider
                : shop.supportsThirdPartyRider,
          };
        }),
        lastError: null,
      };
    }

    case 'RECEIVE_STOCK_BATCH': {
      const {
        shopId,
        variantId,
        batchNumber,
        expiryDate,
        purchaseUnitLabel,
        purchaseCostPerUnitBdt,
        saleUnitLabel,
        totalUnits,
      } = action.payload;

      const shop = state.shops.find((s) => s.id === shopId);
      const variant = getVariantById(variantId);
      if (!shop || !variant) {
        return {
          ...state,
          lastError: 'Cannot receive stock for unknown shop or variant.',
        };
      }
      if (!Number.isFinite(totalUnits) || Math.floor(totalUnits) <= 0) {
        return {
          ...state,
          lastError: 'Received batch quantity must be greater than zero.',
        };
      }
      if (!batchNumber.trim() || !expiryDate.trim()) {
        return {
          ...state,
          lastError: 'Batch number and UTC expiry date are required.',
        };
      }

      const nowMs = getActionNowMs(state);
      const nowIso = new Date(nowMs).toISOString();
      const newBatch: StockBatch = {
        id: `batch-${shopId}-${nowMs}-${state.batches.length + 1}`,
        shopId,
        variantId,
        batchNumber: batchNumber.trim(),
        expiryDate: expiryDate.trim(),
        purchaseUnitLabel: purchaseUnitLabel.trim() || 'Box',
        purchaseCostPerUnitBdt: Math.max(0, purchaseCostPerUnitBdt),
        saleUnitLabel: saleUnitLabel.trim() || variant.unitLabel,
        totalUnits: Math.floor(totalUnits),
        reservedUnits: 0,
        receivedAt: nowIso,
      };

      return {
        ...state,
        batches: [...state.batches, newBatch],
        shops: state.shops.map((s) =>
          s.id === shopId ? { ...s, lastStockUpdateAt: nowIso } : s
        ),
        lastError: null,
      };
    }

    case 'RECONFIRM_SHOP_STOCK': {
      const nowMs = getActionNowMs(state);
      const nowIso = new Date(nowMs).toISOString();
      return {
        ...state,
        shops: state.shops.map((s) =>
          s.id === action.shopId ? { ...s, lastStockUpdateAt: nowIso } : s
        ),
        lastError: null,
      };
    }

    case 'ISSUE_COUNTER_INVOICE': {
      const { shopId, variantId, unitType, quantity, customerNote } = action.payload;
      const shop = state.shops.find((s) => s.id === shopId);
      const variant = getVariantById(variantId);
      if (!shop || !variant) {
        return {
          ...state,
          lastError: 'Invalid shop or variant for counter invoice.',
        };
      }
      const pricing = shop.pricing[variant.id];
      if (!pricing) {
        return {
          ...state,
          lastError: `${shop.name} has no pricing configured for ${variant.displayName}.`,
        };
      }

      const cleanUnitType = normalizeUnitType(unitType, variant.supportsUnitSelection);
      const cleanQty = Math.floor(quantity);
      if (!Number.isFinite(quantity) || cleanQty <= 0) {
        return {
          ...state,
          lastError: 'Counter invoice quantity must be at least 1.',
        };
      }

      const nowMs = getActionNowMs(state);
      const nowIso = new Date(nowMs).toISOString();
      const totalUnits = convertToUnits(variant, cleanUnitType, cleanQty);
      const allocations = allocateFefoUnits(
        shop.id,
        variant.id,
        totalUnits,
        state.batches,
        nowMs
      );

      if (!allocations) {
        return {
          ...state,
          lastError: `Insufficient non-expired unreserved stock at ${shop.name} to issue counter invoice for ${totalUnits} ${variant.unitLabel}(s).`,
        };
      }

      const allocMap = new Map<string, number>();
      for (const alloc of allocations) {
        allocMap.set(alloc.batchId, (allocMap.get(alloc.batchId) ?? 0) + alloc.units);
      }

      const updatedBatches = state.batches.map((batch) => {
        const deduct = allocMap.get(batch.id);
        if (!deduct) {
          return batch;
        }
        return {
          ...batch,
          totalUnits: Math.max(batch.reservedUnits, batch.totalUnits - deduct),
        };
      });

      const totalAmountBdt = computeItemPriceBdt(pricing, cleanUnitType, cleanQty);
      const invoiceIdx = state.counterInvoices.length + 1;
      const invoice: CounterInvoice = {
        id: `cinv-${nowMs}-${invoiceIdx}`,
        invoiceNumber: `CINV-${3000 + invoiceIdx}`,
        shopId: shop.id,
        variantId: variant.id,
        unitType: cleanUnitType,
        quantity: cleanQty,
        totalUnits,
        totalAmountBdt,
        customerNote: customerNote?.trim() || undefined,
        issuedAt: nowIso,
      };

      return {
        ...state,
        batches: updatedBatches,
        counterInvoices: [invoice, ...state.counterInvoices],
        shops: state.shops.map((s) =>
          s.id === shop.id ? { ...s, lastStockUpdateAt: nowIso } : s
        ),
        lastError: null,
      };
    }

    case 'REVIEW_AND_CONFIRM_ORDER': {
      const { orderId, prescriptionReviewed } = action.payload;
      const order = state.orders.find((o) => o.id === orderId);
      if (!order || order.status !== 'confirmed') {
        return {
          ...state,
          lastError: 'Order is not awaiting confirmation.',
        };
      }
      if (order.prescriptionAttached && !prescriptionReviewed) {
        return {
          ...state,
          lastError:
            'Authorized staff must confirm prescription review before confirming this order.',
        };
      }

      const nowMs = getActionNowMs(state);
      const nowIso = new Date(nowMs).toISOString();

      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                prescriptionReviewed,
                status: 'review_and_stock_confirmed',
                updatedAt: nowIso,
                statusHistory: [
                  ...o.statusHistory,
                  {
                    status: 'review_and_stock_confirmed',
                    label: o.prescriptionAttached
                      ? 'Rx Reviewed & Stock Confirmed by Staff'
                      : 'Stock Confirmed by Pharmacist',
                    timestamp: nowIso,
                  },
                ],
              }
            : o
        ),
        lastError: null,
      };
    }

    case 'ISSUE_ORDER_INVOICE': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (
        !order ||
        order.status !== 'review_and_stock_confirmed' ||
        order.invoiceNumber
      ) {
        return {
          ...state,
          lastError: 'Order must be stock-confirmed and not yet invoiced.',
        };
      }

      const nowMs = getActionNowMs(state);
      const nowIso = new Date(nowMs).toISOString();
      const allocMap = new Map<string, number>();
      for (const alloc of order.allocations) {
        allocMap.set(alloc.batchId, (allocMap.get(alloc.batchId) ?? 0) + alloc.units);
      }

      const updatedBatches = state.batches.map((batch) => {
        const deduct = allocMap.get(batch.id);
        if (!deduct) {
          return batch;
        }
        return {
          ...batch,
          totalUnits: Math.max(0, batch.totalUnits - deduct),
          reservedUnits: Math.max(0, batch.reservedUnits - deduct),
        };
      });

      const invoicedCount = state.orders.filter((o) => Boolean(o.invoiceNumber)).length;
      const invoiceNumber = `OINV-${4001 + invoicedCount}`;

      return {
        ...state,
        batches: updatedBatches,
        shops: state.shops.map((s) =>
          s.id === order.shopId ? { ...s, lastStockUpdateAt: nowIso } : s
        ),
        orders: state.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'invoice_issued',
                invoiceNumber,
                updatedAt: nowIso,
                statusHistory: [
                  ...o.statusHistory,
                  {
                    status: 'invoice_issued',
                    label: `Invoice ${invoiceNumber} Issued & Packed`,
                    timestamp: nowIso,
                  },
                ],
              }
            : o
        ),
        lastError: null,
      };
    }

    case 'DISPATCH_ORDER': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (!order || order.status !== 'invoice_issued') {
        return {
          ...state,
          lastError: 'Order invoice must be issued before dispatch.',
        };
      }

      const nowMs = getActionNowMs(state);
      const nowIso = new Date(nowMs).toISOString();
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

      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'dispatched',
                simulatedTrackingId,
                updatedAt: nowIso,
                statusHistory: [
                  ...o.statusHistory,
                  {
                    status: 'dispatched',
                    label,
                    timestamp: nowIso,
                  },
                ],
              }
            : o
        ),
        lastError: null,
      };
    }

    case 'COMPLETE_ORDER': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (!order || order.status !== 'dispatched') {
        return {
          ...state,
          lastError: 'Order must be dispatched before marking completed.',
        };
      }

      const nowMs = getActionNowMs(state);
      const nowIso = new Date(nowMs).toISOString();

      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'completed',
                updatedAt: nowIso,
                statusHistory: [
                  ...o.statusHistory,
                  {
                    status: 'completed',
                    label: 'Order Completed',
                    timestamp: nowIso,
                  },
                ],
              }
            : o
        ),
        lastError: null,
      };
    }

    case 'DECLINE_ORDER': {
      const { orderId, reason } = action.payload;
      const order = state.orders.find((o) => o.id === orderId);
      if (
        !order ||
        (order.status !== 'confirmed' &&
          order.status !== 'review_and_stock_confirmed')
      ) {
        return {
          ...state,
          lastError: 'Only pre-invoice orders can be declined.',
        };
      }

      const nowMs = getActionNowMs(state);
      const nowIso = new Date(nowMs).toISOString();
      const allocMap = new Map<string, number>();
      for (const alloc of order.allocations) {
        allocMap.set(alloc.batchId, (allocMap.get(alloc.batchId) ?? 0) + alloc.units);
      }

      const updatedBatches = state.batches.map((batch) => {
        const release = allocMap.get(batch.id);
        if (!release) {
          return batch;
        }
        return {
          ...batch,
          reservedUnits: Math.max(0, batch.reservedUnits - release),
        };
      });

      const declineReason =
        reason?.trim() || 'Declined by pharmacist; reserved stock released.';

      return {
        ...state,
        batches: updatedBatches,
        orders: state.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'declined',
                declineReason,
                updatedAt: nowIso,
                statusHistory: [
                  ...o.statusHistory,
                  {
                    status: 'declined',
                    label: `Declined (${declineReason})`,
                    timestamp: nowIso,
                  },
                ],
              }
            : o
        ),
        lastError: null,
      };
    }

    case 'CLEAR_ERROR':
      return {
        ...state,
        lastError: null,
      };

    case 'RESET_DEMO_STATE':
      return createInitialState(Date.now());
  }
}
