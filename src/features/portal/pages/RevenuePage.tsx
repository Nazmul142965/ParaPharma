import { AlertTriangle, Banknote, Percent, ShoppingBag, TrendingUp } from 'lucide-react';
import { getVariantById } from '../../../data/catalog';
import { isBatchExpired } from '../../../domain/rules';
import { formatBdt, toUtcYmd } from '../../../shared/lib/format';
import { Card, CardHeader, EmptyState, PageHeader, Stat } from '../../../shared/ui';
import { useApp } from '../../../state';
import { selectAvgUnitCost, selectNowMs, selectPortalShop, selectShopSales } from '../../../state/selectors';

const DAY = 86400000;

export function RevenuePage() {
  const { state } = useApp();
  const shop = selectPortalShop(state);
  if (!shop) return null;
  const nowMs = selectNowMs(state);
  const sales = selectShopSales(state, shop.id);

  const revenue = sales.reduce((n, s) => n + s.amountBdt, 0);
  const cost = sales.reduce((n, s) => n + s.units * selectAvgUnitCost(state, shop.id, s.variantId), 0);
  const profit = revenue - cost;
  const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
  const onlineShare = revenue > 0 ? Math.round((sales.filter((s) => s.channel === 'online').reduce((n, s) => n + s.amountBdt, 0) / revenue) * 100) : 0;

  const expiredLoss = state.batches
    .filter((b) => b.shopId === shop.id && isBatchExpired(b.expiryDate, nowMs))
    .reduce((n, b) => n + b.totalUnits * b.purchaseCostPerUnitBdt, 0);

  // Last 7 days
  const days = Array.from({ length: 7 }, (_, i) => toUtcYmd(nowMs - (6 - i) * DAY));
  const byDay = days.map((d) => ({ d, v: sales.filter((s) => s.at.slice(0, 10) === d).reduce((n, s) => n + s.amountBdt, 0) }));
  const max = Math.max(1, ...byDay.map((x) => x.v));

  // Top items
  const byItem = new Map<string, { units: number; amount: number }>();
  for (const s of sales) {
    const cur = byItem.get(s.variantId) ?? { units: 0, amount: 0 };
    byItem.set(s.variantId, { units: cur.units + s.units, amount: cur.amount + s.amountBdt });
  }
  const top = [...byItem.entries()].sort((a, b) => b[1].amount - a[1].amount).slice(0, 6);

  return (
    <div>
      <PageHeader title="Revenue" description="Built from your own invoices — counter and online." />
      <div className="stack">
        <div className="grid-4">
          <Stat label="Total sales" value={formatBdt(revenue)} icon={Banknote} hint={`${sales.length} invoices`} />
          <Stat label="Gross profit" value={formatBdt(profit)} icon={TrendingUp} hint="Sales minus purchase cost" />
          <Stat label="Margin" value={`${margin}%`} icon={Percent} hint={`${onlineShare}% from online orders`} />
          <Stat label="Lost to expiry" value={formatBdt(expiredLoss)} icon={AlertTriangle} hint="Expired stock at cost" />
        </div>

        <Card>
          <CardHeader title="Last 7 days" />
          <div className="card-body">
            <div className="bars" role="img" aria-label="Daily sales for the last 7 days">
              {byDay.map((x) => (
                <div key={x.d} className="bar-col">
                  <span className="bar-val">{x.v > 0 ? formatBdt(x.v) : ''}</span>
                  <div className="bar" style={{ height: `${Math.max(2, (x.v / max) * 100)}%` }} />
                  <span className="bar-label">{x.d.slice(5)}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Top selling items" />
          {top.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="No sales yet" description="Issue a counter sale or invoice an online order." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Item</th><th className="num">Units sold</th><th className="num">Sales</th></tr></thead>
                <tbody>
                  {top.map(([id, v]) => (
                    <tr key={id}><td>{getVariantById(id)?.displayName ?? id}</td><td className="num">{v.units}</td><td className="num"><strong>{formatBdt(v.amount)}</strong></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
