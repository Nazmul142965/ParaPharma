import { createInitialState } from '../initialState';
import type { AppState, NavigationAction } from '../types';
import { ok } from './shared';

export function navigationReducer(state: AppState, action: NavigationAction): AppState {
  switch (action.type) {
    case 'SET_PORTAL_MODE':
      return ok(state, { portalMode: action.mode });
    case 'SET_STOREFRONT_VIEW':
      return ok(state, { storefrontView: action.view });
    case 'SET_PORTAL_TAB':
      return ok(state, { portalTab: action.tab });
    case 'SET_ACTIVE_PORTAL_SHOP':
      return ok(state, { activePortalShopId: action.shopId });
    case 'CLEAR_ERROR':
      return ok(state, {});
    case 'RESET_DEMO_STATE':
      return createInitialState(Date.now());
  }
}
