import { Receipt } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PRODUCT_VARIANTS } from '../../../data/catalog';
import type { PackUnitType } from '../../../domain/models';
import { computeItemPriceBdt, convertToUnits } from '../../../domain/rules';
import { formatBdt } from '../../../shared/lib/format';
import { describeQuantity, unitTypeLabel } from '../../../shared/lib/labels';
import { Alert, Button, Card, CardHeader, Field, PageHeader, QuantityStepper, Segmented } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectPortalShop, selectStock } from '../../../state/selectors';

export function CounterSalePage() {
  const { state } = useApp();
  const actions = useAppActions();
  const shop = selectPortalShop(state);
  const carried = PRODUCT_VARIANTS.filter((v) => shop?.pricing[v.id]);
  const [variantId, setVariantId] = useState(carried[0]?.id ?? '');
  const [unitType, setUnitType] = useState<PackUnitType>('strip');
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [issued, setIssued] = useState<string | null>(null);

  const before = useRef<number | null>(null);
  useEffect(() => {
    if (before.current !== null && state.counterInvoices.length > before.current) {
      before.current = null;
      const inv = state.counterInvoices[0];
      setIssued(`Invoice ${inv.invoiceNumber} issued for ${formatBdt(inv.totalAmountBdt)}. Stock deducted and search updated.`);
      setNote('');
    }
  }, [state.counterInvoices]);

  if (!shop) return null;
  const variant = carried.find((v) => v.id === variantId);
  const unit: PackUnitType = variant && !variant.supportsUnitSelection ? 'pack' : unitType;
  const pricing = variant ? shop.pricing[variant.id] : undefined;
  const units = variant ? convertToUnits(variant, unit, qty) : 0;
  const available = variant ? selectStock(state, shop.id, variant.id).availableUnits : 0;
  const total = pricing ? computeItemPriceBdt(pricing, unit, qty) : 0;
  const enough = units <= available;

  const issue = () => {
    if (!variant) return;
    before.current = state.counterInvoices.length;
    setIssued(null);
    actions.issueCounterInvoice({ shopId: shop.id, variantId: variant.id, unitType: unit, quantity: qty, customerNote: note });
  };

  return (
    <div>
      <PageHeader title="Counter sale" description="Sell to a walk-in customer. The invoice deducts stock right away (earliest expiry first)." />
      {issued && <div style={{ marginBottom: 16 }}><Alert tone="success" title="Sale recorded">{issued}</Alert></div>}

      <div className="layout-aside">
        <Card>
          <CardHeader title="Item" />
          <div className="card-body stack">
            <Field label="Medicine" htmlFor="cs-item">
              <select id="cs-item" className="select" value={variantId} onChange={(e) => setVariantId(e.target.value)}>
                {carried.map((v) => <option key={v.id} value={v.id}>{v.displayName}</option>)}
              </select>
            </Field>
            {variant?.supportsUnitSelection && (
              <div className="field">
                <span className="field-label">Sell as</span>
                <Segmented label="Sell as" value={unit} onChange={setUnitType} options={(['unit', 'strip', 'pack'] as PackUnitType[]).map((u) => ({ value: u, label: unitTypeLabel(variant, u) }))} />
              </div>
            )}
            <div className="field">
              <span className="field-label">Quantity</span>
              <QuantityStepper value={qty} onChange={setQty} />
            </div>
            <Field label="Note (optional)" htmlFor="cs-note">
              <input id="cs-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Walk-in, paid cash" />
            </Field>
          </div>
        </Card>

        <Card className="aside-sticky">
          <CardHeader title="Invoice" />
          <div className="card-body stack">
            {variant && <div><strong>{variant.displayName}</strong><div className="subtle">{describeQuantity(variant, unit, qty)}</div></div>}
            <dl className="kv">
              <dt>In stock</dt><dd>{available} {variant?.unitLabel}s</dd>
              <dt>After sale</dt><dd>{Math.max(0, available - units)}</dd>
            </dl>
            <div className="divider" />
            <div className="total-row"><span>Total</span><span>{formatBdt(total)}</span></div>
            {!enough && <Alert tone="danger" title="Not enough stock">Only {available} {variant?.unitLabel}s available.</Alert>}
            <Button size="lg" variant="accent" block icon={Receipt} disabled={!enough || !variant} onClick={issue}>Issue invoice</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
