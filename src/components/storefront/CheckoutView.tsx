import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  CheckCircle2,
  FileText,
  Lock,
  PackageCheck,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { getProductById, getVariantById } from '../../data/catalog';
import { getAreaById } from '../../data/shops';
import { useApp } from '../../store/AppContext';
import type { FulfillmentMethod, PackUnitType } from '../../types/domain';
import { formatBdt, formatDistanceKm } from '../../utils/format';
import {
  calculateDistanceKm,
  checkRiderEligibility,
  computeDeliveryFeeBdt,
  computeItemPriceBdt,
  convertToUnits,
  getAvailableUnits,
  SIMULATED_RIDER_FEE_BDT,
} from '../../utils/inventory';

export function CheckoutView() {
  const { state, dispatch } = useApp();

  const product = getProductById(state.selectedProductId);
  const variant = getVariantById(state.selectedVariantId);
  const shop = state.shops.find((s) => s.id === state.selectedShopIdForCheckout);
  const area = getAreaById(state.selectedAreaId);

  const nowMs = Math.max(Date.now(), state.referenceNowMs);
  const distanceKm = shop
    ? calculateDistanceKm(area.lat, area.lng, shop.lat, shop.lng)
    : 0;
  const deliveryInRadius = shop ? distanceKm <= shop.serviceRadiusKm : false;
  const shopDeliveryEligible = Boolean(
    shop && shop.supportsShopDelivery && deliveryInRadius
  );
  const pickupEligible = Boolean(shop && shop.supportsPickup);
  const riderCheck =
    shop && product
      ? checkRiderEligibility(shop, product, distanceKm)
      : { eligible: false, reason: 'Shop or product unavailable' };

  const getDefaultMethod = (): FulfillmentMethod => {
    if (shopDeliveryEligible) {
      return 'shop_delivery';
    }
    if (pickupEligible) {
      return 'pickup';
    }
    if (riderCheck.eligible) {
      return 'third_party_pilot';
    }
    return 'pickup';
  };

  const [fulfillmentMethod, setFulfillmentMethod] = useState<FulfillmentMethod>(
    getDefaultMethod
  );
  const [customerName, setCustomerName] = useState('Tasnim Rahman');
  const [customerPhone, setCustomerPhone] = useState('+8801711000000');
  const [deliveryAddress, setDeliveryAddress] = useState(
    `House 12, Road 4, ${area.name}, Dhaka`
  );
  const [prescriptionAttached, setPrescriptionAttached] = useState(false);
  const [prescriptionFileName, setPrescriptionFileName] = useState<string>('');
  const [ephemeralPreviewNote, setEphemeralPreviewNote] = useState<string>('');
  const [prescriptionNote, setPrescriptionNote] = useState('');

  useEffect(() => {
    setDeliveryAddress((prev) =>
      prev.trim() ? prev : `House 12, Road 4, ${area.name}, Dhaka`
    );
  }, [area.name]);

  useEffect(() => {
    if (fulfillmentMethod === 'shop_delivery' && !shopDeliveryEligible) {
      setFulfillmentMethod(getDefaultMethod());
    } else if (fulfillmentMethod === 'pickup' && !pickupEligible) {
      setFulfillmentMethod(getDefaultMethod());
    } else if (fulfillmentMethod === 'third_party_pilot' && !riderCheck.eligible) {
      setFulfillmentMethod(getDefaultMethod());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop?.id, shopDeliveryEligible, pickupEligible, riderCheck.eligible]);

  if (!product || !variant || !shop) {
    return (
      <div className="card stack-md">
        <h2 className="card-title">No Pharmacy Selected for Checkout</h2>
        <p className="card-subtitle">
          Compare nearby pharmacies and click &ldquo;Reserve &amp; Checkout&rdquo; on an
          eligible shop first.
        </p>
        <div className="row-wrap">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              dispatch({
                type: 'SET_STOREFRONT_VIEW',
                view: variant ? 'compare' : 'search',
              })
            }
          >
            <ArrowLeft size={16} />
            {variant ? 'Back to Shop Comparison' : 'Back to Search'}
          </button>
        </div>
      </div>
    );
  }

  const pricing = shop.pricing[variant.id];
  if (!pricing) {
    return (
      <div className="card stack-md">
        <h2 className="card-title">Variant Not Carried by {shop.name}</h2>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() =>
            dispatch({ type: 'SET_STOREFRONT_VIEW', view: 'compare' })
          }
        >
          <ArrowLeft size={16} />
          Back to Shop Comparison
        </button>
      </div>
    );
  }

  const activeUnitType: PackUnitType = variant.supportsUnitSelection
    ? state.selectedUnitType
    : 'pack';
  const totalUnits = convertToUnits(variant, activeUnitType, state.selectedQuantity);
  const stockSummary = getAvailableUnits(shop.id, variant.id, state.batches, nowMs);

  const itemSubtotalBdt = computeItemPriceBdt(
    pricing,
    activeUnitType,
    state.selectedQuantity
  );
  const deliveryFeeBdt = computeDeliveryFeeBdt(shop, fulfillmentMethod);
  const payableTotalBdt = Math.round((itemSubtotalBdt + deliveryFeeBdt) * 100) / 100;

  const handleFileChange = (file: File | undefined) => {
    if (!file) {
      return;
    }
    setPrescriptionAttached(true);
    setPrescriptionFileName(file.name);
    if (typeof FileReader !== 'undefined') {
      const reader = new FileReader();
      reader.onload = () => {
        setEphemeralPreviewNote(
          `Loaded "${file.name}" ephemerally in memory (not persisted to repo).`
        );
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({
      type: 'PLACE_ONLINE_ORDER',
      payload: {
        shopId: shop.id,
        variantId: variant.id,
        unitType: activeUnitType,
        quantity: state.selectedQuantity,
        fulfillmentMethod,
        customerName,
        customerPhone,
        deliveryAddress,
        prescriptionAttached,
        prescriptionFileName: prescriptionAttached
          ? prescriptionFileName || 'sample-rx-dhaka.jpg'
          : undefined,
        prescriptionNote,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="stack-lg">
      <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() =>
            dispatch({ type: 'SET_STOREFRONT_VIEW', view: 'compare' })
          }
        >
          <ArrowLeft size={14} />
          Back to Comparison
        </button>
        <span className="badge badge-primary">
          <ShieldCheck size={14} />
          {shop.name} • {formatDistanceKm(distanceKm)} from {area.name}
        </span>
      </div>

      {state.lastError && (
        <div className="alert alert-danger" role="alert">
          <AlertTriangle size={18} />
          <span>{state.lastError}</span>
        </div>
      )}

      <div className="checkout-grid">
        {/* Left Column: Fulfillment, Customer Details, Optional Rx */}
        <div className="stack-lg">
          {/* Fulfillment Selector */}
          <section className="card stack-md" aria-label="Fulfillment method">
            <div>
              <h2 className="card-title">1. Choose Fulfillment Method</h2>
              <p className="card-subtitle">
                Stock is reserved immediately upon confirmation at {shop.name}.
              </p>
            </div>

            <div className="fulfillment-options">
              {/* Pickup at Pharmacy */}
              <label
                className={`fulfillment-option ${
                  fulfillmentMethod === 'pickup' ? 'is-selected' : ''
                } ${!pickupEligible ? 'is-disabled' : ''}`}
              >
                <div className="row-wrap" style={{ alignItems: 'flex-start' }}>
                  <input
                    type="radio"
                    name="fulfillmentMethod"
                    value="pickup"
                    checked={fulfillmentMethod === 'pickup'}
                    disabled={!pickupEligible}
                    onChange={() => setFulfillmentMethod('pickup')}
                  />
                  <div className="stack-sm" style={{ gap: 2 }}>
                    <div className="row-wrap">
                      <Store size={16} color="var(--color-primary)" />
                      <strong>Pickup at Pharmacy</strong>
                    </div>
                    <span className="field-hint">
                      {pickupEligible
                        ? `Collect from ${shop.address} (${shop.openingHours})`
                        : 'Counter pickup is not enabled for this pharmacy.'}
                    </span>
                  </div>
                </div>
                <span className="badge badge-success">BDT 0</span>
              </label>

              {/* Shop-Managed Delivery */}
              <label
                className={`fulfillment-option ${
                  fulfillmentMethod === 'shop_delivery' ? 'is-selected' : ''
                } ${!shopDeliveryEligible ? 'is-disabled' : ''}`}
              >
                <div className="row-wrap" style={{ alignItems: 'flex-start' }}>
                  <input
                    type="radio"
                    name="fulfillmentMethod"
                    value="shop_delivery"
                    checked={fulfillmentMethod === 'shop_delivery'}
                    disabled={!shopDeliveryEligible}
                    onChange={() => setFulfillmentMethod('shop_delivery')}
                  />
                  <div className="stack-sm" style={{ gap: 2 }}>
                    <div className="row-wrap">
                      <Truck size={16} color="var(--color-primary)" />
                      <strong>Shop-Managed Delivery</strong>
                    </div>
                    <span className="field-hint">
                      {shopDeliveryEligible
                        ? `Delivered by ${shop.name}'s own staff within ${shop.serviceRadiusKm.toFixed(1)} km.`
                        : !shop.supportsShopDelivery
                          ? 'Shop-managed delivery is disabled by this pharmacy.'
                          : `Outside ${shop.serviceRadiusKm.toFixed(1)} km delivery radius (${formatDistanceKm(distanceKm)} away).`}
                    </span>
                  </div>
                </div>
                <span
                  className={`badge ${
                    shop.freeDelivery ? 'badge-success' : 'badge-muted'
                  }`}
                >
                  {shop.freeDelivery
                    ? 'Free Delivery (BDT 0)'
                    : formatBdt(shop.deliveryFeeBdt)}
                </span>
              </label>

              {/* Simulated 3rd-Party Rider Handoff */}
              <label
                className={`fulfillment-option ${
                  fulfillmentMethod === 'third_party_pilot' ? 'is-selected' : ''
                } ${!riderCheck.eligible ? 'is-disabled' : ''}`}
              >
                <div className="row-wrap" style={{ alignItems: 'flex-start' }}>
                  <input
                    type="radio"
                    name="fulfillmentMethod"
                    value="third_party_pilot"
                    checked={fulfillmentMethod === 'third_party_pilot'}
                    disabled={!riderCheck.eligible}
                    onChange={() => setFulfillmentMethod('third_party_pilot')}
                  />
                  <div className="stack-sm" style={{ gap: 2 }}>
                    <div className="row-wrap">
                      <Bike size={16} color="var(--color-accent)" />
                      <strong>
                        Simulated 3rd-Party Rider Handoff (Pathao Pilot — Demo Only)
                      </strong>
                    </div>
                    <span className="field-hint">
                      {riderCheck.eligible
                        ? 'Eligible for simulated rider dispatch after pharmacist invoice issuance.'
                        : riderCheck.reason || 'Rider handoff unavailable.'}
                    </span>
                  </div>
                </div>
                <span className="badge badge-accent">
                  {formatBdt(SIMULATED_RIDER_FEE_BDT)}
                </span>
              </label>
            </div>

            {fulfillmentMethod === 'third_party_pilot' && (
              <div className="alert alert-info" role="note">
                <Bike size={18} />
                <span>
                  <strong>Simulated Pilot Handoff — No Live Rider API:</strong> This
                  demo generates a simulated Pathao tracking ID when the pharmacist
                  dispatches your invoiced order. No external courier API is called.
                </span>
              </div>
            )}
          </section>

          {/* Customer Details */}
          <section className="card stack-md" aria-label="Customer details">
            <h2 className="card-title">2. Customer &amp; Contact Details</h2>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="checkout-customer-name" className="field-label">
                  Customer Name
                </label>
                <input
                  id="checkout-customer-name"
                  type="text"
                  className="input"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="checkout-customer-phone" className="field-label">
                  Mobile Number (BD)
                </label>
                <input
                  id="checkout-customer-phone"
                  type="tel"
                  className="input"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="checkout-delivery-address" className="field-label">
                {fulfillmentMethod === 'pickup'
                  ? 'Pickup Note / Reference Address'
                  : `Delivery Address (${area.name})`}
              </label>
              <input
                id="checkout-delivery-address"
                type="text"
                className="input"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                required={fulfillmentMethod !== 'pickup'}
              />
            </div>
          </section>

          {/* Optional Prescription Review */}
          <section className="rx-panel" aria-label="Optional prescription review">
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <div className="row-wrap">
                <FileText size={18} color="var(--color-primary)" />
                <h2 className="card-title">3. Optional Prescription Review</h2>
              </div>
              {product.requiresPrescription ? (
                <span className="badge badge-warning">Prescription Recommended</span>
              ) : (
                <span className="badge badge-success">Optional for OTC</span>
              )}
            </div>

            {product.requiresPrescription && (
              <div className="alert alert-warning">
                <AlertTriangle size={18} />
                <span>
                  <strong>Prescription Recommended:</strong> {product.brandName} (
                  {product.genericName}) is flagged as Rx-recommended. You may still
                  complete reservation without uploading a file, or attach a sample
                  prescription for pharmacist review.
                </span>
              </div>
            )}

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={prescriptionAttached}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setPrescriptionAttached(checked);
                  if (checked && !prescriptionFileName) {
                    setPrescriptionFileName('sample-rx-dhaka.jpg');
                  }
                }}
              />
              <span>Attach sample prescription</span>
            </label>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="rx-file-input" className="field-label">
                  Optional Ephemeral Prescription File (Local Browser Only)
                </label>
                <input
                  id="rx-file-input"
                  type="file"
                  accept="image/*,.pdf"
                  className="input"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />
                {ephemeralPreviewNote && (
                  <span className="field-hint">{ephemeralPreviewNote}</span>
                )}
              </div>

              <div className="field">
                <label htmlFor="rx-note-input" className="field-label">
                  Note for Pharmacist (Optional)
                </label>
                <input
                  id="rx-note-input"
                  type="text"
                  className="input"
                  placeholder="e.g., Doctor prescribed 5-day course"
                  value={prescriptionNote}
                  onChange={(e) => setPrescriptionNote(e.target.value)}
                />
              </div>
            </div>

            <div className="alert alert-info">
              <Lock size={17} />
              <span>
                <strong>Staff-Only Privacy Notice:</strong> Prescription details are
                visible only to authorized staff at the selected pharmacy
              </span>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Order Summary */}
        <aside className="checkout-summary-sticky" aria-label="Order summary">
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <h2 className="card-title">Order Summary</h2>
            <span className="badge badge-success">
              <CheckCircle2 size={13} />
              {stockSummary.availableUnits} {variant.unitLabel}(s) available
            </span>
          </div>

          <div className="stack-sm">
            <div>
              <strong>{variant.displayName}</strong>
              <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                {shop.name} ({shop.areaName})
              </div>
            </div>

            <div className="price-line">
              <span>Quantity</span>
              <strong>
                {state.selectedQuantity} {activeUnitType}(s) ({totalUnits}{' '}
                {variant.unitLabel}
                {totalUnits === 1 ? '' : 's'})
              </strong>
            </div>

            <div className="price-line">
              <span>Item subtotal</span>
              <strong>{formatBdt(itemSubtotalBdt)}</strong>
            </div>

            <div className="price-line">
              <span>Fulfillment</span>
              <span>
                {fulfillmentMethod === 'pickup'
                  ? 'Pickup at Pharmacy'
                  : fulfillmentMethod === 'third_party_pilot'
                    ? 'Pathao Pilot (Demo)'
                    : 'Shop Delivery'}
              </span>
            </div>

            <div className="price-line">
              <span>Delivery fee</span>
              <strong>
                {deliveryFeeBdt === 0 ? 'BDT 0 (Free)' : formatBdt(deliveryFeeBdt)}
              </strong>
            </div>

            <div className="price-line-total">
              <span>Payable Total</span>
              <span className="payable-total-amount">
                {formatBdt(payableTotalBdt)}
              </span>
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            <PackageCheck size={17} />
            Confirm &amp; Reserve Stock
          </button>

          <p className="field-hint" style={{ margin: 0 }}>
            FEFO batch reservation holds non-expired stock immediately while awaiting
            pharmacist review and invoice issuance.
          </p>
        </aside>
      </div>
    </form>
  );
}
