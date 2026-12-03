import { useState } from 'react';
import {
  AlertTriangle,
  Bike,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lock,
  PackageCheck,
  Receipt,
  Store,
  Truck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { OnlineOrder, OnlineOrderStatus } from '../../types/domain';
import {
  formatBdt,
  formatTimestamp,
  getOrderStatusLabel,
} from '../../utils/format';

function getStatusBadgeClass(status: OnlineOrderStatus): string {
  switch (status) {
    case 'confirmed':
      return 'badge badge-accent';
    case 'review_and_stock_confirmed':
      return 'badge badge-primary';
    case 'invoice_issued':
      return 'badge badge-primary';
    case 'dispatched':
      return 'badge badge-warning';
    case 'completed':
      return 'badge badge-success';
    case 'declined':
      return 'badge badge-danger';
  }
}

function getFulfillmentLabel(order: OnlineOrder): string {
  switch (order.fulfillmentMethod) {
    case 'pickup':
      return 'Counter Pickup';
    case 'shop_delivery':
      return 'Shop-Managed Delivery';
    case 'third_party_pilot':
      return 'Simulated Pathao Rider Pilot';
  }
}

export function OrderQueuePanel() {
  const { state, dispatch } = useApp();
  const [showAllShops, setShowAllShops] = useState(false);
  const [declineReasons, setDeclineReasons] = useState<Record<string, string>>(
    {}
  );

  const activeShop =
    state.shops.find((s) => s.id === state.activePortalShopId) ?? state.shops[0];

  const shopsWithOrders = state.shops
    .map((s) => ({
      shop: s,
      total: state.orders.filter((o) => o.shopId === s.id).length,
      pending: state.orders.filter(
        (o) =>
          o.shopId === s.id &&
          o.status !== 'completed' &&
          o.status !== 'declined'
      ).length,
    }))
    .filter((entry) => entry.total > 0);

  const visibleOrders = state.orders
    .filter((o) => (showAllShops ? true : o.shopId === activeShop.id))
    .slice()
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return (
    <div className="stack-lg">
      {/* Staff-Only Prescription Access Notice */}
      <div className="staff-notice-banner" role="note">
        <Lock size={20} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>
            Authorized Pharmacist Workspace: Patient prescription previews are
            restricted to fulfilling staff
          </strong>
          <div style={{ fontSize: '0.84rem', marginTop: 3 }}>
            All online order reservations hold FEFO batch stock until invoiced
            or declined. Declining a pre-invoice order immediately releases
            reserved stock back to public inventory.
          </div>
        </div>
      </div>

      {state.lastError && (
        <div className="alert alert-danger" role="alert">
          <AlertTriangle size={18} />
          <div style={{ flex: 1 }}>{state.lastError}</div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => dispatch({ type: 'CLEAR_ERROR' })}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter & Quick-Jump Bar */}
      <div className="card">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <div className="row-wrap">
            <button
              type="button"
              className={
                !showAllShops ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'
              }
              onClick={() => setShowAllShops(false)}
            >
              <Store size={14} />
              {activeShop.name} Orders (
              {state.orders.filter((o) => o.shopId === activeShop.id).length})
            </button>
            <button
              type="button"
              className={
                showAllShops ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'
              }
              onClick={() => setShowAllShops(true)}
            >
              All Shops ({state.orders.length})
            </button>
          </div>

          {shopsWithOrders.length > 0 && (
            <div className="row-wrap">
              <span className="field-hint">Quick jump:</span>
              {shopsWithOrders.map(({ shop, total, pending }) => (
                <button
                  key={shop.id}
                  type="button"
                  className={
                    shop.id === activeShop.id && !showAllShops
                      ? 'btn btn-soft btn-sm'
                      : 'btn btn-secondary btn-sm'
                  }
                  onClick={() => {
                    setShowAllShops(false);
                    dispatch({
                      type: 'SET_ACTIVE_PORTAL_SHOP',
                      shopId: shop.id,
                    });
                  }}
                >
                  {shop.name} ({pending > 0 ? `${pending} active` : `${total} total`})
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Order Queue Cards */}
      {visibleOrders.length === 0 ? (
        <div className="card stack-md">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">
                No Incoming Orders for{' '}
                {showAllShops ? 'Any Shop' : activeShop.name}
              </h2>
              <p className="card-subtitle">
                Place an online reservation from the Customer Storefront to
                manage prescription review, packing, invoice issuance, and
                dispatch here.
              </p>
            </div>
          </div>
          {!showAllShops && shopsWithOrders.length > 0 && (
            <div className="row-wrap">
              <span className="field-hint">
                Orders exist at other pharmacies:
              </span>
              {shopsWithOrders.map(({ shop, pending, total }) => (
                <button
                  key={shop.id}
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() =>
                    dispatch({
                      type: 'SET_ACTIVE_PORTAL_SHOP',
                      shopId: shop.id,
                    })
                  }
                >
                  Switch to {shop.name} ({pending || total})
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="stack-md">
          {visibleOrders.map((order) => {
            const reasonValue = declineReasons[order.id] ?? '';
            return (
              <article
                key={order.id}
                className="order-queue-card"
                aria-label={`Order ${order.orderNumber}`}
              >
                <div className="order-queue-top">
                  <div className="stack-sm" style={{ gap: 4 }}>
                    <div className="row-wrap">
                      <strong className="mono" style={{ fontSize: '1.05rem' }}>
                        {order.orderNumber}
                      </strong>
                      <span className={getStatusBadgeClass(order.status)}>
                        {getOrderStatusLabel(order.status)}
                      </span>
                      {order.fulfillmentMethod === 'third_party_pilot' && (
                        <span className="badge badge-accent">
                          <Bike size={13} />
                          Simulated Pathao Rider Pilot
                        </span>
                      )}
                      {order.simulatedTrackingId && (
                        <span className="badge badge-warning mono">
                          Tracking: {order.simulatedTrackingId}
                        </span>
                      )}
                      {order.invoiceNumber && (
                        <span className="badge badge-success mono">
                          Invoice: {order.invoiceNumber}
                        </span>
                      )}
                    </div>
                    <div className="field-hint">
                      Fulfilling Shop: <strong>{order.shopName}</strong> &bull;
                      Placed {formatTimestamp(order.createdAt)}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontSize: '1.15rem',
                        fontWeight: 700,
                        color: '#133458',
                      }}
                    >
                      {formatBdt(order.payableTotalBdt)}
                    </div>
                    <div className="field-hint">
                      Items {formatBdt(order.itemSubtotalBdt)} + Delivery{' '}
                      {formatBdt(order.deliveryFeeBdt)}
                    </div>
                  </div>
                </div>

                {/* 3-Column Order Metadata */}
                <div className="order-queue-meta">
                  <div className="order-meta-block">
                    <div className="order-meta-heading">Medicine &amp; Qty</div>
                    <div>
                      <strong>{order.variantDisplayName}</strong>
                    </div>
                    <div className="field-hint">
                      {order.quantity} {order.unitType}(s) &bull;{' '}
                      {order.totalUnits} total units held/sold
                    </div>
                  </div>

                  <div className="order-meta-block">
                    <div className="order-meta-heading">
                      Customer &amp; Location
                    </div>
                    <div>
                      <strong>{order.customerName}</strong> ({order.customerPhone})
                    </div>
                    <div className="field-hint">
                      {order.customerAreaName} — {order.deliveryAddress}
                    </div>
                  </div>

                  <div className="order-meta-block">
                    <div className="order-meta-heading">Fulfillment</div>
                    <div>
                      <strong>{getFulfillmentLabel(order)}</strong>
                    </div>
                    <div className="field-hint">
                      {order.simulatedTrackingId
                        ? `Simulated Rider Tracking: ${order.simulatedTrackingId}`
                        : order.fulfillmentMethod === 'third_party_pilot'
                          ? 'Pilot tracking ID assigned on dispatch'
                          : 'Managed directly by pharmacy'}
                    </div>
                  </div>
                </div>

                {/* Authorized Staff Prescription Panel */}
                {order.prescriptionAttached ? (
                  <div className="rx-staff-box">
                    <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                      <div className="row-wrap">
                        <FileText size={16} />
                        <strong>
                          Staff-Only Prescription Attachment:
                        </strong>
                        <span className="mono">
                          {order.prescriptionFileName ?? 'sample-rx-dhaka.jpg'}
                        </span>
                      </div>
                      <span
                        className={
                          order.prescriptionReviewed
                            ? 'badge badge-success'
                            : 'badge badge-warning'
                        }
                      >
                        {order.prescriptionReviewed
                          ? 'Rx Reviewed by Staff'
                          : 'Awaiting Staff Rx Review'}
                      </span>
                    </div>
                    {order.prescriptionNote && (
                      <div style={{ marginTop: 4 }}>
                        Customer note: {order.prescriptionNote}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rx-otc-box">
                    <div className="row-wrap">
                      <FileText size={15} />
                      <span>
                        <strong>Prescription Status:</strong> Not attached (OTC
                        / optional customer checkout)
                      </span>
                    </div>
                  </div>
                )}

                {/* Status History Trail */}
                <div className="order-history-mini">
                  {order.statusHistory.map((step, idx) => (
                    <span key={`${order.id}-hist-${idx}`} className="order-history-chip">
                      <strong>{step.label}</strong> &middot;{' '}
                      {formatTimestamp(step.timestamp)}
                    </span>
                  ))}
                </div>

                {/* Action Bar matching exact state machine */}
                <div className="order-actions-bar">
                  {order.status === 'confirmed' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          dispatch({
                            type: 'REVIEW_AND_CONFIRM_ORDER',
                            payload: {
                              orderId: order.id,
                              prescriptionReviewed: true,
                            },
                          })
                        }
                      >
                        <ClipboardCheck size={16} />
                        Confirm Rx &amp; Stock
                      </button>

                      <div className="decline-inline-group">
                        <input
                          type="text"
                          className="input decline-reason-input"
                          aria-label={`Decline reason for ${order.orderNumber}`}
                          placeholder="Optional decline reason..."
                          value={reasonValue}
                          onChange={(e) =>
                            setDeclineReasons((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-danger-outline"
                          onClick={() =>
                            dispatch({
                              type: 'DECLINE_ORDER',
                              payload: {
                                orderId: order.id,
                                reason: reasonValue.trim() || undefined,
                              },
                            })
                          }
                        >
                          <XCircle size={16} />
                          Decline &amp; Release Stock
                        </button>
                      </div>
                    </>
                  )}

                  {order.status === 'review_and_stock_confirmed' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          dispatch({
                            type: 'ISSUE_ORDER_INVOICE',
                            orderId: order.id,
                          })
                        }
                      >
                        <Receipt size={16} />
                        Pack &amp; Issue Invoice
                      </button>

                      <div className="decline-inline-group">
                        <input
                          type="text"
                          className="input decline-reason-input"
                          aria-label={`Decline reason for ${order.orderNumber}`}
                          placeholder="Optional decline reason..."
                          value={reasonValue}
                          onChange={(e) =>
                            setDeclineReasons((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-danger-outline"
                          onClick={() =>
                            dispatch({
                              type: 'DECLINE_ORDER',
                              payload: {
                                orderId: order.id,
                                reason: reasonValue.trim() || undefined,
                              },
                            })
                          }
                        >
                          <XCircle size={16} />
                          Decline &amp; Release Stock
                        </button>
                      </div>
                    </>
                  )}

                  {order.status === 'invoice_issued' && (
                    <div className="row-wrap">
                      <button
                        type="button"
                        className="btn btn-accent"
                        onClick={() =>
                          dispatch({
                            type: 'DISPATCH_ORDER',
                            orderId: order.id,
                          })
                        }
                      >
                        <Truck size={16} />
                        Dispatch / Rider Handoff
                      </button>
                      <span className="field-hint">
                        Invoice {order.invoiceNumber} issued; reserved stock
                        converted to final sale.
                      </span>
                    </div>
                  )}

                  {order.status === 'dispatched' && (
                    <div className="row-wrap">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          dispatch({
                            type: 'COMPLETE_ORDER',
                            orderId: order.id,
                          })
                        }
                      >
                        <PackageCheck size={16} />
                        Mark Completed
                      </button>
                      <span className="field-hint">
                        {order.simulatedTrackingId
                          ? `Pathao Pilot Tracking ${order.simulatedTrackingId} active.`
                          : 'Order handed over for fulfillment.'}
                      </span>
                    </div>
                  )}

                  {order.status === 'completed' && (
                    <div className="row-wrap">
                      <span className="badge badge-success">
                        <CheckCircle2 size={14} />
                        Completed
                      </span>
                      <span className="field-hint">
                        Invoice {order.invoiceNumber}
                        {order.simulatedTrackingId
                          ? ` • Tracking ${order.simulatedTrackingId}`
                          : ''}
                        {' • '}Finalized {formatTimestamp(order.updatedAt)}
                      </span>
                    </div>
                  )}

                  {order.status === 'declined' && (
                    <div className="row-wrap">
                      <span className="badge badge-danger">
                        <XCircle size={14} />
                        Declined &amp; Stock Released
                      </span>
                      <span className="field-hint">
                        {order.declineReason ||
                          'Declined by pharmacist; reserved stock released.'}
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
