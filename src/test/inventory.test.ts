import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getProductById, getVariantById } from '../data/catalog';
import { getAreaById } from '../data/shops';
import { appReducer, createInitialState } from '../state';
import {
  SIMULATED_RIDER_FEE_BDT,
  STALE_THRESHOLD_MS,
  checkRiderEligibility,
  compareShops,
  computeDeliveryFeeBdt,
  computeItemPriceBdt,
  convertToUnits,
  getAvailableUnits,
  isBatchExpired,
  isListingStale,
} from '../domain/rules';

const FIXED_NOW_MS = Date.UTC(2026, 2, 10, 12, 0, 0);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(FIXED_NOW_MS);
});

afterEach(() => {
  vi.useRealTimers();
});

function getRequiredProduct(id: string) {
  const product = getProductById(id);
  if (!product) {
    throw new Error(`Missing product ${id}`);
  }
  return product;
}

function getRequiredVariant(id: string) {
  const variant = getVariantById(id);
  if (!variant) {
    throw new Error(`Missing variant ${id}`);
  }
  return variant;
}

describe('Inventory conversion, pricing, exclusions, comparison & reducer atomicity', () => {
  it('converts unit/strip/pack quantities and computes item and fulfillment pricing', () => {
    const napa500 = getRequiredVariant('var-napa-500-tab');
    const napaSupp = getRequiredVariant('var-napa-500-supp');
    const napaSyrup = getRequiredVariant('var-napa-syrup-60ml');

    expect(convertToUnits(napa500, 'unit', 7)).toBe(7);
    expect(convertToUnits(napa500, 'strip', 3)).toBe(30);
    expect(convertToUnits(napa500, 'pack', 2)).toBe(200);
    expect(convertToUnits(napaSupp, 'strip', 2)).toBe(10);
    expect(convertToUnits(napaSupp, 'pack', 1)).toBe(10);
    expect(convertToUnits(napaSyrup, 'pack', 2)).toBe(2);
    expect(convertToUnits(napa500, 'unit', 0)).toBe(0);

    const state = createInitialState(FIXED_NOW_MS);
    const shopA = state.shops.find((s) => s.id === 'shop-a')!;
    const shopB = state.shops.find((s) => s.id === 'shop-b')!;

    expect(computeItemPriceBdt(shopA.pricing['var-napa-500-tab'], 'unit', 5)).toBe(6);
    expect(computeItemPriceBdt(shopA.pricing['var-napa-500-tab'], 'strip', 2)).toBe(22);
    expect(computeItemPriceBdt(shopA.pricing['var-napa-500-tab'], 'pack', 1)).toBe(100);

    expect(computeDeliveryFeeBdt(shopA, 'pickup')).toBe(0);
    expect(computeDeliveryFeeBdt(shopA, 'shop_delivery')).toBe(40);
    expect(computeDeliveryFeeBdt(shopA, 'third_party_pilot')).toBe(
      SIMULATED_RIDER_FEE_BDT
    );

    expect(computeDeliveryFeeBdt(shopB, 'pickup')).toBe(0);
    expect(computeDeliveryFeeBdt(shopB, 'shop_delivery')).toBe(0);
    expect(computeDeliveryFeeBdt(shopB, 'third_party_pilot')).toBe(60);
  });

  it('excludes expired batches using UTC YYYY-MM-DD boundary (Shop D)', () => {
    expect(isBatchExpired('2026-03-10', FIXED_NOW_MS)).toBe(true);
    expect(isBatchExpired('2026-03-09', FIXED_NOW_MS)).toBe(true);
    expect(isBatchExpired('2026-03-11', FIXED_NOW_MS)).toBe(false);

    const state = createInitialState(FIXED_NOW_MS);
    const stockD = getAvailableUnits('shop-d', 'var-napa-500-tab', state.batches, FIXED_NOW_MS);
    expect(stockD.expiredUnitsExcluded).toBe(120);
    expect(stockD.totalNonExpiredUnits).toBe(40);
    expect(stockD.availableUnits).toBe(40);

    const napa = getRequiredProduct('prod-napa');
    const napa500 = getRequiredVariant('var-napa-500-tab');
    const dhanmondi = getAreaById('area-dhanmondi');

    const twoStrips = compareShops({
      area: dhanmondi,
      product: napa,
      variant: napa500,
      unitType: 'strip',
      quantity: 2,
      sortMode: 'nearest',
      freeDeliveryOnly: false,
      shops: state.shops,
      batches: state.batches,
      nowMs: FIXED_NOW_MS,
    });
    const shopDTwoStrips = twoStrips.eligible.find((e) => e.shop.id === 'shop-d');
    expect(shopDTwoStrips).toBeDefined();
    expect(shopDTwoStrips?.availableUnits).toBe(40);
    expect(shopDTwoStrips?.expiredUnitsExcluded).toBe(120);

    const onePack = compareShops({
      area: dhanmondi,
      product: napa,
      variant: napa500,
      unitType: 'pack',
      quantity: 1,
      sortMode: 'nearest',
      freeDeliveryOnly: false,
      shops: state.shops,
      batches: state.batches,
      nowMs: FIXED_NOW_MS,
    });
    const shopDOnePack = onePack.ineligible.find((e) => e.shop.id === 'shop-d');
    expect(shopDOnePack).toBeDefined();
    expect(shopDOnePack?.reason).toContain('120 expired units excluded');
  });

  it('excludes closed (Shop E), out-of-area (Shop F), and unverified (Shop G) shops until verified', () => {
    let state = createInitialState(FIXED_NOW_MS);
    const napa = getRequiredProduct('prod-napa');
    const napa500 = getRequiredVariant('var-napa-500-tab');
    const dhanmondi = getAreaById('area-dhanmondi');
    const banani = getAreaById('area-banani');

    const fromDhanmondi = compareShops({
      area: dhanmondi,
      product: napa,
      variant: napa500,
      unitType: 'pack',
      quantity: 1,
      sortMode: 'nearest',
      freeDeliveryOnly: false,
      shops: state.shops,
      batches: state.batches,
      nowMs: FIXED_NOW_MS,
    });

    expect(fromDhanmondi.ineligible.find((e) => e.shop.id === 'shop-e')?.reason).toBe(
      'Currently closed'
    );
    expect(fromDhanmondi.ineligible.find((e) => e.shop.id === 'shop-f')?.reason).toBe(
      'Outside delivery service area'
    );
    expect(fromDhanmondi.ineligible.find((e) => e.shop.id === 'shop-g')?.reason).toBe(
      'Account verification pending'
    );

    // Shop F becomes eligible when customer switches area to Banani
    const fromBanani = compareShops({
      area: banani,
      product: napa,
      variant: napa500,
      unitType: 'pack',
      quantity: 1,
      sortMode: 'nearest',
      freeDeliveryOnly: false,
      shops: state.shops,
      batches: state.batches,
      nowMs: FIXED_NOW_MS,
    });
    const shopFBanani = fromBanani.eligible.find((e) => e.shop.id === 'shop-f');
    expect(shopFBanani).toBeDefined();
    expect(shopFBanani?.deliveryInRadius).toBe(true);

    // Verifying Shop G makes it eligible in comparison results
    state = appReducer(state, {
      type: 'SET_SHOP_VERIFICATION_STATUS',
      payload: { shopId: 'shop-g', status: 'verified' },
    });
    const afterVerify = compareShops({
      area: dhanmondi,
      product: napa,
      variant: napa500,
      unitType: 'pack',
      quantity: 1,
      sortMode: 'nearest',
      freeDeliveryOnly: false,
      shops: state.shops,
      batches: state.batches,
      nowMs: FIXED_NOW_MS,
    });
    expect(afterVerify.eligible.find((e) => e.shop.id === 'shop-g')).toBeDefined();
  });

  it('implements Shop A vs Shop B demo sorting and free delivery filter', () => {
    const state = createInitialState(FIXED_NOW_MS);
    const napa = getRequiredProduct('prod-napa');
    const napa500 = getRequiredVariant('var-napa-500-tab');
    const dhanmondi = getAreaById('area-dhanmondi');

    const nearest = compareShops({
      area: dhanmondi,
      product: napa,
      variant: napa500,
      unitType: 'pack',
      quantity: 1,
      sortMode: 'nearest',
      freeDeliveryOnly: false,
      shops: state.shops,
      batches: state.batches,
      nowMs: FIXED_NOW_MS,
    });
    expect(nearest.eligible[0].shop.id).toBe('shop-a');
    expect(nearest.eligible[0].distanceKm).toBe(0.5);
    expect(nearest.eligible[0].payableTotalBdt).toBe(140);
    expect(nearest.eligible[1].shop.id).toBe('shop-b');
    expect(nearest.eligible[1].distanceKm).toBe(1.2);
    expect(nearest.eligible[1].payableTotalBdt).toBe(115);

    const lowestTotal = compareShops({
      area: dhanmondi,
      product: napa,
      variant: napa500,
      unitType: 'pack',
      quantity: 1,
      sortMode: 'lowest_total',
      freeDeliveryOnly: false,
      shops: state.shops,
      batches: state.batches,
      nowMs: FIXED_NOW_MS,
    });
    expect(lowestTotal.eligible[0].shop.id).toBe('shop-b');
    expect(lowestTotal.eligible[0].payableTotalBdt).toBe(115);
    expect(lowestTotal.eligible[1].shop.id).toBe('shop-c');
    expect(lowestTotal.eligible[1].payableTotalBdt).toBe(138);
    expect(lowestTotal.eligible[2].shop.id).toBe('shop-a');
    expect(lowestTotal.eligible[2].payableTotalBdt).toBe(140);

    const freeOnly = compareShops({
      area: dhanmondi,
      product: napa,
      variant: napa500,
      unitType: 'pack',
      quantity: 1,
      sortMode: 'nearest',
      freeDeliveryOnly: true,
      shops: state.shops,
      batches: state.batches,
      nowMs: FIXED_NOW_MS,
    });
    expect(freeOnly.eligible.map((e) => e.shop.id)).toEqual(['shop-b']);
  });

  it('flags Shop C stale listing (>24h) and clears flag on reconfirm or counter invoice', () => {
    const initial = createInitialState(FIXED_NOW_MS);
    const shopC = initial.shops.find((s) => s.id === 'shop-c')!;
    expect(STALE_THRESHOLD_MS).toBe(24 * 60 * 60 * 1000);
    expect(isListingStale(shopC.lastStockUpdateAt, FIXED_NOW_MS)).toBe(true);

    const afterReconfirm = appReducer(initial, {
      type: 'RECONFIRM_SHOP_STOCK',
      shopId: 'shop-c',
    });
    const reconfirmedShopC = afterReconfirm.shops.find((s) => s.id === 'shop-c')!;
    expect(
      isListingStale(
        reconfirmedShopC.lastStockUpdateAt,
        Date.parse(reconfirmedShopC.lastStockUpdateAt) + 1000
      )
    ).toBe(false);

    const afterCounterInvoice = appReducer(initial, {
      type: 'ISSUE_COUNTER_INVOICE',
      payload: {
        shopId: 'shop-c',
        variantId: 'var-napa-500-tab',
        unitType: 'strip',
        quantity: 1,
      },
    });
    const invoicedShopC = afterCounterInvoice.shops.find((s) => s.id === 'shop-c')!;
    expect(
      isListingStale(
        invoicedShopC.lastStockUpdateAt,
        Date.parse(invoicedShopC.lastStockUpdateAt) + 1000
      )
    ).toBe(false);
  });

  it('enforces reducer atomicity for counter invoices, online orders, declines, and idempotent order invoicing', () => {
    let state = createInitialState(FIXED_NOW_MS);
    const napa = getRequiredProduct('prod-napa');
    const napa500 = getRequiredVariant('var-napa-500-tab');
    const dhanmondi = getAreaById('area-dhanmondi');

    // 1. Counter invoice for Shop B's last pack removes Shop B for 1 pack
    const invoicesBefore = state.counterInvoices.length;
    state = appReducer(state, {
      type: 'ISSUE_COUNTER_INVOICE',
      payload: {
        shopId: 'shop-b',
        variantId: 'var-napa-500-tab',
        unitType: 'pack',
        quantity: 1,
        customerNote: 'Walk-in counter sale',
      },
    });
    expect(state.lastError).toBeNull();
    expect(state.counterInvoices).toHaveLength(invoicesBefore + 1);
    expect(state.counterInvoices[0].totalUnits).toBe(100);
    expect(state.counterInvoices[0].totalAmountBdt).toBe(115);

    const afterCounter = compareShops({
      area: dhanmondi,
      product: napa,
      variant: napa500,
      unitType: 'pack',
      quantity: 1,
      sortMode: 'nearest',
      freeDeliveryOnly: false,
      shops: state.shops,
      batches: state.batches,
      nowMs: FIXED_NOW_MS,
    });
    expect(afterCounter.eligible.find((e) => e.shop.id === 'shop-b')).toBeUndefined();
    expect(afterCounter.ineligible.find((e) => e.shop.id === 'shop-b')?.reason).toBe(
      'Insufficient non-expired unreserved stock'
    );

    // 2. PLACE_ONLINE_ORDER rejects excluded products and over-stock requests
    const excludedOrder = appReducer(state, {
      type: 'PLACE_ONLINE_ORDER',
      payload: {
        shopId: 'shop-a',
        variantId: 'var-mixtard-invalid',
        unitType: 'pack',
        quantity: 1,
        fulfillmentMethod: 'pickup',
        customerName: 'Test User',
        customerPhone: '01711000000',
        deliveryAddress: 'Dhanmondi',
        prescriptionAttached: false,
      },
    });
    expect(excludedOrder.lastError).not.toBeNull();
    expect(excludedOrder.orders).toHaveLength(0);

    const overStockOrder = appReducer(state, {
      type: 'PLACE_ONLINE_ORDER',
      payload: {
        shopId: 'shop-a',
        variantId: 'var-napa-500-tab',
        unitType: 'pack',
        quantity: 10, // Shop A only has 500 units (5 packs)
        fulfillmentMethod: 'shop_delivery',
        customerName: 'Test User',
        customerPhone: '01711000000',
        deliveryAddress: 'Dhanmondi',
        prescriptionAttached: false,
      },
    });
    expect(overStockOrder.lastError).toContain('Insufficient');
    expect(overStockOrder.orders).toHaveLength(0);

    // 3. Place valid order at Shop A (2 packs = 200 units) and then decline -> releases reserved units
    let orderState = appReducer(state, {
      type: 'PLACE_ONLINE_ORDER',
      payload: {
        shopId: 'shop-a',
        variantId: 'var-napa-500-tab',
        unitType: 'pack',
        quantity: 2,
        fulfillmentMethod: 'shop_delivery',
        customerName: 'Arif Hasan',
        customerPhone: '+8801712345678',
        deliveryAddress: 'House 10, Dhanmondi 27',
        prescriptionAttached: false,
      },
    });
    expect(orderState.lastError).toBeNull();
    expect(orderState.orders).toHaveLength(1);
    const firstOrderId = orderState.orders[0].id;
    expect(
      getAvailableUnits('shop-a', 'var-napa-500-tab', orderState.batches, FIXED_NOW_MS)
        .availableUnits
    ).toBe(300);

    orderState = appReducer(orderState, {
      type: 'DECLINE_ORDER',
      payload: { orderId: firstOrderId, reason: 'Customer requested cancellation' },
    });
    expect(orderState.orders[0].status).toBe('declined');
    expect(
      getAvailableUnits('shop-a', 'var-napa-500-tab', orderState.batches, FIXED_NOW_MS)
        .availableUnits
    ).toBe(500);

    // 4. Place another order (1 pack = 100 units), confirm, invoice twice (idempotent guard)
    orderState = appReducer(orderState, {
      type: 'PLACE_ONLINE_ORDER',
      payload: {
        shopId: 'shop-a',
        variantId: 'var-napa-500-tab',
        unitType: 'pack',
        quantity: 1,
        fulfillmentMethod: 'third_party_pilot',
        customerName: 'Nadia Rahman',
        customerPhone: '+8801812345678',
        deliveryAddress: 'Road 27, Dhanmondi',
        prescriptionAttached: true,
        prescriptionFileName: 'rx-sample.jpg',
      },
    });
    const secondOrderId = orderState.orders[0].id;
    expect(orderState.orders[0].payableTotalBdt).toBe(160); // 100 + 60 Pathao pilot

    // Must review Rx before confirming when prescriptionAttached is true
    const failedConfirm = appReducer(orderState, {
      type: 'REVIEW_AND_CONFIRM_ORDER',
      payload: { orderId: secondOrderId, prescriptionReviewed: false },
    });
    expect(failedConfirm.lastError).toContain('prescription review');

    orderState = appReducer(orderState, {
      type: 'REVIEW_AND_CONFIRM_ORDER',
      payload: { orderId: secondOrderId, prescriptionReviewed: true },
    });
    expect(orderState.orders[0].status).toBe('review_and_stock_confirmed');

    orderState = appReducer(orderState, {
      type: 'ISSUE_ORDER_INVOICE',
      orderId: secondOrderId,
    });
    expect(orderState.lastError).toBeNull();
    expect(orderState.orders[0].status).toBe('invoice_issued');
    const invoiceNum = orderState.orders[0].invoiceNumber;
    expect(invoiceNum).toBeDefined();

    const stockAfterInvoice = getAvailableUnits(
      'shop-a',
      'var-napa-500-tab',
      orderState.batches,
      FIXED_NOW_MS
    );
    expect(stockAfterInvoice.totalNonExpiredUnits).toBe(400);
    expect(stockAfterInvoice.reservedUnits).toBe(0);
    expect(stockAfterInvoice.availableUnits).toBe(400);

    // Second ISSUE_ORDER_INVOICE call must be rejected and NOT double-deduct stock
    const doubleInvoiced = appReducer(orderState, {
      type: 'ISSUE_ORDER_INVOICE',
      orderId: secondOrderId,
    });
    expect(doubleInvoiced.lastError).not.toBeNull();
    expect(doubleInvoiced.orders[0].invoiceNumber).toBe(invoiceNum);
    expect(
      getAvailableUnits('shop-a', 'var-napa-500-tab', doubleInvoiced.batches, FIXED_NOW_MS)
        .totalNonExpiredUnits
    ).toBe(400);
  });

  it('validates checkRiderEligibility rules across shop, product, and distance', () => {
    const state = createInitialState(FIXED_NOW_MS);
    const napa = getRequiredProduct('prod-napa');
    const mixtard = getRequiredProduct('prod-mixtard');
    const sedil = getRequiredProduct('prod-sedil');
    const shopA = state.shops.find((s) => s.id === 'shop-a')!;
    const shopC = state.shops.find((s) => s.id === 'shop-c')!;
    const shopE = state.shops.find((s) => s.id === 'shop-e')!;
    const shopG = state.shops.find((s) => s.id === 'shop-g')!;

    expect(checkRiderEligibility(shopA, napa, 0.5).eligible).toBe(true);
    expect(checkRiderEligibility(shopA, napa, 4.0).eligible).toBe(false);
    expect(checkRiderEligibility(shopA, mixtard, 0.5).eligible).toBe(false);
    expect(checkRiderEligibility(shopA, sedil, 0.5).eligible).toBe(false);
    expect(checkRiderEligibility(shopC, napa, 1.8).eligible).toBe(false);
    expect(checkRiderEligibility(shopE, napa, 2.4).eligible).toBe(false);
    expect(checkRiderEligibility(shopG, napa, 1.5).eligible).toBe(false);
  });
});
