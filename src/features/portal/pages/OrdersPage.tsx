import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import type { OnlineOrderStatus } from '../../../domain/models';
import { Card, EmptyState, PageHeader } from '../../../shared/ui';
import { useApp } from '../../../state';
import { selectNowMs, selectPortalOrders } from '../../../state/selectors';
import { OrderRow } from '../components/OrderRow';

const TABS: Array<{ key: string; label: string; statuses: OnlineOrderStatus[] }> = [
  { key: 'new', label: 'New', statuses: ['confirmed'] },
  { key: 'pack', label: 'To pack', statuses: ['review_and_stock_confirmed'] },
  { key: 'dispatch', label: 'To dispatch', statuses: ['invoice_issued'] },
  { key: 'out', label: 'Out for delivery', statuses: ['dispatched'] },
  { key: 'done', label: 'Completed', statuses: ['completed'] },
  { key: 'declined', label: 'Declined', statuses: ['declined'] },
];

export function OrdersPage() {
  const { state } = useApp();
  const [tab, setTab] = useState('new');
  const orders = selectPortalOrders(state);
  const nowMs = selectNowMs(state);
  const active = TABS.find((t) => t.key === tab)!;
  const list = orders.filter((o) => active.statuses.includes(o.status));

  return (
    <div>
      <PageHeader title="Online orders" description="Review, pack and dispatch reservations from customers." />
      <div className="status-tabs" role="tablist">
        {TABS.map((t) => {
          const n = orders.filter((o) => t.statuses.includes(o.status)).length;
          return (
            <button key={t.key} role="tab" aria-selected={t.key === tab} className={`status-tab ${t.key === tab ? 'is-active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label} <span className="count">{n}</span>
            </button>
          );
        })}
      </div>
      <Card>
        {list.length === 0 ? (
          <EmptyState icon={ClipboardList} title={`No ${active.label.toLowerCase()} orders`} />
        ) : (
          list.map((o) => <OrderRow key={o.id} order={o} nowMs={nowMs} />)
        )}
      </Card>
    </div>
  );
}
