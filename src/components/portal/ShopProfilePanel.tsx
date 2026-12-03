import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { VerificationStatus } from '../../types/domain';
import { formatBdt } from '../../utils/format';

function getVerificationBadge(status: VerificationStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'verified':
      return { label: 'Verified Pharmacy', className: 'badge badge-success' };
    case 'pending_review':
      return { label: 'Pending Review', className: 'badge badge-warning' };
    case 'unverified':
      return { label: 'Unverified', className: 'badge badge-danger' };
  }
}

export function ShopProfilePanel() {
  const { state, dispatch } = useApp();
  const shop =
    state.shops.find((s) => s.id === state.activePortalShopId) ?? state.shops[0];

  const [licenseNumber, setLicenseNumber] = useState(shop.licenseNumber);
  const [verificationNote, setVerificationNote] = useState(
    shop.verificationNote ?? ''
  );

  const [name, setName] = useState(shop.name);
  const [address, setAddress] = useState(shop.address);
  const [openingHours, setOpeningHours] = useState(shop.openingHours);
  const [isOpen, setIsOpen] = useState(shop.isOpen);
  const [serviceRadiusKm, setServiceRadiusKm] = useState(
    String(shop.serviceRadiusKm)
  );
  const [deliveryFeeBdt, setDeliveryFeeBdt] = useState(
    String(shop.deliveryFeeBdt)
  );
  const [freeDelivery, setFreeDelivery] = useState(shop.freeDelivery);
  const [supportsPickup, setSupportsPickup] = useState(shop.supportsPickup);
  const [supportsShopDelivery, setSupportsShopDelivery] = useState(
    shop.supportsShopDelivery
  );
  const [supportsThirdPartyRider, setSupportsThirdPartyRider] = useState(
    shop.supportsThirdPartyRider
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setLicenseNumber(shop.licenseNumber);
    setVerificationNote(shop.verificationNote ?? '');
    setName(shop.name);
    setAddress(shop.address);
    setOpeningHours(shop.openingHours);
    setIsOpen(shop.isOpen);
    setServiceRadiusKm(String(shop.serviceRadiusKm));
    setDeliveryFeeBdt(String(shop.deliveryFeeBdt));
    setFreeDelivery(shop.freeDelivery);
    setSupportsPickup(shop.supportsPickup);
    setSupportsShopDelivery(shop.supportsShopDelivery);
    setSupportsThirdPartyRider(shop.supportsThirdPartyRider);
  }, [
    shop.id,
    shop.licenseNumber,
    shop.verificationNote,
    shop.name,
    shop.address,
    shop.openingHours,
    shop.isOpen,
    shop.serviceRadiusKm,
    shop.deliveryFeeBdt,
    shop.freeDelivery,
    shop.supportsPickup,
    shop.supportsShopDelivery,
    shop.supportsThirdPartyRider,
  ]);

  useEffect(() => {
    setFeedback(null);
  }, [shop.id]);

  const badge = getVerificationBadge(shop.verificationStatus);

  const handleSubmitVerification = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({
      type: 'SUBMIT_SHOP_VERIFICATION',
      payload: {
        shopId: shop.id,
        licenseNumber,
        verificationNote,
      },
    });
    setFeedback(
      `License details for ${shop.name} submitted for DGDA verification review.`
    );
  };

  const handleSetVerificationStatus = (status: VerificationStatus) => {
    dispatch({
      type: 'SET_SHOP_VERIFICATION_STATUS',
      payload: {
        shopId: shop.id,
        status,
      },
    });
    setFeedback(
      status === 'verified'
        ? `${shop.name} is now verified and visible in eligible Customer Storefront comparisons.`
        : `${shop.name} verification status updated to "${status.replace('_', ' ')}".`
    );
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedRadius = Number.parseFloat(serviceRadiusKm);
    const parsedFee = Number.parseFloat(deliveryFeeBdt);

    dispatch({
      type: 'UPDATE_SHOP_PROFILE',
      payload: {
        shopId: shop.id,
        name,
        address,
        openingHours,
        isOpen,
        serviceRadiusKm: Number.isFinite(parsedRadius)
          ? parsedRadius
          : shop.serviceRadiusKm,
        deliveryFeeBdt: freeDelivery
          ? 0
          : Number.isFinite(parsedFee)
            ? parsedFee
            : shop.deliveryFeeBdt,
        freeDelivery,
        supportsPickup,
        supportsShopDelivery,
        supportsThirdPartyRider,
      },
    });
    setFeedback(
      `Published profile and delivery policy updated for ${name.trim() || shop.name}. Changes are live in the Customer Storefront.`
    );
  };

  return (
    <div className="stack-lg">
      {feedback && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} />
          <div>{feedback}</div>
        </div>
      )}

      {!shop.verified && (
        <div className="alert alert-warning" role="alert">
          <ShieldAlert size={18} />
          <div>
            <strong>Hidden from Customer Search:</strong> Only verified pharmacies
            appear in Customer Storefront comparison results. Submit DGDA license
            details below or approve simulated verification to publish{' '}
            <strong>{shop.name}</strong>.
          </div>
        </div>
      )}

      <div className="portal-two-col">
        {/* Account Verification Card */}
        <section className="card stack-md" aria-labelledby="verification-card-title">
          <div className="card-header">
            <div>
              <h2 id="verification-card-title" className="card-title">
                Account Verification &amp; DGDA Licensing
              </h2>
              <p className="card-subtitle">
                Regulatory verification gate controlling public Customer Storefront
                visibility.
              </p>
            </div>
            <span className={badge.className}>{badge.label}</span>
          </div>

          <div className="verification-status-panel">
            <div className="stack-sm">
              <div>
                <span className="field-label">Current Status: </span>
                <span className="mono">{shop.verificationStatus}</span>
              </div>
              <div>
                <span className="field-label">DGDA License #: </span>
                <span className="mono">{shop.licenseNumber}</span>
              </div>
              {shop.verificationNote && (
                <div className="field-hint">{shop.verificationNote}</div>
              )}
            </div>
            <BadgeCheck
              size={26}
              color={shop.verified ? '#047857' : '#b45309'}
              aria-hidden="true"
            />
          </div>

          <form className="stack-md" onSubmit={handleSubmitVerification}>
            <div className="field">
              <label className="field-label" htmlFor="portal-license-number">
                DGDA Retail Pharmacy License Number
              </label>
              <input
                id="portal-license-number"
                className="input mono"
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="e.g. DGDA-DHK-25901"
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="portal-verification-note">
                Verification Submission Note
              </label>
              <input
                id="portal-verification-note"
                className="input"
                type="text"
                value={verificationNote}
                onChange={(e) => setVerificationNote(e.target.value)}
                placeholder="Pharmacist registration & store premises details"
              />
            </div>

            <button type="submit" className="btn btn-secondary">
              <FileCheck2 size={16} />
              Submit License for Verification
            </button>
          </form>

          <div className="verification-sim-box stack-sm">
            <div className="field-label">
              Simulated Verification Review (Capability Showcase)
            </div>
            <p className="field-hint" style={{ margin: 0 }}>
              Toggle verification status immediately to test live storefront listing
              eligibility (e.g. verify <strong>New Kalabagan Meds</strong>).
            </p>
            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleSetVerificationStatus('verified')}
                disabled={shop.verificationStatus === 'verified'}
              >
                <BadgeCheck size={15} />
                Approve &amp; Verify Pharmacy
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleSetVerificationStatus('pending_review')}
                disabled={shop.verificationStatus === 'pending_review'}
              >
                Mark Pending Review
              </button>
              <button
                type="button"
                className="btn btn-danger-outline btn-sm"
                onClick={() => handleSetVerificationStatus('unverified')}
                disabled={shop.verificationStatus === 'unverified'}
              >
                Set Unverified
              </button>
            </div>
          </div>
        </section>

        {/* Published Shop Profile & Delivery Policy Form */}
        <section className="card stack-md" aria-labelledby="profile-card-title">
          <div className="card-header">
            <div>
              <h2 id="profile-card-title" className="card-title">
                Published Shop Profile &amp; Delivery Policy
              </h2>
              <p className="card-subtitle">
                Location, operating hours, service radius, and delivery channels
                shown to customers.
              </p>
            </div>
            <span
              className={
                shop.isOpen ? 'badge badge-success' : 'badge badge-danger'
              }
            >
              {shop.isOpen ? 'Open for Orders' : 'Currently Closed'}
            </span>
          </div>

          <form className="stack-md" onSubmit={handleSaveProfile}>
            <div className="field">
              <label className="field-label" htmlFor="portal-shop-name">
                Pharmacy Name
              </label>
              <input
                id="portal-shop-name"
                className="input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="portal-shop-address">
                Published Street Address ({shop.areaName})
              </label>
              <input
                id="portal-shop-address"
                className="input"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="portal-opening-hours">
                  <Clock size={14} style={{ verticalAlign: 'middle' }} /> Opening
                  Hours
                </label>
                <input
                  id="portal-opening-hours"
                  className="input"
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="08:00 - 23:00"
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="portal-service-radius">
                  Service Radius (km)
                </label>
                <input
                  id="portal-service-radius"
                  className="input"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="25"
                  value={serviceRadiusKm}
                  onChange={(e) => setServiceRadiusKm(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="portal-delivery-fee">
                  Shop Delivery Fee (BDT)
                </label>
                <input
                  id="portal-delivery-fee"
                  className="input"
                  type="number"
                  min="0"
                  step="1"
                  value={freeDelivery ? '0' : deliveryFeeBdt}
                  onChange={(e) => setDeliveryFeeBdt(e.target.value)}
                  disabled={freeDelivery}
                />
                <span className="field-hint">
                  Effective shop delivery fee:{' '}
                  {freeDelivery
                    ? 'Free (BDT 0)'
                    : formatBdt(Number.parseFloat(deliveryFeeBdt) || 0)}
                </span>
              </div>

              <div className="field">
                <span className="field-label">Storefront Status</span>
                <div className="toggle-grid">
                  <label className="checkbox-row" htmlFor="portal-shop-open">
                    <input
                      id="portal-shop-open"
                      type="checkbox"
                      checked={isOpen}
                      onChange={(e) => setIsOpen(e.target.checked)}
                    />
                    <span>Shop is currently open</span>
                  </label>
                  <label className="checkbox-row" htmlFor="portal-free-delivery">
                    <input
                      id="portal-free-delivery"
                      type="checkbox"
                      checked={freeDelivery}
                      onChange={(e) => setFreeDelivery(e.target.checked)}
                    />
                    <span>Offer free shop delivery (BDT 0)</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="field">
              <span className="field-label">
                <Truck size={14} style={{ verticalAlign: 'middle' }} /> Supported
                Fulfillment Channels
              </span>
              <div className="toggle-grid">
                <label className="checkbox-row" htmlFor="portal-supports-pickup">
                  <input
                    id="portal-supports-pickup"
                    type="checkbox"
                    checked={supportsPickup}
                    onChange={(e) => setSupportsPickup(e.target.checked)}
                  />
                  <span>Counter Pickup (in-store collection)</span>
                </label>
                <label
                  className="checkbox-row"
                  htmlFor="portal-supports-shop-delivery"
                >
                  <input
                    id="portal-supports-shop-delivery"
                    type="checkbox"
                    checked={supportsShopDelivery}
                    onChange={(e) => setSupportsShopDelivery(e.target.checked)}
                  />
                  <span>Shop-Managed Local Delivery (within radius)</span>
                </label>
                <label className="checkbox-row" htmlFor="portal-supports-rider">
                  <input
                    id="portal-supports-rider"
                    type="checkbox"
                    checked={supportsThirdPartyRider}
                    onChange={(e) => setSupportsThirdPartyRider(e.target.checked)}
                  />
                  <span>
                    Third-Party Rider Pilot (Pathao simulation — OTC &amp;
                    eligible Rx only)
                  </span>
                </label>
              </div>
            </div>

            <div className="row-wrap">
              <button type="submit" className="btn btn-primary">
                <Building2 size={16} />
                Save Published Shop Profile
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
