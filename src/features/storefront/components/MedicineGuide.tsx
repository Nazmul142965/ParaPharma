import { Info, Sparkles } from 'lucide-react';
import { MEDICINE_INFO } from '../../../data/medicineInfo';
import type { Product } from '../../../domain/models';
import { Card, CardHeader } from '../../../shared/ui';

/** "AI medicine guide": what it is used for + general cautions. Never a dose. */
export function MedicineGuide({ product }: { product: Product }) {
  const info = MEDICINE_INFO[product.id];
  if (!info) return null;
  return (
    <Card>
      <CardHeader title={<span className="row" style={{ gap: 8 }}><Sparkles size={18} color="var(--c-accent)" /> What is {product.brandName} used for?</span>} subtitle="AI medicine guide · general information" />
      <div className="card-body stack">
        <p style={{ fontSize: 15 }}>{info.usedForBn}</p>
        <div className="grid-2">
          <div className="stack-sm">
            <span className="field-label">Commonly used for</span>
            <ul className="plain-list">{info.usedFor.map((u) => <li key={u}>{u}</li>)}</ul>
          </div>
          <div className="stack-sm">
            <span className="field-label">Good to know</span>
            <ul className="plain-list">{info.cautions.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        </div>
        <p className="subtle">{info.storage}</p>
        <div className="row subtle"><Info size={14} /> We never suggest a dose or a substitute. Follow your doctor or pharmacist.</div>
      </div>
    </Card>
  );
}
