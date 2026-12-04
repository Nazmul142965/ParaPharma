import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Alert, Button, Card, CardHeader, Field, PageHeader } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectPortalShop } from '../../../state/selectors';

export function ProfilePage() {
  const { state } = useApp();
  const actions = useAppActions();
  const shop = selectPortalShop(state);
  const [form, setForm] = useState(() => shop ? { ...shop } : null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { setForm(shop ? { ...shop } : null); setSaved(false); }, [shop?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!shop || !form) return null;

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => { setForm({ ...form, [k]: v }); setSaved(false); };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    actions.updateShopProfile({
      shopId: shop.id, name: form.name, address: form.address, openingHours: form.openingHours, isOpen: form.isOpen,
      serviceRadiusKm: form.serviceRadiusKm, deliveryFeeBdt: form.deliveryFeeBdt, freeDelivery: form.freeDelivery,
      supportsPickup: form.supportsPickup, supportsShopDelivery: form.supportsShopDelivery, supportsThirdPartyRider: form.supportsThirdPartyRider,
    });
    setSaved(true);
  };

  return (
    <form onSubmit={save} style={{ maxWidth: 760 }}>
      <PageHeader title="Shop profile" description="What customers see about your pharmacy." actions={<Button type="submit" icon={Save}>Save changes</Button>} />
      <div className="stack">
        {saved && <Alert tone="success" title="Profile saved" />}
        <Card>
          <CardHeader title="Basic information" />
          <div className="card-body stack">
            <Field label="Pharmacy name" htmlFor="p-name"><input id="p-name" className="input" value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label="Street address" htmlFor="p-addr"><input id="p-addr" className="input" value={form.address} onChange={(e) => set('address', e.target.value)} /></Field>
            <div className="grid-2">
              <Field label="Opening hours" htmlFor="p-hours"><input id="p-hours" className="input" value={form.openingHours} onChange={(e) => set('openingHours', e.target.value)} /></Field>
              <div className="field">
                <span className="field-label">Currently</span>
                <label className="check" style={{ height: 42, alignItems: 'center' }}>
                  <input type="checkbox" checked={form.isOpen} onChange={(e) => set('isOpen', e.target.checked)} /> Open for orders
                </label>
              </div>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Delivery policy" />
          <div className="card-body stack">
            <label className="check"><input type="checkbox" checked={form.supportsPickup} onChange={(e) => set('supportsPickup', e.target.checked)} /> Customers can pick up at the counter</label>
            <label className="check"><input type="checkbox" checked={form.supportsShopDelivery} onChange={(e) => set('supportsShopDelivery', e.target.checked)} /> We deliver ourselves</label>
            <label className="check"><input type="checkbox" checked={form.supportsThirdPartyRider} onChange={(e) => set('supportsThirdPartyRider', e.target.checked)} /> Allow rider handoff (Pathao pilot)</label>
            <div className="grid-2">
              <Field label="Service radius (km)" htmlFor="p-radius"><input id="p-radius" type="number" step="0.5" min={0.5} className="input" value={form.serviceRadiusKm} onChange={(e) => set('serviceRadiusKm', Number(e.target.value))} /></Field>
              <Field label="Delivery fee (BDT)" htmlFor="p-fee" hint={form.freeDelivery ? 'Free delivery is on' : undefined}>
                <input id="p-fee" type="number" min={0} className="input" disabled={form.freeDelivery} value={form.deliveryFeeBdt} onChange={(e) => set('deliveryFeeBdt', Number(e.target.value))} />
              </Field>
            </div>
            <label className="check"><input type="checkbox" checked={form.freeDelivery} onChange={(e) => set('freeDelivery', e.target.checked)} /> Offer free delivery (you cover the cost)</label>
          </div>
        </Card>
      </div>
    </form>
  );
}
