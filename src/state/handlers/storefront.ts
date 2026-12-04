import { getProductById, getVariantById } from '../../data/catalog';
import { isExcludedProduct } from '../../domain/rules';
import type { AppState, StorefrontAction } from '../types';
import { fail, normalizeQuantity, normalizeUnitType, ok } from './shared';

export function storefrontReducer(state: AppState, action: StorefrontAction): AppState {
  switch (action.type) {
    case 'SET_AREA':
      return ok(state, { selectedAreaId: action.areaId, simulatedGpsActive: false });

    case 'TOGGLE_SIMULATED_GPS': {
      const enabled = action.enabled ?? !state.simulatedGpsActive;
      return ok(state, {
        simulatedGpsActive: enabled,
        selectedAreaId: enabled ? 'area-dhanmondi' : state.selectedAreaId,
      });
    }

    case 'SET_SEARCH_QUERY':
      return ok(state, { searchQuery: action.query });

    case 'SELECT_PRODUCT_VARIANT': {
      const product = getProductById(action.productId);
      const variant = getVariantById(action.variantId);
      if (!product || !variant || variant.productId !== product.id) {
        return fail(state, 'Selected product variant was not found in the catalog.');
      }
      if (isExcludedProduct(product)) {
        return fail(
          state,
          product.exclusionReason ||
            'Cold-chain and controlled medicines are excluded from ParaPharma MVP.'
        );
      }
      return ok(state, {
        selectedProductId: product.id,
        selectedVariantId: variant.id,
        selectedUnitType: normalizeUnitType(
          action.unitType ?? state.selectedUnitType,
          variant.supportsUnitSelection
        ),
        selectedQuantity: normalizeQuantity(action.quantity, state.selectedQuantity),
        selectedShopIdForCheckout: null,
        storefrontView: 'compare',
      });
    }

    case 'SET_QUANTITY': {
      const variant = getVariantById(state.selectedVariantId);
      return ok(state, {
        selectedUnitType: variant
          ? normalizeUnitType(action.unitType, variant.supportsUnitSelection)
          : action.unitType,
        selectedQuantity: normalizeQuantity(action.quantity, 1),
      });
    }

    case 'SET_SORT_MODE':
      return ok(state, { sortMode: action.sortMode });

    case 'TOGGLE_FREE_DELIVERY_ONLY':
      return ok(state, { freeDeliveryOnly: action.value ?? !state.freeDeliveryOnly });

    case 'START_CHECKOUT': {
      const product = getProductById(state.selectedProductId);
      const variant = getVariantById(state.selectedVariantId);
      const shop = state.shops.find((s) => s.id === action.shopId);
      if (!product || !variant) {
        return fail(state, 'Select a specific medicine strength and dosage form first.');
      }
      if (isExcludedProduct(product)) {
        return fail(
          state,
          product.exclusionReason ||
            'Cold-chain and controlled products cannot be reserved online.'
        );
      }
      if (!shop || !shop.verified || !shop.isOpen) {
        return fail(state, 'Selected pharmacy is unavailable for checkout.');
      }
      return ok(state, { selectedShopIdForCheckout: shop.id, storefrontView: 'checkout' });
    }

    case 'SET_ACTIVE_ORDER':
      return ok(state, {
        activeOrderId: action.orderId,
        storefrontView: 'tracking',
        portalMode: 'storefront',
      });
  }
}
