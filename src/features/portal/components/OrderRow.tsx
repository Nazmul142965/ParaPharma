import { ChevronRight, FileText } from 'lucide-react';
import { navigate, paths } from '../../../app/router';
import type { OnlineOrder } from '../../../domain/models';
import { formatBdt, formatRelativeAge, getOrderStatusLabel } from '../../../shared/lib/format';
import { FULFILLMENT_LABEL, STATUS_TONE } from '../../../shared/lib/labels';
import { Badge } from '../../../shared/ui';

export function OrderRow({ order, nowMs }: { order: OnlineOrder; nowMs: number }) {
  return (
    <button className="list-row" onClick={() => navigate(paths.pharmacy.order(order.id))}>
      <div className="grow">
        <div className="row wrap" style={{ gap: 8 }}>
          <strong className="mono">{order.orderNumber}</strong>
          <Badge tone={STATUS_TONE[order.status]}>{getOrderStatusLabel(order.status)}</Badge>
          {order.prescriptionAttached && <Badge tone="warning" icon={FileText}>Rx</Badge>}
        </div>
        <div style={{ marginTop: 2 }}>{order.variantDisplayName} · {order.quantity} {order.unitType}{order.quantity > 1 ? 's' : ''}</div>
        <div className="subtle">{order.customerName} · {FULFILLMENT_LABEL[order.fulfillmentMethod]} · {formatRelativeAge(order.createdAt, nowMs)}</div>
      </div>
      <strong className="hide-sm">{formatBdt(order.payableTotalBdt)}</strong>
      <ChevronRight size={18} color="var(--c-ink-3)" />
    </button>
  );
}
