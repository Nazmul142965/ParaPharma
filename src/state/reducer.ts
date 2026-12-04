import { inventoryReducer } from './handlers/inventory';
import { navigationReducer } from './handlers/navigation';
import { ordersReducer } from './handlers/orders';
import { procurementReducer } from './handlers/procurement';
import { shopsReducer } from './handlers/shops';
import { storefrontReducer } from './handlers/storefront';
import type {
  AppAction,
  AppState,
  InventoryAction,
  NavigationAction,
  OrderAction,
  ProcurementAction,
  ShopAction,
  StorefrontAction,
} from './types';

export { createInitialState } from './initialState';

/** Root reducer: routes each action to the handler that owns it. */
export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_PORTAL_MODE':
    case 'SET_STOREFRONT_VIEW':
    case 'SET_PORTAL_TAB':
    case 'SET_ACTIVE_PORTAL_SHOP':
    case 'CLEAR_ERROR':
    case 'RESET_DEMO_STATE':
      return navigationReducer(state, action as NavigationAction);

    case 'SET_AREA':
    case 'TOGGLE_SIMULATED_GPS':
    case 'SET_SEARCH_QUERY':
    case 'SELECT_PRODUCT_VARIANT':
    case 'SET_QUANTITY':
    case 'SET_SORT_MODE':
    case 'TOGGLE_FREE_DELIVERY_ONLY':
    case 'START_CHECKOUT':
    case 'SET_ACTIVE_ORDER':
      return storefrontReducer(state, action as StorefrontAction);

    case 'PLACE_ONLINE_ORDER':
    case 'REVIEW_AND_CONFIRM_ORDER':
    case 'ISSUE_ORDER_INVOICE':
    case 'DISPATCH_ORDER':
    case 'COMPLETE_ORDER':
    case 'DECLINE_ORDER':
      return ordersReducer(state, action as OrderAction);

    case 'SUBMIT_SHOP_VERIFICATION':
    case 'SET_SHOP_VERIFICATION_STATUS':
    case 'UPDATE_SHOP_PROFILE':
      return shopsReducer(state, action as ShopAction);

    case 'PLACE_PURCHASE_ORDER':
    case 'MARK_PURCHASE_DELIVERED':
      return procurementReducer(state, action as ProcurementAction);

    case 'RECEIVE_STOCK_BATCH':
    case 'RECONFIRM_SHOP_STOCK':
    case 'ISSUE_COUNTER_INVOICE':
      return inventoryReducer(state, action as InventoryAction);
  }
}
