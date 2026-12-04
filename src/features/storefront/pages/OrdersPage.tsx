import { ChevronRight, Package } from 'lucide-react';
import { navigate, paths } from '../../../app/router';
import { formatBdt, formatTimestamp, getOrderStatusLabel } from '../../../shared/lib/format';
import { STATUS_TONE } from '../../../shared/lib/labels';
import { Badge, Button, Card, EmptyState, PageHeader } from '../../../shared/ui';
import { useApp } from '../../../state';

export function OrdersPage() {
  const { state } = useApp();
  return (
    <div>
      <PageHeader title="My orders" description="Track your reservations and deliveries." />
      <Card>
        {state.orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="When you reserve a medicine it will show up here."
            action={<Button onClick={() => navigate(paths.search())}>Find medicine</Button>}
          />
        ) : (
          state.orders.map((o) => (
            <button key={o.id} className="list-row" onClick={() => navigate(paths.order(o.id))}>
              <span className="pill-icon" style={{ width: 40, height: 40 }}><Package size={18} /></span>
              <div className="grow">
                <div className="row wrap" style={{ gap: 8 }}>
                  <strong>{o.variantDisplayName}</strong>
                  <Badge tone={STATUS_TONE[o.status]}>{getOrderStatusLabel(o.status)}</Badge>
                </div>
                <div className="subtle">{o.orderNumber} · {o.shopName} · {formatTimestamp(o.createdAt)}</div>
              </div>
              <strong className="hide-sm">{formatBdt(o.payableTotalBdt)}</strong>
              <ChevronRight size={18} color="var(--c-ink-3)" />
            </button>
          ))
        )}
      </Card>
    </div>
  );
}
