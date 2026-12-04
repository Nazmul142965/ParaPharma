import { BadgeCheck, Clock, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Alert, Badge, Button, Card, CardHeader, Field, PageHeader } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectPortalShop } from '../../../state/selectors';

export function VerificationPage() {
  const { state } = useApp();
  const actions = useAppActions();
  const shop = selectPortalShop(state);
  const [license, setLicense] = useState('');
  const [note, setNote] = useState('');
  if (!shop) return null;

  const status = shop.verificationStatus;
  return (
    <div style={{ maxWidth: 720 }}>
      <PageHeader title="Verification" description="Only verified pharmacies appear in customer search." />
      <div className="stack">
        <Card pad>
          <div className="row">
            <span className="pill-icon">{status === 'verified' ? <BadgeCheck size={22} /> : status === 'pending_review' ? <Clock size={22} /> : <ShieldAlert size={22} />}</span>
            <div className="grow">
              <h3>{status === 'verified' ? 'Your pharmacy is verified' : status === 'pending_review' ? 'Under review' : 'Not verified yet'}</h3>
              <p className="muted" style={{ fontSize: 14 }}>License: <span className="mono">{shop.licenseNumber}</span>{shop.verificationNote ? ` · ${shop.verificationNote}` : ''}</p>
            </div>
            <Badge tone={status === 'verified' ? 'success' : 'warning'}>{status.replace('_', ' ')}</Badge>
          </div>
        </Card>

        {status !== 'verified' && (
          <Card>
            <CardHeader title="Submit your DGDA license" />
            <div className="card-body stack">
              <Field label="DGDA retail license number" htmlFor="v-lic"><input id="v-lic" className="input" placeholder={shop.licenseNumber} value={license} onChange={(e) => setLicense(e.target.value)} /></Field>
              <Field label="Note for reviewer (optional)" htmlFor="v-note"><textarea id="v-note" className="textarea" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            </div>
            <div className="card-foot row-between">
              <span />
              <Button onClick={() => actions.submitVerification({ shopId: shop.id, licenseNumber: license, verificationNote: note })}>Submit for review</Button>
            </div>
          </Card>
        )}

        <Alert tone="info" title="Demo only: reviewer controls" action={
          <div className="row">
            <Button size="sm" variant="secondary" onClick={() => actions.setVerificationStatus({ shopId: shop.id, status: 'verified' })}>Approve</Button>
            <Button size="sm" variant="ghost" onClick={() => actions.setVerificationStatus({ shopId: shop.id, status: 'unverified' })}>Revoke</Button>
          </div>
        }>
          In production a ParaPharma admin approves after checking the license.
        </Alert>
      </div>
    </div>
  );
}
