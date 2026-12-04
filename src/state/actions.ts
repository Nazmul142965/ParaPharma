import { useMemo } from 'react';
import type { PackUnitType, SortMode } from '../domain/models';
import { useApp } from './AppContext';
import type {
  DeclineOrderPayload,
  IssueCounterInvoicePayload,
  PlaceOrderPayload,
  PlacePurchaseOrderPayload,
  PortalMode,
  PortalTab,
  ReceiveStockBatchPayload,
  ReviewOrderPayload,
  SetVerificationStatusPayload,
  StorefrontView,
  SubmitVerificationPayload,
  UpdateShopProfilePayload,
} from './types';

/**
 * Typed command API for UI components.
 * Components call `actions.placeOrder(...)` instead of building action objects,
 * so screens can be redesigned without touching state logic.
 */
export function useAppActions() {
  const { dispatch } = useApp();
  return useMemo(
    () => ({
      // navigation
      setPortalMode: (mode: PortalMode) => dispatch({ type: 'SET_PORTAL_MODE', mode }),
      setStorefrontView: (view: StorefrontView) => dispatch({ type: 'SET_STOREFRONT_VIEW', view }),
      setPortalTab: (tab: PortalTab) => dispatch({ type: 'SET_PORTAL_TAB', tab }),
      setActivePortalShop: (shopId: string) => dispatch({ type: 'SET_ACTIVE_PORTAL_SHOP', shopId }),
      clearError: () => dispatch({ type: 'CLEAR_ERROR' }),
      resetDemo: () => dispatch({ type: 'RESET_DEMO_STATE' }),
      // storefront
      setArea: (areaId: string) => dispatch({ type: 'SET_AREA', areaId }),
      toggleGps: (enabled?: boolean) => dispatch({ type: 'TOGGLE_SIMULATED_GPS', enabled }),
      setSearchQuery: (query: string) => dispatch({ type: 'SET_SEARCH_QUERY', query }),
      selectVariant: (
        productId: string,
        variantId: string,
        unitType?: PackUnitType,
        quantity?: number
      ) => dispatch({ type: 'SELECT_PRODUCT_VARIANT', productId, variantId, unitType, quantity }),
      setQuantity: (unitType: PackUnitType, quantity: number) =>
        dispatch({ type: 'SET_QUANTITY', unitType, quantity }),
      setSortMode: (sortMode: SortMode) => dispatch({ type: 'SET_SORT_MODE', sortMode }),
      toggleFreeDeliveryOnly: (value?: boolean) =>
        dispatch({ type: 'TOGGLE_FREE_DELIVERY_ONLY', value }),
      startCheckout: (shopId: string) => dispatch({ type: 'START_CHECKOUT', shopId }),
      openOrder: (orderId: string) => dispatch({ type: 'SET_ACTIVE_ORDER', orderId }),
      // orders
      placeOrder: (payload: PlaceOrderPayload) => dispatch({ type: 'PLACE_ONLINE_ORDER', payload }),
      reviewOrder: (payload: ReviewOrderPayload) =>
        dispatch({ type: 'REVIEW_AND_CONFIRM_ORDER', payload }),
      invoiceOrder: (orderId: string) => dispatch({ type: 'ISSUE_ORDER_INVOICE', orderId }),
      dispatchOrder: (orderId: string) => dispatch({ type: 'DISPATCH_ORDER', orderId }),
      completeOrder: (orderId: string) => dispatch({ type: 'COMPLETE_ORDER', orderId }),
      declineOrder: (payload: DeclineOrderPayload) => dispatch({ type: 'DECLINE_ORDER', payload }),
      // shops
      submitVerification: (payload: SubmitVerificationPayload) =>
        dispatch({ type: 'SUBMIT_SHOP_VERIFICATION', payload }),
      setVerificationStatus: (payload: SetVerificationStatusPayload) =>
        dispatch({ type: 'SET_SHOP_VERIFICATION_STATUS', payload }),
      updateShopProfile: (payload: UpdateShopProfilePayload) =>
        dispatch({ type: 'UPDATE_SHOP_PROFILE', payload }),
      // procurement
      placePurchaseOrder: (payload: PlacePurchaseOrderPayload) => dispatch({ type: 'PLACE_PURCHASE_ORDER', payload }),
      markPurchaseDelivered: (poId: string) => dispatch({ type: 'MARK_PURCHASE_DELIVERED', poId }),
      // inventory
      receiveStockBatch: (payload: ReceiveStockBatchPayload) =>
        dispatch({ type: 'RECEIVE_STOCK_BATCH', payload }),
      reconfirmStock: (shopId: string) => dispatch({ type: 'RECONFIRM_SHOP_STOCK', shopId }),
      issueCounterInvoice: (payload: IssueCounterInvoicePayload) =>
        dispatch({ type: 'ISSUE_COUNTER_INVOICE', payload }),
    }),
    [dispatch]
  );
}

export type AppActions = ReturnType<typeof useAppActions>;
