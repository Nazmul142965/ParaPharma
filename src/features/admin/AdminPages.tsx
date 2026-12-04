import { BadgeCheck, Banknote, ClipboardList, Store, TriangleAlert } from 'lucide-react';
import { PRODUCT_VARIANTS, PRODUCTS } from '../../data/catalog';
import { DISTRIBUTORS } from '../../data/distributors';
import { isExcludedProduct } from '../../domain/rules';
import { formatBdt, formatRelativeAge, formatTimestamp, getOrderStatusLabel } from '../../shared/lib/format';
import { STATUS_TONE } from '../../shared/lib/labels';
import { Badge, Button, Card, CardHeader, PageHeader, Stat } from '../../shared/ui';
import { useApp, useAppActions } from '../../state';
import { selectIsShopStale, selectNowMs } from '../../state/selectors';

const SUBSCRIPTION_BDT = 600;

export function AdminOverviewPage() {
  const { state } = useApp();
  const verified = state.shops.filter((s) => s.verified).length;
  const pending = state.shops.filter((s) => s.verificationStatus === 'pending_review' || s.verificationStatus === 'unverified').length;
  const stale = state.shops.filter((s) => selectIsShopStale(state, s.id)).length;
  const gmv = state.orders.filter((o) => o.status !== 'declined').reduce((n, o) => n + o.payableTotalBdt, 0);
  const fills = state.orders.filter((o) => o.status === 'completed').length;

  return (
    <div>
      <PageHeader title="Platform overview" description="ParaPharma system admin · all pharmacies and orders" />
      <div className="stack">
        <div className="grid-4">
          <Stat label="Verified pharmacies" value={verified} icon={BadgeCheck} hint={`${pending} waiting for review`} />
          <Stat label="Subscription revenue" value={formatBdt(verified * SUBSCRIPTION_BDT)} icon={Banknote} hint={`BDT ${SUBSCRIPTION_BDT} per shop / month`} />
          <Stat label="Online orders" value={state.orders.length} icon={ClipboardList} hint={`${fills} completed · ${formatBdt(gmv)} value`} />
          <Stat label="Stale listings" value={stale} icon={TriangleAlert} hint="Not reconfirmed in 24h" />
        </div>
        <Card>
          <CardHeader title="Impact metrics (SDG 3.8)" subtitle="Tracked for the pilot" />
          <div className="card-body grid-3">
            <div><div className="stat-value">{state.orders.length ? Math.round((fills / state.orders.length) * 100) : 0}%</div><div className="subtle">Confirmed fills ÷ requests</div></div>
            <div><div className="stat-value">—</div><div className="subtle">Median minutes search → confirmation (from backend logs)</div></div>
            <div><div className="stat-value">{PRODUCTS.filter((p) => !isExcludedProduct(p)).length}</div><div className="subtle">Essential medicines in pilot basket</div></div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function AdminPharmaciesPage() {
  const { state } = useApp();
  const actions = useAppActions();
  const nowMs = selectNowMs(state);
  return (
    <div>
      <PageHeader title="Pharmacies" description="Verify licenses and watch listing freshness." />
      <Card>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Pharmacy</th><th>License</th><th>Status</th><th>Stock updated</th><th /></tr></thead>
            <tbody>
              {state.shops.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong><div className="subtle">{s.areaName}</div></td>
                  <td className="mono">{s.licenseNumber}</td>
                  <td>{s.verified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">{s.verificationStatus.replace('_', ' ')}</Badge>}</td>
                  <td>{formatRelativeAge(s.lastStockUpdateAt, nowMs)} {selectIsShopStale(state, s.id) && <Badge tone="warning">Stale</Badge>}</td>
                  <td className="num">
                    {s.verified ? (
                      <Button size="sm" variant="danger" onClick={() => actions.setVerificationStatus({ shopId: s.id, status: 'unverified' })}>Suspend</Button>
                    ) : (
                      <Button size="sm" variant="accent" onClick={() => actions.setVerificationStatus({ shopId: s.id, status: 'verified' })}>Approve</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function AdminOrdersPage() {
  const { state } = useApp();
  return (
    <div>
      <PageHeader title="All orders" description="Every online reservation across pharmacies." />
      <Card>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Order</th><th>Pharmacy</th><th>Item</th><th>Status</th><th>Placed</th><th className="num">Total</th></tr></thead>
            <tbody>
              {state.orders.map((o) => (
                <tr key={o.id}>
                  <td className="mono">{o.orderNumber}</td>
                  <td>{o.shopName}</td>
                  <td>{o.variantDisplayName}</td>
                  <td><Badge tone={STATUS_TONE[o.status]}>{getOrderStatusLabel(o.status)}</Badge></td>
                  <td className="subtle">{formatTimestamp(o.createdAt)}</td>
                  <td className="num">{formatBdt(o.payableTotalBdt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function AdminCataloguePage() {
  return (
    <div>
      <PageHeader title="Master catalogue" description="One shared medicine list. Shops set their own prices and stock." />
      <Card>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Medicine</th><th>Generic</th><th>Manufacturer</th><th>Variants</th><th>Online</th></tr></thead>
            <tbody>
              {PRODUCTS.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.brandName}</strong> {p.requiresPrescription && <Badge tone="warning">Rx</Badge>}</td>
                  <td>{p.genericName}</td>
                  <td>{p.manufacturer}</td>
                  <td>{PRODUCT_VARIANTS.filter((v) => v.productId === p.id).length}</td>
                  <td>{isExcludedProduct(p) ? <Badge tone="danger">Excluded</Badge> : <Badge tone="success">Allowed</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function AdminDistributorsPage() {
  const { state } = useApp();
  return (
    <div>
      <PageHeader title="Distributors" description="Partners pharmacies can reorder from." />
      <div className="grid-2">
        {DISTRIBUTORS.map((d) => (
          <Card key={d.id}>
            <CardHeader title={d.name} subtitle={d.phone} action={<Store size={18} color="var(--c-ink-3)" />} />
            <div className="card-body stack-sm">
              <div className="subtle">Supplies: {d.manufacturers.join(', ')}</div>
              <div className="subtle">Order cut-off {d.cutoffTime} · {d.deliveryNote}</div>
              <div><Badge tone="info">{state.purchaseOrders.filter((p) => p.distributorId === d.id).length} purchase orders</Badge></div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
