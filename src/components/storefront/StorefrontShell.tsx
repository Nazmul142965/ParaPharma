import '../../styles/storefront.css';
import { Check } from 'lucide-react';
import { getVariantById } from '../../data/catalog';
import { getAreaById } from '../../data/shops';
import { useApp } from '../../store/AppContext';
import type { StorefrontView } from '../../types/domain';
import { CheckoutView } from './CheckoutView';
import { ComparisonView } from './ComparisonView';
import { OrderTrackingView } from './OrderTrackingView';
import { SearchView } from './SearchView';

export function StorefrontShell() {
  const { state, dispatch } = useApp();

  const area = getAreaById(state.selectedAreaId);
  const selectedVariant = getVariantById(state.selectedVariantId);
  const selectedShop = state.shops.find(
    (s) => s.id === state.selectedShopIdForCheckout
  );
  const activeOrder =
    state.orders.find((o) => o.id === state.activeOrderId) ?? state.orders[0];

  const steps: Array<{
    id: StorefrontView;
    number: number;
    label: string;
    sub: string;
    disabled: boolean;
    done: boolean;
  }> = [
    {
      id: 'search',
      number: 1,
      label: '1. Location & Search',
      sub: selectedVariant ? selectedVariant.displayName : area.name,
      disabled: false,
      done: Boolean(selectedVariant && state.storefrontView !== 'search'),
    },
    {
      id: 'compare',
      number: 2,
      label: '2. Compare Shops',
      sub: selectedVariant
        ? `${state.selectedQuantity} ${state.selectedUnitType}(s)`
        : 'Select strength first',
      disabled: !selectedVariant,
      done: Boolean(
        selectedShop &&
          (state.storefrontView === 'checkout' ||
            state.storefrontView === 'tracking')
      ),
    },
    {
      id: 'checkout',
      number: 3,
      label: '3. Checkout & Reserve',
      sub: selectedShop ? selectedShop.name : 'Choose a pharmacy',
      disabled: !selectedVariant || !selectedShop,
      done: Boolean(activeOrder && state.storefrontView === 'tracking'),
    },
    {
      id: 'tracking',
      number: 4,
      label: '4. Order Tracking',
      sub: activeOrder ? activeOrder.orderNumber : 'No active order',
      disabled: state.orders.length === 0 && state.storefrontView !== 'tracking',
      done: Boolean(activeOrder?.status === 'completed'),
    },
  ];

  return (
    <div className="storefront-shell">
      <nav className="stepper-bar" aria-label="Customer storefront steps">
        {steps.map((step) => {
          const isActive = state.storefrontView === step.id;
          return (
            <button
              key={step.id}
              type="button"
              className={`step-btn ${isActive ? 'is-active' : ''} ${
                !isActive && step.done ? 'is-done' : ''
              }`}
              disabled={step.disabled}
              aria-current={isActive ? 'step' : undefined}
              onClick={() =>
                dispatch({ type: 'SET_STOREFRONT_VIEW', view: step.id })
              }
            >
              <span className="step-num">
                {!isActive && step.done ? <Check size={14} /> : step.number}
              </span>
              <span className="step-text">
                <span className="step-label">{step.label}</span>
                <span className="step-sub">{step.sub}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {state.storefrontView === 'search' && <SearchView />}
      {state.storefrontView === 'compare' && <ComparisonView />}
      {state.storefrontView === 'checkout' && <CheckoutView />}
      {state.storefrontView === 'tracking' && <OrderTrackingView />}
    </div>
  );
}
