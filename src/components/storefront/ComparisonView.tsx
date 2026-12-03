import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { getProductById, getVariantById } from '../../data/catalog';
import { getAreaById } from '../../data/shops';
import { useApp } from '../../store/AppContext';
import type { PackUnitType } from '../../types/domain';
import {
  formatBdt,
  formatDistanceKm,
  formatRelativeAge,
  formatTimestamp,
} from '../../utils/format';
import { compareShops, convertToUnits } from '../../utils/inventory';

export function ComparisonView() {
  const { state, dispatch } = useApp();

  const product = getProductById(state.selectedProductId);
  const variant = getVariantById(state.selectedVariantId);
  const area = getAreaById(state.selectedAreaId);

  if (!product || !variant) {
    return (
      <div className="card stack-md">
        <h2 className="card-title">Select a Medicine Strength &amp; Dosage Form First</h2>
        <p className="card-subtitle">
          ParaPharma compares live pharmacy inventory only after you explicitly select
          a specific strength and dosage form.
        </p>
        <div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              dispatch({ type: 'SET_STOREFRONT_VIEW', view: 'search' })
            }
          >
            <ArrowLeft size={16} />
            Back to Search &amp; Location
          </button>
        </div>
      </div>
    );
  }

  const nowMs = Math.max(Date.now(), state.referenceNowMs);
  const activeUnitType: PackUnitType = variant.supportsUnitSelection
    ? state.selectedUnitType
    : 'pack';
  const requestedUnits = convertToUnits(variant, activeUnitType, state.selectedQuantity);

  const { eligible, ineligible } = compareShops({
    area,
    product,
    variant,
    unitType: activeUnitType,
    quantity: state.selectedQuantity,
    sortMode: state.sortMode,
    freeDeliveryOnly: state.freeDeliveryOnly,
    shops: state.shops,
    batches: state.batches,
    nowMs,
  });

  const handleUnitTypeChange = (unitType: PackUnitType) => {
    dispatch({
      type: 'SET_QUANTITY',
      unitType,
      quantity: state.selectedQuantity,
    });
  };

  const handleQuantityChange = (nextQty: number) => {
    const clean = Number.isFinite(nextQty) ? Math.max(1, Math.floor(nextQty)) : 1;
    dispatch({
      type: 'SET_QUANTITY',
      unitType: activeUnitType,
      quantity: clean,
    });
  };

  return (
    <div className="stack-lg">
      {state.lastError && (
        <div className="alert alert-danger" role="alert">
          <AlertTriangle size={18} />
          <span>{state.lastError}</span>
        </div>
      )}

      {/* Comparison Header, Quantity Adjuster & Sort/Filter Toolbar */}
      <section className="compare-toolbar" aria-label="Comparison controls">
        <div className="compare-toolbar-top">
          <div className="stack-sm">
            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  dispatch({ type: 'SET_STOREFRONT_VIEW', view: 'search' })
                }
              >
                <ArrowLeft size={14} />
                Change Medicine / Area
              </button>
              <span className="badge badge-primary">
                <MapPin size={13} />
                Area: {area.name}
              </span>
              {product.requiresPrescription ? (
                <span className="badge badge-warning">Prescription Recommended</span>
              ) : (
                <span className="badge badge-success">OTC Eligible</span>
              )}
            </div>

            <div>
              <h1 className="card-title" style={{ fontSize: '1.3rem' }}>
                {variant.displayName}
              </h1>
              <p className="card-subtitle">
                {product.genericName} • {product.manufacturer} • {variant.packLabel}
              </p>
            </div>
          </div>

          {/* Quick Unit / Strip / Pack Quantity Adjuster */}
          <div className="stack-sm" style={{ alignItems: 'flex-end' }}>
            <div className="row-wrap">
              <div className="unit-segmented" role="group" aria-label="Unit type">
                <button
                  type="button"
                  className={`unit-seg-btn ${activeUnitType === 'unit' ? 'is-active' : ''}`}
                  disabled={!variant.supportsUnitSelection}
                  onClick={() => handleUnitTypeChange('unit')}
                >
                  Unit
                </button>
                <button
                  type="button"
                  className={`unit-seg-btn ${activeUnitType === 'strip' ? 'is-active' : ''}`}
                  disabled={!variant.supportsUnitSelection}
                  onClick={() => handleUnitTypeChange('strip')}
                >
                  Strip
                </button>
                <button
                  type="button"
                  className={`unit-seg-btn ${activeUnitType === 'pack' ? 'is-active' : ''}`}
                  onClick={() => handleUnitTypeChange('pack')}
                >
                  Pack
                </button>
              </div>

              <div className="qty-stepper">
                <button
                  type="button"
                  className="qty-step-btn"
                  aria-label="Decrease quantity"
                  disabled={state.selectedQuantity <= 1}
                  onClick={() => handleQuantityChange(state.selectedQuantity - 1)}
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  className="qty-input"
                  aria-label="Comparison quantity"
                  value={state.selectedQuantity}
                  onChange={(e) => handleQuantityChange(Number(e.target.value))}
                />
                <button
                  type="button"
                  className="qty-step-btn"
                  aria-label="Increase quantity"
                  onClick={() => handleQuantityChange(state.selectedQuantity + 1)}
                >
                  +
                </button>
              </div>
            </div>

            <span className="conversion-pill">
              Requesting: {state.selectedQuantity} {activeUnitType}(s) ={' '}
              {requestedUnits} {variant.unitLabel}
              {requestedUnits === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        <div className="compare-controls-row">
          <div className="row-wrap">
            <span className="field-label">Sort pharmacies by:</span>
            <div className="sort-pill-group" role="group" aria-label="Sort pharmacies">
              <button
                type="button"
                className={`sort-pill-btn ${
                  state.sortMode === 'nearest' ? 'is-active' : ''
                }`}
                onClick={() =>
                  dispatch({ type: 'SET_SORT_MODE', sortMode: 'nearest' })
                }
              >
                Nearest first
              </button>
              <button
                type="button"
                className={`sort-pill-btn ${
                  state.sortMode === 'lowest_total' ? 'is-active' : ''
                }`}
                onClick={() =>
                  dispatch({ type: 'SET_SORT_MODE', sortMode: 'lowest_total' })
                }
              >
                Lowest delivered total
              </button>
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={state.freeDeliveryOnly}
              onChange={(e) =>
                dispatch({
                  type: 'TOGGLE_FREE_DELIVERY_ONLY',
                  value: e.target.checked,
                })
              }
            />
            <span>Free delivery only</span>
          </label>
        </div>
      </section>

      {/* Eligible Shops List */}
      <section className="stack-md" aria-label="Eligible pharmacy listings">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <h2 className="card-title">
            Eligible Verified Pharmacies ({eligible.length})
          </h2>
          <span className="field-hint">
            Sorted by{' '}
            {state.sortMode === 'nearest'
              ? 'nearest distance'
              : 'lowest delivered total'}
          </span>
        </div>

        {eligible.length === 0 ? (
          <div className="card stack-sm">
            <h3 className="card-title">No eligible pharmacies match your current filters</h3>
            <p className="card-subtitle">
              Try reducing the requested quantity, disabling &ldquo;Free delivery only&rdquo;,
              or switching to another Dhaka neighbourhood.
            </p>
          </div>
        ) : (
          <div className="shop-comparison-list">
            {eligible.map((entry, idx) => {
              const { shop } = entry;
              const ageLabel = formatRelativeAge(shop.lastStockUpdateAt, nowMs);
              const updatedLabel = formatTimestamp(shop.lastStockUpdateAt);

              return (
                <article
                  key={shop.id}
                  data-testid={`eligible-shop-${shop.id}`}
                  className={`shop-compare-card ${entry.isStale ? 'is-stale' : ''}`}
                >
                  {/* Left: Shop Details, Stock, Expiry & Freshness */}
                  <div className="shop-compare-info">
                    <div className="shop-name-row">
                      <span className="badge badge-muted">#{idx + 1}</span>
                      <h3 className="shop-name">{shop.name}</h3>
                      <span className="badge badge-success">
                        <ShieldCheck size={13} />
                        Verified
                      </span>
                      <span className="badge badge-primary">
                        {formatDistanceKm(entry.distanceKm)}
                      </span>
                      <span className="badge badge-success">Open ({shop.openingHours})</span>
                      {shop.freeDelivery && entry.deliveryInRadius && (
                        <span className="badge badge-success">
                          <Truck size={13} />
                          Free Delivery
                        </span>
                      )}
                      {entry.isStale && (
                        <span className="badge badge-warning">
                          <AlertTriangle size={13} />
                          Stale listing — Reconfirmation needed
                        </span>
                      )}
                    </div>

                    <div className="text-muted" style={{ fontSize: '0.86rem' }}>
                      {shop.areaName} • {shop.address}
                    </div>

                    <div className="shop-facts-grid">
                      <div className="shop-fact">
                        <span className="shop-fact-label">Available Unreserved Stock</span>
                        <span>
                          <strong>
                            {entry.availableUnits} {variant.unitLabel}
                            {entry.availableUnits === 1 ? '' : 's'}
                          </strong>
                          {entry.expiredUnitsExcluded > 0 && (
                            <span className="text-muted">
                              {' '}
                              ({entry.expiredUnitsExcluded} expired excluded)
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="shop-fact">
                        <span className="shop-fact-label">Earliest Valid Batch Expiry</span>
                        <span className="mono">
                          {entry.earliestValidExpiry ?? 'N/A'} (UTC)
                        </span>
                      </div>

                      <div className="shop-fact">
                        <span className="shop-fact-label">Last Stock Update</span>
                        <span>
                          <Clock
                            size={13}
                            style={{ verticalAlign: 'middle', marginRight: 4 }}
                          />
                          {updatedLabel} ({ageLabel})
                        </span>
                      </div>

                      <div className="shop-fact">
                        <span className="shop-fact-label">Fulfillment Options</span>
                        <span>
                          {[
                            shop.supportsPickup ? 'Pickup' : null,
                            shop.supportsShopDelivery && entry.deliveryInRadius
                              ? 'Shop Delivery'
                              : null,
                            entry.riderEligible ? 'Pathao Pilot' : null,
                          ]
                            .filter(Boolean)
                            .join(' • ') || 'Pickup only'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Price Breakdown & CTA */}
                  <div className="shop-price-box">
                    <div className="price-line">
                      <span>
                        Item subtotal ({state.selectedQuantity} {activeUnitType})
                      </span>
                      <strong>{formatBdt(entry.itemSubtotalBdt)}</strong>
                    </div>
                    <div className="price-line">
                      <span>Effective price / {variant.unitLabel}</span>
                      <span>{formatBdt(entry.effectiveUnitPriceBdt)}</span>
                    </div>
                    <div className="price-line">
                      <span>Delivery fee</span>
                      <strong>
                        {!entry.deliveryInRadius
                          ? 'Pickup Only (Out of radius)'
                          : entry.deliveryFeeBdt === 0
                            ? 'Free Delivery'
                            : formatBdt(entry.deliveryFeeBdt)}
                      </strong>
                    </div>

                    <div className="price-line-total">
                      <span>Payable Total</span>
                      <span className="payable-total-amount">
                        {formatBdt(entry.payableTotalBdt)}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() =>
                        dispatch({ type: 'START_CHECKOUT', shopId: shop.id })
                      }
                    >
                      <PackageCheck size={16} />
                      Reserve &amp; Checkout
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Excluded / Unavailable Nearby Shops */}
      {ineligible.length > 0 && (
        <section
          className="ineligible-section"
          aria-label="Excluded or unavailable nearby pharmacies"
        >
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <div className="row-wrap">
              <Store size={18} color="var(--color-ink-muted)" />
              <h2 className="card-title">
                Excluded / Unavailable Nearby Shops ({ineligible.length})
              </h2>
            </div>
            <span className="field-hint">
              Automatically filtered for verification, opening hours, expiry, stock, or
              service radius
            </span>
          </div>

          <div className="ineligible-list">
            {ineligible.map((item) => (
              <div
                key={item.shop.id}
                data-testid={`ineligible-shop-${item.shop.id}`}
                className="ineligible-card"
              >
                <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                  <strong>{item.shop.name}</strong>
                  <span className="badge badge-muted">
                    {formatDistanceKm(item.distanceKm)}
                  </span>
                </div>
                <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                  {item.shop.areaName} • Hours: {item.shop.openingHours}
                </div>
                <div className="row-wrap">
                  <span className="badge badge-danger">{item.reason}</span>
                  {item.isStale && (
                    <span className="badge badge-warning">Stale listing</span>
                  )}
                </div>
                <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                  Non-expired unreserved: {item.availableUnits} {variant.unitLabel}(s)
                  {item.expiredUnitsExcluded > 0
                    ? ` • ${item.expiredUnitsExcluded} expired units excluded`
                    : ''}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Helpful Demo Reminder */}
      <div className="alert alert-info">
        <CheckCircle2 size={18} />
        <span>
          <strong>Live Shared Stock:</strong> Every counter invoice or stock update in
          the Pharmacist Portal updates these results immediately.
        </span>
      </div>
    </div>
  );
}
