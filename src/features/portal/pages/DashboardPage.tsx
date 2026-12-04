import { AlertTriangle, Boxes, CalendarClock, ClipboardList, PackagePlus, RefreshCw, Receipt, ShoppingCart } from 'lucide-react';
import { navigate, paths } from '../../../app/router';
import { getVariantById } from '../../../data/catalog';
import { isBatchExpired } from '../../../domain/rules';
import { toUtcYmd } from '../../../shared/lib/format';
import { formatRelativeAge } from '../../../shared/lib/format';
import { Alert, Button, Card, CardHeader, EmptyState, PageHeader, Stat } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectIsShopStale, selectNowMs, selectPortalCounterInvoices, selectPortalOrders, selectPortalShop, selectShopInventory } from '../../../state/selectors';
import { OrderRow } from '../components/OrderRow';

export function DashboardPage() {
  const { state } = useApp();
  const actions = useAppActions();
  const shop = selectPortalShop(state);
  if (!shop) return null;

  const nowMs = selectNowMs(state);
  const orders = selectPortalOrders(state);
  const newOrders = orders.filter((o) => o.status === 'confirmed');
  const inProgress = orders.filter((o) => ['review_and_stock_confirmed', 'invoice_issued', 'dispatched'].includes(o.status));
  const inventory = selectShopInventory(state, shop.id);
  const outOfStock = inventory.filter((r) => r.available === 0).length;
  const soon = toUtcYmd(nowMs + 30 * 86400000);
  const expiringSoon = inventory.filter((r) => r.earliestExpiry && r.earliestExpiry <= soon).length;
  const stale = selectIsShopStale(state, shop.id);
  const soon60 = toUtcYmd(nowMs + 60 * 86400000);
  const expiringBatches = state.batches
    .filter((b) => b.shopId === shop.id && !isBatchExpired(b.expiryDate, nowMs) && b.expiryDate <= soon60 && b.totalUnits > 0)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
    .slice(0, 5);
  const counterCount = selectPortalCounterInvoices(state).length;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="What needs your attention today."
        actions={
          <>
            <Button variant="secondary" icon={PackagePlus} onClick={() => navigate(paths.pharmacy.receive)}>Receive stock</Button>
            <Button icon={ShoppingCart} onClick={() => navigate(paths.pharmacy.counter)}>New counter sale</Button>
          </>
        }
      />

      <div className="stack">
        {stale ? (
          <Alert
            tone="warning"
            title="Customers see your listing as out of date"
            action={<Button size="sm" icon={RefreshCw} onClick={() => actions.reconfirmStock(shop.id)}>Reconfirm stock</Button>}
          >
            Stock was last updated {formatRelativeAge(shop.lastStockUpdateAt, nowMs)}. Reconfirm so customers trust your availability.
          </Alert>
        ) : (
          <Alert tone="success" title="Stock listing is fresh">
            Last updated {formatRelativeAge(shop.lastStockUpdateAt, nowMs)}.
          </Alert>
        )}
        {!shop.verified && (
          <Alert tone="warning" title="Not visible to customers yet" action={<Button size="sm" variant="secondary" onClick={() => navigate(paths.pharmacy.verification)}>Go to verification</Button>}>
            Your pharmacy must be verified before it appears in search.
          </Alert>
        )}

        <div className="grid-4">
          <Stat label="New orders" value={newOrders.length} icon={ClipboardList} hint="Waiting for your review" />
          <Stat label="In progress" value={inProgress.length} icon={Receipt} hint="Confirmed, packed or dispatched" />
          <Stat label="Out of stock" value={outOfStock} icon={Boxes} hint={`of ${inventory.length} items you sell`} />
          <Stat label="Expiring ≤ 30 days" value={expiringSoon} icon={CalendarClock} hint={`${counterCount} counter invoices issued`} />
        </div>

        <Card>
          <CardHeader
            title="Orders waiting for you"
            action={<Button size="sm" variant="ghost" onClick={() => navigate(paths.pharmacy.orders)}>View all</Button>}
          />
          {newOrders.length === 0 && inProgress.length === 0 ? (
            <EmptyState icon={ClipboardList} title="You're all caught up" description="New online orders will appear here." />
          ) : (
            [...newOrders, ...inProgress].slice(0, 6).map((o) => <OrderRow key={o.id} order={o} nowMs={nowMs} />)
          )}
        </Card>

        {expiringBatches.length > 0 && (
          <Card>
            <CardHeader title="Expiring within 60 days" subtitle="Sell these first, or return them to the distributor" action={<Button size="sm" variant="ghost" onClick={() => navigate(paths.pharmacy.inventory)}>Inventory</Button>} />
            {expiringBatches.map((b) => (
              <div key={b.id} className="list-row">
                <CalendarClock size={18} color="var(--c-warning)" />
                <div className="grow">
                  <strong>{getVariantById(b.variantId)?.displayName}</strong>
                  <div className="subtle">Batch {b.batchNumber} · {b.totalUnits - b.reservedUnits} units left</div>
                </div>
                <span className="badge badge-warning">Expires {b.expiryDate}</span>
              </div>
            ))}
          </Card>
        )}

        {outOfStock > 0 && (
          <Alert tone="info" title={`${outOfStock} item${outOfStock > 1 ? 's are' : ' is'} out of stock`} action={<Button size="sm" variant="secondary" icon={AlertTriangle} onClick={() => navigate(paths.pharmacy.inventory)}>View inventory</Button>}>
            Customers can't find these at your shop until you receive new stock.
          </Alert>
        )}
      </div>
    </div>
  );
}
