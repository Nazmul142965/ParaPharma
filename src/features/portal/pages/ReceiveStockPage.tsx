import { PackagePlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PRODUCT_VARIANTS } from '../../../data/catalog';
import { toUtcYmd } from '../../../shared/lib/format';
import { Alert, Button, Card, CardHeader, Field, PageHeader } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectNowMs, selectPortalShop } from '../../../state/selectors';

export function ReceiveStockPage() {
  const { state } = useApp();
  const actions = useAppActions();
  const shop = selectPortalShop(state);
  const carried = PRODUCT_VARIANTS.filter((v) => shop?.pricing[v.id]);
  const [variantId, setVariantId] = useState(carried[0]?.id ?? '');
  const variant = carried.find((v) => v.id === variantId);
  const [batch, setBatch] = useState('');
  const [expiry, setExpiry] = useState(toUtcYmd(selectNowMs(state) + 365 * 86400000));
  const [packs, setPacks] = useState(1);
  const [cost, setCost] = useState(0);
  const [done, setDone] = useState<string | null>(null);

  const before = useRef<number | null>(null);
  useEffect(() => {
    if (before.current !== null && state.batches.length > before.current) {
      before.current = null;
      setDone(`Received ${packs} pack(s) of ${variant?.displayName} — batch ${batch}. Search is updated.`);
      setBatch('');
    }
  }, [state.batches.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!shop) return null;
  const units = variant ? packs * variant.unitsPerPack : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!variant) return;
    before.current = state.batches.length;
    setDone(null);
    actions.receiveStockBatch({
      shopId: shop.id,
      variantId: variant.id,
      batchNumber: batch,
      expiryDate: expiry,
      purchaseUnitLabel: 'Pack',
      purchaseCostPerUnitBdt: cost,
      saleUnitLabel: variant.unitLabel,
      totalUnits: units,
    });
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <PageHeader title="Receive stock" description="Record a supplier delivery. Stock becomes searchable immediately." />
      {done && <div style={{ marginBottom: 16 }}><Alert tone="success" title="Stock received">{done}</Alert></div>}
      <Card>
        <CardHeader title="Delivery details" />
        <form onSubmit={submit}>
          <div className="card-body stack">
            <Field label="Item" htmlFor="r-item">
              <select id="r-item" className="select" value={variantId} onChange={(e) => setVariantId(e.target.value)}>
                {carried.map((v) => <option key={v.id} value={v.id}>{v.displayName}</option>)}
              </select>
            </Field>
            <div className="grid-2">
              <Field label="Batch number" htmlFor="r-batch">
                <input id="r-batch" className="input" required value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="e.g. NP-2412" />
              </Field>
              <Field label="Expiry date" htmlFor="r-exp">
                <input id="r-exp" type="date" className="input" required value={expiry} onChange={(e) => setExpiry(e.target.value)} />
              </Field>
              <Field label="Packs received" htmlFor="r-packs" hint={variant ? `= ${units} ${variant.unitLabel}s` : undefined}>
                <input id="r-packs" type="number" min={1} className="input" value={packs} onChange={(e) => setPacks(Math.max(1, Number(e.target.value)))} />
              </Field>
              <Field label={`Purchase cost per ${variant?.unitLabel ?? 'unit'} (BDT)`} htmlFor="r-cost">
                <input id="r-cost" type="number" min={0} step="0.01" className="input" value={cost} onChange={(e) => setCost(Number(e.target.value))} />
              </Field>
            </div>
          </div>
          <div className="card-foot row-between">
            <span className="subtle">Expired batches are automatically hidden from search.</span>
            <Button type="submit" icon={PackagePlus} disabled={!batch.trim()}>Add to inventory</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
