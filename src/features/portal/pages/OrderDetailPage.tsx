import { Check, ClipboardList, FileText, Lock, PackageCheck, Truck, X } from 'lucide-react';
import { useState } from 'react';
import { navigate, paths } from '../../../app/router';
import { getVariantById } from '../../../data/catalog';
import { formatBdt, formatTimestamp, getOrderStatusLabel } from '../../../shared/lib/format';
import { describeQuantity, FULFILLMENT_LABEL, STATUS_TONE } from '../../../shared/lib/labels';
import { Alert, Badge, Button, Card, CardHeader, EmptyState, Field, PageHeader } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const { state } = useApp();
  const actions = useAppActions();
  const [rxChecked, setRxChecked] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const order = state.orders.find((o) => o.id === orderId);

  if (!order) {
    return <Card><EmptyState icon={ClipboardList} title="Order not found" action={<Button onClick={() => navigate(paths.pharmacy.orders)}>All orders</Button>} /></Card>;
  }
  const variant = getVariantById(order.variantId);
  const canDecline = order.status === 'confirmed' || order.status === 'review_and_stock_confirmed';
  const dispatchLabel = order.fulfillmentMethod === 'pickup' ? 'Mark ready for pickup' : order.fulfillmentMethod === 'third_party_pilot' ? 'Hand off to rider (simulated)' : 'Send out for delivery';

  return (
    <div>
      <PageHeader
        back={{ label: 'All orders', onClick: () => navigate(paths.pharmacy.orders) }}
        title={`Order ${order.orderNumber}`}
        description={`Received ${formatTimestamp(order.createdAt)}`}
        actions={<Badge tone={STATUS_TONE[order.status]}>{getOrderStatusLabel(order.status)}</Badge>}
      />

      <div className="layout-aside">
        <div className="stack">
          {/* Next action — one clear thing to do */}
          <Card>
            <CardHeader title="Next step" />
            <div className="card-body stack">
              {order.status === 'confirmed' && (
                <>
                  <p className="muted">Check the stock on the shelf{order.prescriptionAttached ? ' and review the prescription' : ''}, then confirm.</p>
                  {order.prescriptionAttached && (
                    <label className="check">
                      <input type="checkbox" checked={rxChecked} onChange={(e) => setRxChecked(e.target.checked)} />
                      I have reviewed the prescription as authorised staff
                    </label>
                  )}
                  <div className="row wrap">
                    <Button variant="accent" icon={Check} disabled={order.prescriptionAttached && !rxChecked} onClick={() => actions.reviewOrder({ orderId: order.id, prescriptionReviewed: rxChecked || !order.prescriptionAttached })}>
                      Confirm order
                    </Button>
                  </div>
                </>
              )}
              {order.status === 'review_and_stock_confirmed' && (
                <>
                  <p className="muted">Pack the medicine and issue the invoice. Reserved stock is deducted now.</p>
                  <div><Button variant="accent" icon={PackageCheck} onClick={() => actions.invoiceOrder(order.id)}>Pack &amp; issue invoice</Button></div>
                </>
              )}
              {order.status === 'invoice_issued' && (
                <>
                  <p className="muted">Invoice <span className="mono">{order.invoiceNumber}</span> issued. {FULFILLMENT_LABEL[order.fulfillmentMethod]}.</p>
                  <div><Button variant="accent" icon={Truck} onClick={() => actions.dispatchOrder(order.id)}>{dispatchLabel}</Button></div>
                </>
              )}
              {order.status === 'dispatched' && (
                <>
                  <p className="muted">{order.simulatedTrackingId ? <>Rider ID <span className="mono">{order.simulatedTrackingId}</span>. </> : null}Mark complete once the customer has it.</p>
                  <div><Button variant="accent" icon={Check} onClick={() => actions.completeOrder(order.id)}>Mark completed</Button></div>
                </>
              )}
              {order.status === 'completed' && <Alert tone="success" title="Order completed" />}
              {order.status === 'declined' && <Alert tone="danger" title="Declined">{order.declineReason}</Alert>}

              {canDecline && !declining && (
                <div><Button variant="danger" size="sm" icon={X} onClick={() => setDeclining(true)}>Decline order</Button></div>
              )}
              {canDecline && declining && (
                <Card pad style={{ background: 'var(--c-danger-soft)', borderColor: '#f3c0c0' }}>
                  <div className="stack-sm">
                    <Field label="Reason (shown to customer)" htmlFor="decline-reason">
                      <input id="decline-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Batch damaged" />
                    </Field>
                    <div className="row">
                      <Button variant="danger" onClick={() => { actions.declineOrder({ orderId: order.id, reason }); setDeclining(false); }}>Decline &amp; release stock</Button>
                      <Button variant="ghost" onClick={() => setDeclining(false)}>Cancel</Button>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          </Card>

          {order.prescriptionAttached && (
            <Card>
              <CardHeader title="Prescription" subtitle="Visible only to authorised staff of this pharmacy" />
              <div className="card-body row">
                <span className="pill-icon"><FileText size={22} /></span>
                <div className="grow">
                  <div className="mono">{order.prescriptionFileName}</div>
                  {order.prescriptionNote && <div className="muted" style={{ fontSize: 14 }}>“{order.prescriptionNote}”</div>}
                </div>
                {order.prescriptionReviewed ? <Badge tone="success">Reviewed</Badge> : <Badge tone="warning" icon={Lock}>Needs review</Badge>}
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="History" />
            <div className="card-body">
              <ol className="timeline">
                {order.statusHistory.map((h) => (
                  <li key={h.timestamp + h.status} className={`tl-item ${h.status === 'declined' ? 'is-declined' : 'is-done'}`}>
                    <span className="tl-dot">{h.status === 'declined' ? <X size={14} /> : <Check size={14} />}</span>
                    <div>
                      <div className="tl-title">{h.label}</div>
                      <div className="subtle">{formatTimestamp(h.timestamp)}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Card>
        </div>

        <Card className="aside-sticky">
          <CardHeader title="Order" />
          <div className="card-body stack">
            <dl className="kv">
              <dt>Medicine</dt><dd>{order.variantDisplayName}</dd>
              <dt>Quantity</dt><dd>{variant ? describeQuantity(variant, order.unitType, order.quantity) : order.quantity}</dd>
              <dt>Customer</dt><dd>{order.customerName}</dd>
              <dt>Phone</dt><dd>{order.customerPhone}</dd>
              <dt>Method</dt><dd>{FULFILLMENT_LABEL[order.fulfillmentMethod]}</dd>
              <dt>Address</dt><dd>{order.deliveryAddress}</dd>
            </dl>
            <div className="divider" />
            <div className="total-row"><span>Total</span><span>{formatBdt(order.payableTotalBdt)}</span></div>
          </div>
        </Card>
      </div>
    </div>
  );
}
