import { Check, Package, Store, X } from 'lucide-react';
import { navigate, paths } from '../../../app/router';
import { getVariantById } from '../../../data/catalog';
import { formatBdt, formatTimestamp, getOrderStatusLabel } from '../../../shared/lib/format';
import { describeQuantity, FULFILLMENT_LABEL, ORDER_STEPS, STATUS_TONE, stepIndex } from '../../../shared/lib/labels';
import { Alert, Badge, Button, Card, CardHeader, EmptyState, PageHeader } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const { state } = useApp();
  const actions = useAppActions();
  const order = state.orders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <Card>
        <EmptyState icon={Package} title="Order not found" action={<Button onClick={() => navigate(paths.orders)}>My orders</Button>} />
      </Card>
    );
  }

  const variant = getVariantById(order.variantId);
  const declined = order.status === 'declined';
  const current = stepIndex(order.status);
  const timeOf = (status: string) => order.statusHistory.find((h) => h.status === status);

  return (
    <div>
      <PageHeader
        back={{ label: 'My orders', onClick: () => navigate(paths.orders) }}
        title={`Order ${order.orderNumber}`}
        description={`Placed ${formatTimestamp(order.createdAt)} · ${order.shopName}`}
        actions={<Badge tone={STATUS_TONE[order.status]}>{getOrderStatusLabel(order.status)}</Badge>}
      />

      <div className="layout-aside">
        <div className="stack">
          {declined && (
            <Alert tone="danger" title="This order was declined">
              {order.declineReason} Your reserved stock was released — you can reserve at another pharmacy.
            </Alert>
          )}
          <Card>
            <CardHeader title="Progress" />
            <div className="card-body">
              <ol className="timeline">
                {ORDER_STEPS.map((s, i) => {
                  const h = timeOf(s.status);
                  const done = !declined && i <= current;
                  const isCurrent = !declined && i === current + 1;
                  return (
                    <li key={s.status} className={`tl-item ${done ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}>
                      <span className="tl-dot">{done ? <Check size={14} /> : i + 1}</span>
                      <div>
                        <div className="tl-title">{h?.label ?? s.title}</div>
                        <div className="subtle">{h ? formatTimestamp(h.timestamp) : s.text}</div>
                      </div>
                    </li>
                  );
                })}
                {declined && (
                  <li className="tl-item is-declined">
                    <span className="tl-dot"><X size={14} /></span>
                    <div>
                      <div className="tl-title">Declined</div>
                      <div className="subtle">{formatTimestamp(order.updatedAt)}</div>
                    </div>
                  </li>
                )}
              </ol>
            </div>
          </Card>

          <Alert
            tone="info"
            title="Demo tip"
            action={
              <Button size="sm" variant="secondary" icon={Store} onClick={() => { actions.setActivePortalShop(order.shopId); navigate(paths.pharmacy.order(order.id)); }}>
                Open as pharmacist
              </Button>
            }
          >
            Advance this order from the pharmacy side to see the tracking update live.
          </Alert>
        </div>

        <Card className="aside-sticky">
          <CardHeader title="Details" />
          <div className="card-body stack">
            <dl className="kv">
              <dt>Medicine</dt><dd>{order.variantDisplayName}</dd>
              <dt>Quantity</dt><dd>{variant ? describeQuantity(variant, order.unitType, order.quantity) : order.quantity}</dd>
              <dt>Method</dt><dd>{FULFILLMENT_LABEL[order.fulfillmentMethod]}</dd>
              <dt>Address</dt><dd>{order.deliveryAddress}</dd>
              {order.invoiceNumber && (<><dt>Invoice</dt><dd className="mono">{order.invoiceNumber}</dd></>)}
              {order.simulatedTrackingId && (<><dt>Rider ID</dt><dd className="mono">{order.simulatedTrackingId}</dd></>)}
            </dl>
            <div className="divider" />
            <dl className="kv">
              <dt>Medicine</dt><dd>{formatBdt(order.itemSubtotalBdt)}</dd>
              <dt>Delivery</dt><dd>{order.deliveryFeeBdt === 0 ? 'Free' : formatBdt(order.deliveryFeeBdt)}</dd>
            </dl>
            <div className="total-row"><span>Total</span><span>{formatBdt(order.payableTotalBdt)}</span></div>
          </div>
        </Card>
      </div>
    </div>
  );
}
