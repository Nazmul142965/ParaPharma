import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  ClipboardList,
  Package,
  ShieldAlert,
  Store,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import '../../styles/portal.css';
import { formatRelativeAge } from '../../utils/format';
import { isListingStale } from '../../utils/inventory';
import { InventoryCounterPanel } from './InventoryCounterPanel';
import { OrderQueuePanel } from './OrderQueuePanel';
import { ShopProfilePanel } from './ShopProfilePanel';

export function PortalShell() {
  const { state, dispatch } = useApp();
  const nowMs = Math.max(Date.now(), state.referenceNowMs);

  const activeShop =
    state.shops.find((s) => s.id === state.activePortalShopId) ?? state.shops[0];

  const activeShopPendingOrders = state.orders.filter(
    (o) =>
      o.shopId === activeShop.id &&
      o.status !== 'completed' &&
      o.status !== 'declined'
  ).length;

  const activeShopStale = isListingStale(activeShop.lastStockUpdateAt, nowMs);

  return (
    <div className="portal-shell">
      {/* Portal Header & Shop Selector Bar */}
      <section className="portal-header-card" aria-label="Pharmacy Portal Header">
        <div className="portal-header-top">
          <div>
            <div className="portal-eyebrow">
              <Store size={14} />
              Pharmacy Owner &amp; Pharmacist Portal
            </div>
            <h1 className="portal-title">{activeShop.name}</h1>
            <p className="portal-subtitle">
              {activeShop.address} &bull; Hours: {activeShop.openingHours} &bull;
              Stock updated {formatRelativeAge(activeShop.lastStockUpdateAt, nowMs)}
            </p>
          </div>

          <div className="row-wrap">
            {activeShop.verified ? (
              <span className="badge badge-success">
                <BadgeCheck size={14} />
                Verified ({activeShop.licenseNumber})
              </span>
            ) : (
              <span className="badge badge-danger">
                <ShieldAlert size={14} />
                {activeShop.verificationStatus === 'pending_review'
                  ? 'Pending Verification'
                  : 'Unverified'}
              </span>
            )}

            <span
              className={
                activeShop.isOpen ? 'badge badge-primary' : 'badge badge-muted'
              }
            >
              {activeShop.isOpen ? 'Open' : 'Closed'}
            </span>

            {activeShopStale && (
              <span className="badge badge-warning">
                <AlertTriangle size={14} />
                Stale Stock
              </span>
            )}
          </div>
        </div>

        {/* Shop Selector Bar */}
        <div className="shop-selector-section">
          <div className="shop-selector-label">
            <span>Switch Active Pharmacy Workspace</span>
            <span>
              Changes sync live with Customer Storefront comparison results
            </span>
          </div>

          <div
            className="shop-selector-grid"
            role="group"
            aria-label="Select pharmacy workspace"
          >
            {state.shops.map((shop) => {
              const isSelected = shop.id === activeShop.id;
              const pendingCount = state.orders.filter(
                (o) =>
                  o.shopId === shop.id &&
                  o.status !== 'completed' &&
                  o.status !== 'declined'
              ).length;
              const stale = isListingStale(shop.lastStockUpdateAt, nowMs);

              return (
                <button
                  key={shop.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={
                    isSelected
                      ? 'shop-selector-btn is-active'
                      : 'shop-selector-btn'
                  }
                  onClick={() =>
                    dispatch({ type: 'SET_ACTIVE_PORTAL_SHOP', shopId: shop.id })
                  }
                >
                  <div>
                    <div className="shop-selector-name">{shop.name}</div>
                    <div className="shop-selector-area">{shop.areaName}</div>
                  </div>
                  <div className="shop-selector-badges">
                    {pendingCount > 0 && (
                      <span className="badge badge-accent">
                        Pending Orders ({pendingCount})
                      </span>
                    )}
                    {stale && (
                      <span className="badge badge-warning">Stale Stock</span>
                    )}
                    {!shop.verified && (
                      <span className="badge badge-danger">
                        {shop.verificationStatus === 'pending_review'
                          ? 'Pending Review'
                          : 'Unverified'}
                      </span>
                    )}
                    {!shop.isOpen && (
                      <span className="badge badge-muted">Closed</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Portal Sub-Tabs */}
      <nav className="portal-tabs" aria-label="Pharmacist portal sections">
        <button
          type="button"
          className={
            state.portalTab === 'orders'
              ? 'portal-tab-btn is-active'
              : 'portal-tab-btn'
          }
          onClick={() => dispatch({ type: 'SET_PORTAL_TAB', tab: 'orders' })}
        >
          <ClipboardList size={16} />
          <span>Incoming Orders</span>
          <span className="portal-tab-count">{activeShopPendingOrders}</span>
        </button>

        <button
          type="button"
          className={
            state.portalTab === 'inventory'
              ? 'portal-tab-btn is-active'
              : 'portal-tab-btn'
          }
          onClick={() => dispatch({ type: 'SET_PORTAL_TAB', tab: 'inventory' })}
        >
          <Package size={16} />
          <span>Inventory &amp; Counter Invoicing</span>
          {activeShopStale && (
            <span className="badge badge-warning">Stale</span>
          )}
        </button>

        <button
          type="button"
          className={
            state.portalTab === 'profile'
              ? 'portal-tab-btn is-active'
              : 'portal-tab-btn'
          }
          onClick={() => dispatch({ type: 'SET_PORTAL_TAB', tab: 'profile' })}
        >
          <Building2 size={16} />
          <span>Shop Profile &amp; Verification</span>
          {!activeShop.verified && (
            <span className="badge badge-danger">Unverified</span>
          )}
        </button>
      </nav>

      {/* Active Panel */}
      {state.portalTab === 'orders' && <OrderQueuePanel />}
      {state.portalTab === 'inventory' && <InventoryCounterPanel />}
      {state.portalTab === 'profile' && <ShopProfilePanel />}
    </div>
  );
}
