import {
  MapPin,
  Navigation,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { DHAKA_AREAS } from '../../data/shops';
import { useApp } from '../../store/AppContext';

export function TopBar() {
  const { state, dispatch } = useApp();

  const pendingOrdersCount = state.orders.filter(
    (order) =>
      order.status === 'confirmed' ||
      order.status === 'review_and_stock_confirmed' ||
      order.status === 'invoice_issued' ||
      order.status === 'dispatched'
  ).length;

  const activeOrder = state.activeOrderId
    ? state.orders.find((order) => order.id === state.activeOrderId)
    : undefined;

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <div className="brand-lockup">
          <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
          >
            <rect x="1" y="1" width="34" height="34" rx="8" fill="#133458" />
            <rect x="15" y="7" width="6" height="22" rx="1.5" fill="#FFFFFF" />
            <rect x="7" y="15" width="22" height="6" rx="1.5" fill="#FFFFFF" />
          </svg>
          <div>
            <span className="brand-wordmark">ParaPharma</span>
            <div className="text-muted" style={{ fontSize: '0.76rem' }}>
              Neighbourhood Pharmacy Search · Bangladesh
            </div>
          </div>
        </div>

        <div className="topbar-controls">
          <div className="row-wrap" style={{ gap: '6px' }}>
            <MapPin size={15} color="#133458" aria-hidden="true" />
            <select
              className="select"
              aria-label="Select Dhaka neighbourhood"
              value={state.selectedAreaId}
              onChange={(e) =>
                dispatch({ type: 'SET_AREA', areaId: e.target.value })
              }
              style={{ width: 'auto', minWidth: '148px', padding: '6px 10px' }}
            >
              {DHAKA_AREAS.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={
                state.simulatedGpsActive
                  ? 'btn btn-soft btn-sm'
                  : 'btn btn-secondary btn-sm'
              }
              aria-pressed={state.simulatedGpsActive}
              onClick={() => dispatch({ type: 'TOGGLE_SIMULATED_GPS' })}
            >
              <Navigation size={14} aria-hidden="true" />
              <span>
                {state.simulatedGpsActive ? 'GPS: Dhanmondi 27' : 'Use GPS'}
              </span>
            </button>
          </div>

          <div
            className="portal-switcher"
            role="group"
            aria-label="Switch workspace mode"
          >
            <button
              type="button"
              className={
                state.portalMode === 'storefront'
                  ? 'portal-switch-btn is-active'
                  : 'portal-switch-btn'
              }
              aria-pressed={state.portalMode === 'storefront'}
              onClick={() =>
                dispatch({ type: 'SET_PORTAL_MODE', mode: 'storefront' })
              }
            >
              <ShoppingBag size={15} aria-hidden="true" />
              <span>Customer Storefront</span>
            </button>

            <button
              type="button"
              className={
                state.portalMode === 'portal'
                  ? 'portal-switch-btn is-active'
                  : 'portal-switch-btn'
              }
              aria-pressed={state.portalMode === 'portal'}
              onClick={() =>
                dispatch({ type: 'SET_PORTAL_MODE', mode: 'portal' })
              }
            >
              <Store size={15} aria-hidden="true" />
              <span>Pharmacist Portal</span>
              {pendingOrdersCount > 0 && (
                <span
                  className="badge badge-accent"
                  aria-label={`${pendingOrdersCount} pending orders`}
                  style={{ padding: '1px 7px', fontSize: '0.72rem' }}
                >
                  {pendingOrdersCount}
                </span>
              )}
            </button>
          </div>

          {activeOrder && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() =>
                dispatch({ type: 'SET_ACTIVE_ORDER', orderId: activeOrder.id })
              }
            >
              <PackageCheck size={14} aria-hidden="true" />
              <span>Active Order: {activeOrder.orderNumber}</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => dispatch({ type: 'RESET_DEMO_STATE' })}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset Demo State</span>
          </button>
        </div>
      </div>
    </header>
  );
}
