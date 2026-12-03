import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  Package,
  Search,
  Store,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { OnlineOrderStatus } from '../../types/domain';
import {
  formatBdt,
  formatTimestamp,
  getOrderStatusLabel,
} from '../../utils/format';

const TRACKING_STEPS: Array<{
  status: Exclude<OnlineOrderStatus, 'declined'>;
  title: string;
  subtitle: string;
}> = [
  {
    status: 'confirmed',
    title: 'Order Confirmed',
    subtitle: 'Stock reserved (FEFO)',
  },
  {
    status: 'review_and_stock_confirmed',
    title: 'Prescription Review & Stock Confirmation',
    subtitle: 'Pharmacist verified',
  },
  {
    status: 'invoice_issued',
    title: 'Invoice Issued',
    subtitle: 'Packed & billed',
  },
  {
    status: 'dispatched',
    title: 'Dispatched / Handoff',
    subtitle: 'Ready or on the way',
  },
  {
    status: 'completed',
    title: 'Completed',
    subtitle: 'Fulfilled',
  },
];

function getStepIndex(status: OnlineOrderStatus): number {
  return TRACKING_STEPS.findIndex((s) => s.status === status);
}

export function OrderTrackingView() {
  const { state, dispatch } = useApp();

  const activeOrder =
    state.orders.find((o) => o.id === state.activeOrderId) ?? state.orders[0];

  if (!activeOrder) {
    return (
      <div className="card stack-md">
        <div className="row-wrap">
          <Package size={22} color="var(--color-primary)" />
          <h2 className="card-title">No Online Reservations Yet</h2>
        </div>
        <p className="card-subtitle">
          Search for a medicine in Dhaka, compare nearby verified pharmacies, and
          reserve stock at checkout to track your order live here.
        </p>
        <div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              dispatch({ type: 'SET_STOREFRONT_VIEW', view: 'search' })
            }
          >
            <Search size={16} />
            Search Medicines
          </button>
        </div>
      </div>
    );
  }

  const currentIdx = getStepIndex(activeOrder.status);
  const isDeclined = activeOrder.status === 'declined';

  const openPortalForOrder = () => {
    dispatch({ type: 'SET_ACTIVE_PORTAL_SHOP', shopId: activeOrder.shopId });
    dispatch({ type: 'SET_PORTAL_TAB', tab: 'orders' });
    dispatch({ type: 'SET_PORTAL_MODE', mode: 'portal' });
  };

  return (
    <div className="stack-lg">
      {/* Order Switcher when multiple orders exist */}
      {state.orders.length > 1 && (
        <section className="card stack-sm" aria-label="Switch active order">
          <span className="field-label">Your Reservations ({state.orders.length})</span>
          <div className="row-wrap">
            {state.orders.map((order) => (
              <button
                key={order.id}
                type="button"
                className={`btn btn-sm ${
                  order.id === activeOrder.id ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() =>
                  dispatch({ type: 'SET_ACTIVE_ORDER', orderId: order.id })
                }
              >
                {order.orderNumber} — {order.variantDisplayName} (
                {getOrderStatusLabel(order.status)})
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Active Order Header Card */}
      <section className="card stack-md" aria-label="Active order summary">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="stack-sm" style={{ gap: 4 }}>
            <div className="row-wrap">
              <span className="badge badge-primary mono">
                Order {activeOrder.orderNumber}
              </span>
              <span
                className={`badge ${
                  isDeclined
                    ? 'badge-danger'
                    : activeOrder.status === 'completed'
                      ? 'badge-success'
                      : 'badge-accent'
                }`}
              >
                {getOrderStatusLabel(activeOrder.status)}
              </span>
              {activeOrder.invoiceNumber && (
                <span className="badge badge-success mono">
                  <FileCheck2 size={13} />
                  Invoice: {activeOrder.invoiceNumber}
                </span>
              )}
              {activeOrder.simulatedTrackingId && (
                <span className="badge badge-accent mono">
                  <Bike size={13} />
                  Pathao Pilot ID: {activeOrder.simulatedTrackingId}
                </span>
              )}
            </div>
            <h1 className="card-title" style={{ fontSize: '1.25rem' }}>
              {activeOrder.variantDisplayName}
            </h1>
            <p className="card-subtitle">
              {activeOrder.shopName} • {activeOrder.quantity} {activeOrder.unitType}
              (s) ({activeOrder.totalUnits} units) • Total:{' '}
              <strong>{formatBdt(activeOrder.payableTotalBdt)}</strong>
            </p>
          </div>

          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={openPortalForOrder}
            >
              <Store size={15} />
              Open Pharmacist Portal to Advance Order
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                dispatch({ type: 'SET_STOREFRONT_VIEW', view: 'search' })
              }
            >
              <ArrowLeft size={15} />
              New Medicine Search
            </button>
          </div>
        </div>

        {/* Declined Banner */}
        {isDeclined && (
          <div className="alert alert-danger" role="alert">
            <XCircle size={20} />
            <div className="stack-sm" style={{ gap: 2 }}>
              <strong>Declined — Reserved Stock Released</strong>
              <span>
                {activeOrder.declineReason ||
                  'This order was declined and all FEFO-reserved units were returned to available inventory.'}
              </span>
            </div>
          </div>
        )}

        {/* 5-Step Progress Tracker */}
        {!isDeclined && (
          <div className="tracking-timeline" aria-label="Order progress steps">
            {TRACKING_STEPS.map((step, index) => {
              const isComplete =
                activeOrder.status === 'completed'
                  ? index <= currentIdx
                  : index < currentIdx;
              const isCurrent =
                activeOrder.status !== 'completed' && index === currentIdx;

              return (
                <div
                  key={step.status}
                  className={`track-step ${isComplete ? 'is-complete' : ''} ${
                    isCurrent ? 'is-current' : ''
                  }`}
                >
                  <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                    <span className="track-step-num">
                      {isComplete ? <CheckCircle2 size={14} /> : index + 1}
                    </span>
                    {isCurrent && (
                      <span className="badge badge-primary">Current</span>
                    )}
                  </div>
                  <strong style={{ fontSize: '0.86rem', lineHeight: 1.25 }}>
                    {step.title}
                  </strong>
                  <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                    {step.subtitle}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Order Metadata Grid */}
        <div className="grid-3">
          <div className="card-muted stack-sm" style={{ gap: 4 }}>
            <span className="shop-fact-label">Fulfillment</span>
            <strong>
              {activeOrder.fulfillmentMethod === 'pickup'
                ? 'Pickup at Pharmacy'
                : activeOrder.fulfillmentMethod === 'third_party_pilot'
                  ? 'Pathao Pilot (Simulated)'
                  : 'Shop-Managed Delivery'}
            </strong>
            <span className="text-muted" style={{ fontSize: '0.82rem' }}>
              {activeOrder.deliveryAddress}
            </span>
          </div>

          <div className="card-muted stack-sm" style={{ gap: 4 }}>
            <span className="shop-fact-label">Pricing Breakdown</span>
            <span>
              Subtotal: <strong>{formatBdt(activeOrder.itemSubtotalBdt)}</strong>
            </span>
            <span>
              Delivery:{' '}
              <strong>
                {activeOrder.deliveryFeeBdt === 0
                  ? 'Free (BDT 0)'
                  : formatBdt(activeOrder.deliveryFeeBdt)}
              </strong>
            </span>
            <span>
              Payable Total: <strong>{formatBdt(activeOrder.payableTotalBdt)}</strong>
            </span>
          </div>

          <div className="card-muted stack-sm" style={{ gap: 4 }}>
            <span className="shop-fact-label">Customer &amp; Rx Status</span>
            <strong>
              {activeOrder.customerName} ({activeOrder.customerPhone})
            </strong>
            <span className="text-muted" style={{ fontSize: '0.82rem' }}>
              {activeOrder.prescriptionAttached
                ? `Rx attached (${activeOrder.prescriptionFileName || 'sample'}) — ${
                    activeOrder.prescriptionReviewed
                      ? 'Reviewed by staff'
                      : 'Pending staff review'
                  }`
                : 'No prescription file attached'}
            </span>
          </div>
        </div>
      </section>

      {/* Status History Timeline */}
      <section className="card stack-md" aria-label="Order status history">
        <div className="row-wrap">
          <ClipboardList size={18} color="var(--color-primary)" />
          <h2 className="card-title">Status History &amp; Audit Timestamps</h2>
        </div>
        <div className="history-list">
          {activeOrder.statusHistory.map((item, idx) => (
            <div key={`${item.status}-${idx}`} className="history-row">
              <div className="row-wrap">
                <span className="badge badge-primary">
                  {getOrderStatusLabel(item.status)}
                </span>
                <strong>{item.label}</strong>
              </div>
              <span className="text-muted mono" style={{ fontSize: '0.8rem' }}>
                <Clock
                  size={13}
                  style={{ verticalAlign: 'middle', marginRight: 5 }}
                />
                {formatTimestamp(item.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
