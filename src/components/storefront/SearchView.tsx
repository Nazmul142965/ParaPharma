import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  MapPin,
  Navigation,
  Package,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  getProductById,
  getVariantById,
  PRODUCTS,
  PRODUCT_VARIANTS,
} from '../../data/catalog';
import { DHAKA_AREAS, getAreaById } from '../../data/shops';
import { useApp } from '../../store/AppContext';
import type { PackUnitType, ProductVariant } from '../../types/domain';
import { convertToUnits } from '../../utils/inventory';
import { searchCatalog } from '../../utils/search';

const DEMO_CHIPS: Array<{ label: string; query: string; isPolicy?: boolean }> = [
  { label: 'নাপা / Napa', query: 'নাপা' },
  { label: 'সেকলো / Seclo', query: 'সেকলো' },
  { label: 'pyarasitamol', query: 'pyarasitamol' },
  { label: 'Azithrocin', query: 'Azithrocin' },
  { label: 'Insulin (Cold-chain)', query: 'Insulin', isPolicy: true },
  { label: 'Sedil (Controlled)', query: 'Sedil', isPolicy: true },
];

function formatUnitConversion(
  variant: ProductVariant,
  unitType: PackUnitType,
  quantity: number
): string {
  const totalUnits = convertToUnits(variant, unitType, quantity);
  const pluralUnit = totalUnits === 1 ? variant.unitLabel : `${variant.unitLabel}s`;
  if (!variant.supportsUnitSelection) {
    return `${quantity} ${quantity === 1 ? 'Pack' : 'Packs'} = ${totalUnits} ${pluralUnit}`;
  }
  const baseLine = `1 Pack = ${variant.stripsPerPack} Strips = ${variant.unitsPerPack} ${variant.unitLabel}s`;
  if (unitType === 'pack') {
    return `${baseLine} • Selected: ${quantity} Pack(s) (${totalUnits} ${pluralUnit})`;
  }
  if (unitType === 'strip') {
    return `${baseLine} • Selected: ${quantity} Strip(s) (${totalUnits} ${pluralUnit})`;
  }
  return `${baseLine} • Selected: ${totalUnits} ${pluralUnit}`;
}

export function SearchView() {
  const { state, dispatch } = useApp();

  const currentArea = getAreaById(state.selectedAreaId);
  const selectedProduct = getProductById(state.selectedProductId);
  const selectedVariant = getVariantById(state.selectedVariantId);

  const { eligibleMatches, excludedMatches } = searchCatalog(
    state.searchQuery,
    PRODUCTS,
    PRODUCT_VARIANTS
  );

  const canSelectUnit = selectedVariant ? selectedVariant.supportsUnitSelection : true;
  const activeUnitType: PackUnitType =
    !canSelectUnit && state.selectedUnitType !== 'pack'
      ? 'pack'
      : state.selectedUnitType;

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
      {/* Hero Location + Multilingual Search */}
      <section className="search-hero" aria-label="Medicine search and Dhaka area selector">
        <div className="search-hero-head">
          <div>
            <h1 className="search-hero-title">
              Find Verified Neighbourhood Medicines in Dhaka
            </h1>
            <p className="search-hero-subtitle">
              Search in English, Bangla (বাংলা), or transliterated spelling. Select your
              exact strength &amp; dosage form to compare live invoice-synced stock across
              nearby pharmacies.
            </p>
          </div>
          <span className="badge badge-primary">
            <MapPin size={14} />
            Active Area: {currentArea.name}
          </span>
        </div>

        {/* Area & Simulated GPS Selector */}
        <div className="area-bar">
          <div className="area-field">
            <label htmlFor="storefront-area-select" className="area-field-label">
              Customer Neighbourhood / Area
            </label>
            <select
              id="storefront-area-select"
              className="select"
              value={state.selectedAreaId}
              onChange={(e) =>
                dispatch({ type: 'SET_AREA', areaId: e.target.value })
              }
            >
              {DHAKA_AREAS.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className={`gps-toggle-btn ${state.simulatedGpsActive ? 'is-active' : ''}`}
            aria-pressed={state.simulatedGpsActive}
            onClick={() => dispatch({ type: 'TOGGLE_SIMULATED_GPS' })}
          >
            <Navigation size={15} />
            {state.simulatedGpsActive
              ? 'Simulated GPS Active (Dhanmondi 27)'
              : 'Use Simulated GPS (Dhanmondi 27)'}
          </button>
        </div>

        {/* Search Input & Demo Chips */}
        <div className="search-input-panel">
          <label htmlFor="medicine-search-input" className="field-label">
            Search Medicine (Brand, Generic, Bangla, or Transliteration)
          </label>
          <div className="search-input-row">
            <div className="search-input-wrap">
              <Search size={18} className="search-input-icon" />
              <input
                id="medicine-search-input"
                type="text"
                className="search-input-field"
                value={state.searchQuery}
                placeholder="Try 'Napa', 'নাপা', 'pyarasitamol', 'সেকলো', 'napa 500', 'Azithrocin'..."
                onChange={(e) =>
                  dispatch({ type: 'SET_SEARCH_QUERY', query: e.target.value })
                }
              />
              {state.searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() =>
                    dispatch({ type: 'SET_SEARCH_QUERY', query: '' })
                  }
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="demo-chips-row">
            <span className="demo-chips-label">Quick demo queries:</span>
            {DEMO_CHIPS.map((chip) => {
              const isActive =
                state.searchQuery.trim().toLowerCase() === chip.query.toLowerCase();
              return (
                <button
                  key={chip.label}
                  type="button"
                  className={`demo-chip ${chip.isPolicy ? 'is-policy' : ''} ${
                    isActive ? 'is-active' : ''
                  }`}
                  onClick={() =>
                    dispatch({ type: 'SET_SEARCH_QUERY', query: chip.query })
                  }
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Unit / Strip / Pack Quantity Selector + Compare CTA */}
      <section className="quantity-config-card" aria-label="Unit and quantity configuration">
        <div className="stack-sm">
          <div className="row-wrap">
            <Package size={18} color="var(--color-primary)" />
            <strong>Quantity &amp; Pack Mode</strong>
            {selectedVariant ? (
              <span className="badge badge-primary">
                Selected: {selectedVariant.displayName}
              </span>
            ) : (
              <span className="badge badge-muted">
                No strength selected yet — pick a variant card below
              </span>
            )}
          </div>

          <div className="row-wrap">
            <div className="unit-segmented" role="group" aria-label="Pack unit type">
              <button
                type="button"
                className={`unit-seg-btn ${activeUnitType === 'unit' ? 'is-active' : ''}`}
                disabled={!canSelectUnit}
                onClick={() => handleUnitTypeChange('unit')}
              >
                Single Unit
              </button>
              <button
                type="button"
                className={`unit-seg-btn ${activeUnitType === 'strip' ? 'is-active' : ''}`}
                disabled={!canSelectUnit}
                onClick={() => handleUnitTypeChange('strip')}
              >
                Strip
              </button>
              <button
                type="button"
                className={`unit-seg-btn ${activeUnitType === 'pack' ? 'is-active' : ''}`}
                onClick={() => handleUnitTypeChange('pack')}
              >
                Pack / Box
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
                aria-label="Quantity"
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

            {selectedVariant ? (
              <span className="conversion-pill">
                {formatUnitConversion(
                  selectedVariant,
                  activeUnitType,
                  state.selectedQuantity
                )}
              </span>
            ) : (
              <span className="field-hint">
                Configure unit/strip/pack before or after choosing a specific strength.
              </span>
            )}
          </div>
        </div>

        <div className="row-wrap">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!selectedVariant || !selectedProduct}
            onClick={() =>
              dispatch({ type: 'SET_STOREFRONT_VIEW', view: 'compare' })
            }
          >
            Compare Nearby Shops
            <ArrowRight size={16} />
          </button>
        </div>
      </section>

      {/* Excluded Cold-Chain & Controlled Products Notice */}
      {excludedMatches.length > 0 && (
        <section
          className="excluded-policy-panel"
          role="alert"
          aria-label="Excluded cold-chain and controlled products policy notice"
        >
          <div className="excluded-policy-header">
            <Ban size={20} />
            <span>
              Excluded from ParaPharma MVP Catalog &amp; Online Checkout (Safety Policy)
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#7f1d1d' }}>
            Cold-chain medicines (requiring 2°C–8°C refrigeration) and controlled
            psychotropic substances are strictly excluded from online comparison,
            stock reservation, and rider delivery in the ParaPharma MVP.
          </p>
          {excludedMatches.map(({ product, matchReason }) => (
            <div key={product.id} className="excluded-product-row">
              <div className="row-wrap">
                <strong>
                  {product.brandName} ({product.genericName})
                </strong>
                <span className="badge badge-danger">
                  {product.eligibility === 'excluded_cold_chain'
                    ? 'Excluded: Cold-Chain (2°C–8°C)'
                    : 'Excluded: Controlled Medicine'}
                </span>
              </div>
              <span style={{ fontSize: '0.86rem', color: '#991b1b' }}>
                {matchReason}
              </span>
            </div>
          ))}
        </section>
      )}

      {/* Clinical Disambiguation Rule Notice */}
      <div className="safety-notice-row">
        <div className="safety-logo-card" aria-hidden="true">
          <ShieldAlert size={24} color="#ffffff" />
        </div>
        <div className="safety-banner">
          <span>
            <strong>Clinical Safety Rule:</strong> ParaPharma never guesses a strength or
            auto-substitutes a medicine. Always pick the exact strength and dosage form
            from your prescription or requirement below.
          </span>
        </div>
      </div>

      {/* Eligible Product & Explicit Variant Selection Results */}
      {eligibleMatches.length === 0 && excludedMatches.length === 0 && (
        <div className="card">
          <h2 className="card-title">No matching medicines found</h2>
          <p className="card-subtitle">
            No catalog entries matched &ldquo;{state.searchQuery}&rdquo;. Try searching
            by brand name, generic name, Bangla script (e.g., নাপা, সেকলো), or clear
            the search box to browse all eligible medicines.
          </p>
        </div>
      )}

      {eligibleMatches.length > 0 && (
        <section className="products-grid" aria-label="Matching medicines and variants">
          {eligibleMatches.map(({ product, variants, matchedVariantIds, matchReason }) => (
            <article key={product.id} className="product-card">
              <div className="product-card-top">
                <div>
                  <h2 className="product-brand">
                    {product.brandName}{' '}
                    <span style={{ fontWeight: 500, color: 'var(--color-ink-muted)' }}>
                      ({product.genericName})
                    </span>
                  </h2>
                  <div className="product-generic">
                    {product.manufacturer} • {product.category}
                  </div>
                </div>

                <div className="row-wrap">
                  <span className="badge badge-accent">{matchReason}</span>
                  {product.requiresPrescription ? (
                    <span className="badge badge-warning">
                      <AlertTriangle size={13} />
                      Prescription Recommended
                    </span>
                  ) : (
                    <span className="badge badge-success">OTC Eligible</span>
                  )}
                </div>
              </div>

              <div className="variants-grid">
                {variants.map((variant) => {
                  const isMatched = matchedVariantIds.includes(variant.id);
                  const isSelected = state.selectedVariantId === variant.id;

                  return (
                    <div
                      key={variant.id}
                      className={`variant-card ${isMatched ? 'is-matched' : ''} ${
                        isSelected ? 'is-selected' : ''
                      }`}
                    >
                      <div className="stack-sm">
                        <div className="variant-title">{variant.displayName}</div>
                        <div className="variant-meta">
                          <span className="badge badge-muted">{variant.strength}</span>
                          <span className="badge badge-muted">{variant.dosageForm}</span>
                          {isMatched && (
                            <span className="badge badge-accent">Matched term</span>
                          )}
                          {isSelected && (
                            <span className="badge badge-primary">
                              <CheckCircle2 size={12} />
                              Selected
                            </span>
                          )}
                        </div>
                        <div className="variant-pack-info">{variant.packLabel}</div>
                      </div>

                      <button
                        type="button"
                        aria-label={`Select ${variant.strength} ${variant.dosageForm} — ${product.brandName}`}
                        className={`btn btn-sm ${
                          isSelected ? 'btn-primary' : 'btn-soft'
                        }`}
                        onClick={() =>
                          dispatch({
                            type: 'SELECT_PRODUCT_VARIANT',
                            productId: product.id,
                            variantId: variant.id,
                            unitType: activeUnitType,
                            quantity: state.selectedQuantity,
                          })
                        }
                      >
                        Select {variant.strength} {variant.dosageForm}
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
