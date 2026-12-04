import { ArrowLeft, ArrowRight, Bike, Lock, ShieldCheck, Store, Truck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { navigate, paths } from '../../../app/router';
import type { FulfillmentMethod } from '../../../domain/models';
import { computeDeliveryFeeBdt, roundCurrency } from '../../../domain/rules';
import { formatBdt, formatDistanceKm } from '../../../shared/lib/format';
import { describeQuantity, FULFILLMENT_LABEL } from '../../../shared/lib/labels';
import { Alert, Button, Card, CardHeader, Choice, EmptyState, Field, PageHeader, Steps } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectArea, selectCheckoutShop, selectComparison, selectProduct, selectVariant } from '../../../state/selectors';

const STEPS = ['Delivery', 'Your details', 'Review & reserve'];

export function CheckoutPage() {
  const { state } = useApp();
  const actions = useAppActions();
  const shop = selectCheckoutShop(state);
  const variant = selectVariant(state);
  const product = selectProduct(state);
  const area = selectArea(state);
  const entry = selectComparison(state)?.eligible.find((e) => e.shop.id === shop?.id);

  const [step, setStep] = useState(0);
  const [method, setMethod] = useState<FulfillmentMethod>('pickup');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [rx, setRx] = useState(false);
  const [note, setNote] = useState('');

  // After placing, the reducer creates the order; jump to its tracking page.
  const ordersBefore = useRef<number | null>(null);
  useEffect(() => {
    if (ordersBefore.current !== null && state.orders.length > ordersBefore.current && state.activeOrderId) {
      ordersBefore.current = null;
      navigate(paths.order(state.activeOrderId));
    }
  }, [state.orders.length, state.activeOrderId]);

  if (!shop || !variant || !product || !entry) {
    return (
      <Card>
        <EmptyState
          icon={Store}
          title="Nothing to check out yet"
          description="Choose a medicine and a pharmacy first. Stock may also have changed — please compare again."
          action={<Button onClick={() => navigate(paths.compare)}>Compare pharmacies</Button>}
        />
      </Card>
    );
  }

  const deliveryOk = shop.supportsShopDelivery && entry.deliveryInRadius;
  const fee = computeDeliveryFeeBdt(shop, method);
  const total = roundCurrency(entry.itemSubtotalBdt + fee);
  const detailsValid = method === 'pickup' || address.trim().length > 0;

  const place = () => {
    ordersBefore.current = state.orders.length;
    actions.placeOrder({
      shopId: shop.id,
      variantId: variant.id,
      unitType: state.selectedUnitType,
      quantity: state.selectedQuantity,
      fulfillmentMethod: method,
      customerName: name,
      customerPhone: phone,
      deliveryAddress: address,
      prescriptionAttached: rx,
      prescriptionNote: note,
    });
  };

  return (
    <div>
      <PageHeader
        back={{ label: 'Back to pharmacies', onClick: () => navigate(paths.compare) }}
        title="Checkout"
        description={`Reserving at ${shop.name}`}
      />
      <Steps steps={STEPS} current={step} />

      <div className="layout-aside">
        <div className="stack">
          {step === 0 && (
            <Card>
              <CardHeader title="How do you want to get it?" />
              <div className="card-body stack-sm" role="radiogroup" aria-label="Fulfilment method">
                <Choice
                  icon={Store}
                  checked={method === 'pickup'}
                  disabled={!shop.supportsPickup}
                  onSelect={() => setMethod('pickup')}
                  title="Pick up at the pharmacy"
                  description={`${shop.address} · ${formatDistanceKm(entry.distanceKm)} away`}
                  aside={<strong>Free</strong>}
                />
                <Choice
                  icon={Truck}
                  checked={method === 'shop_delivery'}
                  disabled={!deliveryOk}
                  onSelect={() => setMethod('shop_delivery')}
                  title="Delivered by the pharmacy"
                  description={deliveryOk ? `Within ${shop.serviceRadiusKm} km service area` : 'Not available for your area'}
                  aside={<strong>{shop.freeDelivery ? 'Free' : formatBdt(shop.deliveryFeeBdt)}</strong>}
                />
                <Choice
                  icon={Bike}
                  checked={method === 'third_party_pilot'}
                  disabled={!entry.riderEligible}
                  onSelect={() => setMethod('third_party_pilot')}
                  title="Rider delivery (Pathao pilot)"
                  description={entry.riderEligible ? 'Simulated handoff for the demo — no live rider is booked.' : entry.riderIneligibleReason}
                  aside={<strong>{formatBdt(computeDeliveryFeeBdt(shop, 'third_party_pilot'))}</strong>}
                />
              </div>
              <div className="card-foot row-between">
                <span />
                <Button iconRight={ArrowRight} onClick={() => setStep(1)}>Continue</Button>
              </div>
            </Card>
          )}

          {step === 1 && (
            <Card>
              <CardHeader title="Your details" subtitle="Used only by the pharmacy to fulfil this order." />
              <div className="card-body stack">
                <div className="grid-2">
                  <Field label="Full name" htmlFor="c-name">
                    <input id="c-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahim Uddin" />
                  </Field>
                  <Field label="Mobile number" htmlFor="c-phone">
                    <input id="c-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" />
                  </Field>
                </div>
                {method !== 'pickup' && (
                  <Field label="Delivery address" htmlFor="c-addr" hint={`Area: ${area.name}`}>
                    <textarea id="c-addr" className="textarea" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, road, landmark" />
                  </Field>
                )}

                <div className="divider" />
                <div className="stack-sm">
                  <h3>Prescription {product.requiresPrescription ? '(recommended)' : '(optional)'}</h3>
                  <label className="check">
                    <input type="checkbox" checked={rx} onChange={(e) => setRx(e.target.checked)} />
                    <span>Attach a prescription <span className="subtle">(demo uses a sample image)</span></span>
                  </label>
                  <Field label="Note for the pharmacist" htmlFor="c-note">
                    <textarea id="c-note" className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
                  </Field>
                  <div className="row subtle"><Lock size={14} /> Only authorised staff at this pharmacy can see your prescription.</div>
                </div>
              </div>
              <div className="card-foot row-between">
                <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep(0)}>Back</Button>
                <Button iconRight={ArrowRight} disabled={!detailsValid} onClick={() => setStep(2)}>Review order</Button>
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card>
              <CardHeader title="Review & reserve" />
              <div className="card-body stack">
                <dl className="kv">
                  <dt>Pharmacy</dt><dd>{shop.name}</dd>
                  <dt>Medicine</dt><dd>{variant.displayName}</dd>
                  <dt>Quantity</dt><dd>{describeQuantity(variant, state.selectedUnitType, state.selectedQuantity)}</dd>
                  <dt>Method</dt><dd>{FULFILLMENT_LABEL[method]}</dd>
                  {method !== 'pickup' && (<><dt>Address</dt><dd>{address}</dd></>)}
                  <dt>Prescription</dt><dd>{rx ? 'Attached' : 'None'}</dd>
                </dl>
                <Alert tone="info" title="What happens next">
                  Stock is held for you immediately. The pharmacist reviews and confirms, then packs and issues an invoice. You'll see every step on the tracking page.
                </Alert>
              </div>
              <div className="card-foot row-between">
                <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep(1)}>Back</Button>
                <Button variant="accent" size="lg" icon={ShieldCheck} onClick={place}>Reserve for {formatBdt(total)}</Button>
              </div>
            </Card>
          )}
        </div>

        <Card className="aside-sticky">
          <CardHeader title="Order summary" />
          <div className="card-body stack">
            <div>
              <div style={{ fontWeight: 600 }}>{variant.displayName}</div>
              <div className="subtle">{describeQuantity(variant, state.selectedUnitType, state.selectedQuantity)}</div>
              <div className="subtle">from {shop.name}</div>
            </div>
            <dl className="kv">
              <dt>Medicine</dt><dd>{formatBdt(entry.itemSubtotalBdt)}</dd>
              <dt>Delivery</dt><dd>{fee === 0 ? 'Free' : formatBdt(fee)}</dd>
            </dl>
            <div className="divider" />
            <div className="total-row"><span>Total</span><span>{formatBdt(total)}</span></div>
            <p className="subtle">Pay at pickup or on delivery.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
