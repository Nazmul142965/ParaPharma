import { FileText, Loader2, ScanLine } from 'lucide-react';
import { useState } from 'react';
import { navigate, paths } from '../../../app/router';
import { Card } from '../../../shared/ui';

const SAMPLE = [
  { productId: 'prod-napa', text: 'Napa 500mg' },
  { productId: 'prod-seclo', text: 'Seclo 20mg' },
];

/** Round 1 mockup: read medicine names from a prescription photo (simulated). */
export function PrescriptionScan() {
  const [phase, setPhase] = useState<'idle' | 'reading' | 'done'>('idle');
  const start = () => {
    setPhase('reading');
    setTimeout(() => setPhase('done'), 1200);
  };
  return (
    <Card pad>
      <div className="row wrap">
        <span className="pill-icon"><FileText size={22} /></span>
        <div className="grow">
          <h3>Have a prescription?</h3>
          <p className="subtle">Snap a photo and we’ll find the medicines on it. You still confirm each strength.</p>
        </div>
        {phase === 'idle' && (
          <label className="btn btn-secondary">
            <ScanLine size={16} /> Scan prescription
            <input type="file" accept="image/*" capture="environment" hidden onChange={start} />
          </label>
        )}
        {phase === 'idle' && <button className="btn btn-ghost btn-sm" onClick={start}>Try sample</button>}
        {phase === 'reading' && <span className="row subtle"><Loader2 size={16} className="spin" /> Reading…</span>}
      </div>
      {phase === 'done' && (
        <div style={{ marginTop: 14 }}>
          <div className="subtle" style={{ marginBottom: 8 }}>Found on prescription (demo):</div>
          <div className="chips">
            {SAMPLE.map((m) => (
              <button key={m.productId} className="chip" onClick={() => navigate(paths.medicine(m.productId))}>{m.text} →</button>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
