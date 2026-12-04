import { Camera, CheckCircle2, FileImage, Loader2, ScanLine, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PRODUCT_VARIANTS } from '../../../data/catalog';
import { toUtcYmd } from '../../../shared/lib/format';
import { Alert, Badge, Button, Card, CardHeader, PageHeader } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectNowMs, selectPortalShop } from '../../../state/selectors';

interface Row {
  key: number;
  variantId: string;
  batch: string;
  expiry: string;
  packs: number;
  cost: number;
  confidence: number;
}

type Phase = 'idle' | 'reading' | 'review' | 'done';

/**
 * Round 1 mockup of invoice OCR. Extraction is simulated with sample rows;
 * the real OCR + catalogue matching is built in the Dec 11–20 window.
 */
export function ScanInvoicePage() {
  const { state } = useApp();
  const actions = useAppActions();
  const shop = selectPortalShop(state);
  const nowMs = selectNowMs(state);
  const carried = PRODUCT_VARIANTS.filter((v) => shop?.pricing[v.id]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [preview, setPreview] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  if (!shop) return null;

  const read = (file?: File) => {
    if (file) setPreview(URL.createObjectURL(file));
    setPhase('reading');
    setTimeout(() => {
      setRows(
        carried.slice(0, 3).map((v, i) => ({
          key: i,
          variantId: v.id,
          batch: `${v.displayName.slice(0, 2).toUpperCase()}-24${10 + i}`,
          expiry: toUtcYmd(nowMs + (420 + i * 90) * 86400000),
          packs: [2, 1, 3][i] ?? 1,
          cost: Math.round((shop.pricing[v.id]?.unitPriceBdt ?? 1) * 80) / 100,
          confidence: [97, 91, 78][i] ?? 90,
        }))
      );
      setPhase('review');
    }, 1400);
  };

  const update = (key: number, patch: Partial<Row>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const addAll = () => {
    for (const r of rows) {
      const v = carried.find((x) => x.id === r.variantId);
      if (!v) continue;
      actions.receiveStockBatch({
        shopId: shop.id, variantId: v.id, batchNumber: r.batch, expiryDate: r.expiry,
        purchaseUnitLabel: 'Pack', purchaseCostPerUnitBdt: r.cost, saleUnitLabel: v.unitLabel, totalUnits: r.packs * v.unitsPerPack,
      });
    }
    setPhase('done');
  };

  return (
    <div>
      <PageHeader title="Scan supplier invoice" description="Take a photo of the distributor's invoice — items, batches and expiry are filled in for you to check." />

      <div className="stack">
        <Alert tone="info" title="Prototype">Extraction below is simulated with sample data. The real OCR engine (Bangla + English) is built in the product phase.</Alert>

        {(phase === 'idle' || phase === 'done') && (
          <Card>
            <div className="card-body">
              {phase === 'done' && (
                <div style={{ marginBottom: 20 }}><Alert tone="success" title="Added to inventory">{rows.length} batches received. They are now searchable by customers.</Alert></div>
              )}
              <label className="dropzone">
                <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => read(e.target.files?.[0])} />
                <span className="empty-icon"><Camera size={26} /></span>
                <strong>Take a photo or upload the invoice</strong>
                <span className="subtle">JPG or PNG · one page at a time</span>
                <span className="btn btn-primary" style={{ marginTop: 8 }}><Upload size={16} /> Choose image</span>
              </label>
              <div style={{ textAlign: 'center', marginTop: 14 }}>
                <Button variant="ghost" icon={FileImage} onClick={() => read()}>Try with a sample invoice</Button>
              </div>
            </div>
          </Card>
        )}

        {phase === 'reading' && (
          <Card>
            <div className="empty">
              <div className="empty-icon"><Loader2 size={26} className="spin" /></div>
              <h3>Reading invoice…</h3>
              <p>Finding medicine names, batch numbers and expiry dates.</p>
            </div>
          </Card>
        )}

        {phase === 'review' && (
          <div className="layout-aside">
            <Card>
              <CardHeader title="Check what we found" subtitle="Fix anything that looks wrong before adding." action={<Badge tone="brand" icon={ScanLine}>{rows.length} lines</Badge>} />
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Item</th><th>Batch</th><th>Expiry</th><th className="num">Packs</th><th className="num">Cost/unit</th><th>Match</th><th /></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.key}>
                        <td>
                          <select className="select" style={{ minWidth: 180, height: 36 }} value={r.variantId} onChange={(e) => update(r.key, { variantId: e.target.value })} aria-label="Item">
                            {carried.map((v) => <option key={v.id} value={v.id}>{v.displayName}</option>)}
                          </select>
                        </td>
                        <td><input className="input" style={{ width: 110, height: 36 }} value={r.batch} onChange={(e) => update(r.key, { batch: e.target.value })} aria-label="Batch" /></td>
                        <td><input className="input" style={{ width: 150, height: 36 }} type="date" value={r.expiry} onChange={(e) => update(r.key, { expiry: e.target.value })} aria-label="Expiry" /></td>
                        <td className="num"><input className="input" style={{ width: 70, height: 36, textAlign: 'right' }} type="number" min={1} value={r.packs} onChange={(e) => update(r.key, { packs: Math.max(1, Number(e.target.value)) })} aria-label="Packs" /></td>
                        <td className="num"><input className="input" style={{ width: 80, height: 36, textAlign: 'right' }} type="number" step="0.01" value={r.cost} onChange={(e) => update(r.key, { cost: Number(e.target.value) })} aria-label="Cost per unit" /></td>
                        <td><Badge tone={r.confidence >= 90 ? 'success' : 'warning'}>{r.confidence}%{r.confidence < 90 ? ' · check' : ''}</Badge></td>
                        <td><button className="btn btn-ghost btn-sm" aria-label="Remove line" onClick={() => setRows(rows.filter((x) => x.key !== r.key))}><Trash2 size={14} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card-foot row-between">
                <Button variant="ghost" onClick={() => setPhase('idle')}>Start over</Button>
                <Button variant="accent" icon={CheckCircle2} disabled={rows.length === 0} onClick={addAll}>Add {rows.length} batches to inventory</Button>
              </div>
            </Card>
            <Card className="aside-sticky">
              <CardHeader title="Invoice image" />
              <div className="card-body">
                {preview ? <img src={preview} alt="Uploaded invoice" style={{ width: '100%', borderRadius: 8 }} /> : (
                  <div className="sample-invoice" aria-label="Sample invoice">
                    <strong>SAMPLE DISTRIBUTOR INVOICE</strong>
                    {rows.map((r) => <div key={r.key} className="mono">{carried.find((v) => v.id === r.variantId)?.displayName} · {r.batch} · {r.packs} pk</div>)}
                  </div>
                )}
                <p className="subtle" style={{ marginTop: 10 }}>Low-confidence lines are marked “check”.</p>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
