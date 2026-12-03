import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  PackagePlus,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { PRODUCT_VARIANTS, getVariantById } from '../../data/catalog';
import { useApp } from '../../store/AppContext';
import type { PackUnitType } from '../../types/domain';
import {
  formatBdt,
  formatRelativeAge,
  formatTimestamp,
  getOrderStatusLabel,
  toUtcYmd,
} from '../../utils/format';
import {
  computeItemPriceBdt,
  convertToUnits,
  getAvailableUnits,
  isBatchExpired,
  isListingStale,
} from '../../utils/inventory';

const DAY_MS = 24 * 60 * 60 * 1000;

export function InventoryCounterPanel() {
  const { state, dispatch } = useApp();
  const shop =
    state.shops.find((s) => s.id === state.activePortalShopId) ?? state.shops[0];

  const nowMs = Math.max(Date.now(), state.referenceNowMs);
  const isStale = isListingStale(shop.lastStockUpdateAt, nowMs);

  const pricedVariantIds = Object.keys(shop.pricing);
  const defaultVariantId = pricedVariantIds.includes('var-napa-500-tab')
    ? 'var-napa-500-tab'
    : pricedVariantIds[0] ?? PRODUCT_VARIANTS[0].id;

  // Counter Invoice Form State
  const [invoiceVariantId, setInvoiceVariantId] = useState(defaultVariantId);
  const [invoiceUnitType, setInvoiceUnitType] = useState<PackUnitType>('pack');
  const [invoiceQuantity, setInvoiceQuantity] = useState('1');
  const [customerNote, setCustomerNote] = useState('');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Receive Stock Batch Form State
  const [receiveVariantId, setReceiveVariantId] = useState(defaultVariantId);
  const [batchNumber, setBatchNumber] = useState('BEX-NEW-2501');
  const [expiryDate, setExpiryDate] = useState(toUtcYmd(nowMs + 180 * DAY_MS));
  const [purchaseUnitLabel, setPurchaseUnitLabel] = useState('Box (100 tablets)');
  const [purchaseCostPerUnitBdt, setPurchaseCostPerUnitBdt] = useState('0.85');
  const [saleUnitLabel, setSaleUnitLabel] = useState('tablet / strip / pack');
  const [receiveTotalUnits, setReceiveTotalUnits] = useState('100');

  useEffect(() => {
    const shopPriced = Object.keys(shop.pricing);
    const preferred = shopPriced.includes('var-napa-500-tab')
      ? 'var-napa-500-tab'
      : shopPriced[0] ?? PRODUCT_VARIANTS[0].id;
    setInvoiceVariantId(preferred);
    setReceiveVariantId(preferred);
    setInvoiceUnitType('pack');
    setInvoiceQuantity('1');
    setCustomerNote('');
    setActionMessage(null);
  }, [shop.id, shop.pricing]);

  const selectedInvoiceVariant =
    getVariantById(invoiceVariantId) ?? PRODUCT_VARIANTS[0];
  const effectiveUnitType: PackUnitType =
    selectedInvoiceVariant.supportsUnitSelection ? invoiceUnitType : 'pack';
  const parsedQty = Math.max(1, Math.floor(Number(invoiceQuantity) || 1));
  const invoicePricing = shop.pricing[selectedInvoiceVariant.id];
  const requestedUnits = convertToUnits(
    selectedInvoiceVariant,
    effectiveUnitType,
    parsedQty
  );
  const invoiceStock = getAvailableUnits(
    shop.id,
    selectedInvoiceVariant.id,
    state.batches,
    nowMs
  );
  const estimatedPayableBdt = invoicePricing
    ? computeItemPriceBdt(invoicePricing, effectiveUnitType, parsedQty)
    : 0;

  // Shop B last-pack demo state
  const shopBNapaStock =
    shop.id === 'shop-b'
      ? getAvailableUnits('shop-b', 'var-napa-500-tab', state.batches, nowMs)
      : null;

  const shopBatches = state.batches
    .filter((b) => b.shopId === shop.id)
    .slice()
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  const shopCounterInvoices = state.counterInvoices.filter(
    (inv) => inv.shopId === shop.id
  );
  const shopOrders = state.orders.filter((ord) => ord.shopId === shop.id);

  const orderCounts = {
    confirmed: shopOrders.filter((o) => o.status === 'confirmed').length,
    review_and_stock_confirmed: shopOrders.filter(
      (o) => o.status === 'review_and_stock_confirmed'
    ).length,
    invoice_issued: shopOrders.filter((o) => o.status === 'invoice_issued')
      .length,
    dispatched: shopOrders.filter((o) => o.status === 'dispatched').length,
    completed: shopOrders.filter((o) => o.status === 'completed').length,
    declined: shopOrders.filter((o) => o.status === 'declined').length,
  };

  const handleReconfirmStock = () => {
    dispatch({ type: 'RECONFIRM_SHOP_STOCK', shopId: shop.id });
    setActionMessage(
      `Stock reconfirmed for ${shop.name}. Stale listing flag cleared across Portal and Customer Storefront.`
    );
  };

  const handleQuickDemoLastPack = () => {
    dispatch({
      type: 'ISSUE_COUNTER_INVOICE',
      payload: {
        shopId: 'shop-b',
        variantId: 'var-napa-500-tab',
        unitType: 'pack',
        quantity: 1,
        customerNote: 'Walk-in counter sale (last pack)',
      },
    });
    setActionMessage(
      'Counter invoice issued for 1 Pack (100 tablets) of Napa 500mg Tablet at City Care Pharmacy. Shop B is now removed from Customer Storefront results for 1 Pack.'
    );
  };

  const handleIssueCounterInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const qtyNum = Math.floor(Number(invoiceQuantity) || 0);
    dispatch({
      type: 'ISSUE_COUNTER_INVOICE',
      payload: {
        shopId: shop.id,
        variantId: selectedInvoiceVariant.id,
        unitType: effectiveUnitType,
        quantity: qtyNum,
        customerNote: customerNote.trim() || undefined,
      },
    });
    if (qtyNum > 0 && invoiceStock.availableUnits >= convertToUnits(selectedInvoiceVariant, effectiveUnitType, qtyNum)) {
      setActionMessage(
        `Counter invoice issued for ${qtyNum} ${effectiveUnitType}(s) of ${selectedInvoiceVariant.displayName}. Shared inventory updated.`
      );
      setCustomerNote('');
    } else {
      setActionMessage(null);
    }
  };

  const handleReceiveBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const totalUnits = Math.floor(Number(receiveTotalUnits) || 0);
    const cost = Number(purchaseCostPerUnitBdt) || 0;
    dispatch({
      type: 'RECEIVE_STOCK_BATCH',
      payload: {
        shopId: shop.id,
        variantId: receiveVariantId,
        batchNumber,
        expiryDate,
        purchaseUnitLabel,
        purchaseCostPerUnitBdt: cost,
        saleUnitLabel,
        totalUnits,
      },
    });
    if (totalUnits > 0 && batchNumber.trim() && expiryDate.trim()) {
      const receivedVariant = getVariantById(receiveVariantId);
      setActionMessage(
        `Received ${totalUnits} units (${batchNumber.trim()}) of ${
          receivedVariant?.displayName ?? receiveVariantId
        }.`
      );
    }
  };

  return (
    <div className="stack-lg">
      {/* Stale Listing Alert or Fresh Stock Timestamp Bar */}
      {isStale ? (
        <div className="stale-banner" role="alert">
          <div className="stack-sm" style={{ gap: 4 }}>
            <div className="row-wrap">
              <AlertTriangle size={18} />
              <strong>Stale listing — Reconfirmation needed</strong>
              <span className="badge badge-warning">
                {formatRelativeAge(shop.lastStockUpdateAt, nowMs)}
              </span>
            </div>
            <div>
              Last stock update for <strong>{shop.name}</strong>:{' '}
              <span>{formatTimestamp(shop.lastStockUpdateAt)}</span> (exceeds 24h
              freshness threshold).
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleReconfirmStock}
          >
            <RefreshCw size={16} />
            Reconfirm Stock Now
          </button>
        </div>
      ) : (
        <div className="fresh-stock-bar">
          <div className="row-wrap">
            <CheckCircle2 size={18} />
            <span>
              <strong>Stock Freshness Verified</strong> — Last updated{' '}
              {formatTimestamp(shop.lastStockUpdateAt)} (
              {formatRelativeAge(shop.lastStockUpdateAt, nowMs)})
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleReconfirmStock}
          >
            <RefreshCw size={14} />
            Reconfirm Stock Now
          </button>
        </div>
      )}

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

      {actionMessage && !state.lastError && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} />
          <div>{actionMessage}</div>
        </div>
      )}

      {/* Shop B Last-Pack Quick Demo Highlight */}
      {shop.id === 'shop-b' && shopBNapaStock && (
        <div className="demo-highlight-card">
          <div>
            <div className="row-wrap" style={{ marginBottom: 4 }}>
              <span className="badge badge-primary">
                <Sparkles size={13} />
                Live Cross-Portal Demo
              </span>
              <span className="mono" style={{ fontSize: '0.82rem' }}>
                Available Napa 500mg: {shopBNapaStock.availableUnits} tablets
              </span>
            </div>
            <h3 className="demo-highlight-title">
              {shopBNapaStock.availableUnits >= 100
                ? 'Shop B Holds Exactly 1 Pack (100 Tablets) of Napa 500mg'
                : 'Shop B Last Pack Sold — Under 1 Pack Remaining'}
            </h3>
            <p className="demo-highlight-desc">
              {shopBNapaStock.availableUnits >= 100
                ? 'Issue a walk-in counter invoice for this last pack to immediately remove City Care Pharmacy from Customer Storefront comparison results for 1 Pack.'
                : `City Care Pharmacy now has ${shopBNapaStock.availableUnits} unreserved tablet(s) left and is excluded from 1-Pack customer comparisons.`}
            </p>
          </div>
          {shopBNapaStock.availableUnits >= 100 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleQuickDemoLastPack}
            >
              <Receipt size={16} />
              Quick Demo: Issue Counter Invoice for 1 Pack Napa 500mg (Last Pack)
            </button>
          )}
        </div>
      )}

      {/* Forms: Issue Counter Invoice + Receive Stock Batch */}
      <div className="portal-two-col">
        {/* Counter Invoice Form */}
        <section
          className="card stack-md"
          aria-labelledby="counter-invoice-heading"
        >
          <div className="card-header">
            <div>
              <h2 id="counter-invoice-heading" className="card-title">
                Issue Counter Invoice
              </h2>
              <p className="card-subtitle">
                Walk-in pharmacy POS sale deducts unreserved non-expired stock
                immediately via FEFO.
              </p>
            </div>
            <Receipt size={20} color="#133458" aria-hidden="true" />
          </div>

          <form className="stack-md" onSubmit={handleIssueCounterInvoice}>
            <div className="field">
              <label className="field-label" htmlFor="counter-variant-select">
                Medicine Variant
              </label>
              <select
                id="counter-variant-select"
                className="select"
                value={selectedInvoiceVariant.id}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setInvoiceVariantId(nextId);
                  const nextVariant = getVariantById(nextId);
                  if (nextVariant && !nextVariant.supportsUnitSelection) {
                    setInvoiceUnitType('pack');
                  }
                }}
              >
                {PRODUCT_VARIANTS.map((variant) => {
                  const hasPricing = Boolean(shop.pricing[variant.id]);
                  const stockInfo = getAvailableUnits(
                    shop.id,
                    variant.id,
                    state.batches,
                    nowMs
                  );
                  return (
                    <option key={variant.id} value={variant.id}>
                      {variant.displayName} — {stockInfo.availableUnits}{' '}
                      {variant.unitLabel}s avail
                      {hasPricing ? '' : ' (No pricing configured)'}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="counter-unit-type">
                  Sale Unit Type
                </label>
                <select
                  id="counter-unit-type"
                  className="select"
                  value={effectiveUnitType}
                  disabled={!selectedInvoiceVariant.supportsUnitSelection}
                  onChange={(e) =>
                    setInvoiceUnitType(e.target.value as PackUnitType)
                  }
                >
                  {selectedInvoiceVariant.supportsUnitSelection ? (
                    <>
                      <option value="pack">
                        Pack ({selectedInvoiceVariant.unitsPerPack}{' '}
                        {selectedInvoiceVariant.unitLabel}s)
                      </option>
                      <option value="strip">
                        Strip ({selectedInvoiceVariant.unitsPerStrip}{' '}
                        {selectedInvoiceVariant.unitLabel}s)
                      </option>
                      <option value="unit">
                        Single {selectedInvoiceVariant.unitLabel}
                      </option>
                    </>
                  ) : (
                    <option value="pack">
                      {selectedInvoiceVariant.packLabel}
                    </option>
                  )}
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="counter-quantity">
                  Quantity
                </label>
                <input
                  id="counter-quantity"
                  className="input"
                  type="number"
                  min="1"
                  step="1"
                  value={invoiceQuantity}
                  onChange={(e) => setInvoiceQuantity(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="counter-customer-note">
                Customer / Walk-in Note (Optional)
              </label>
              <input
                id="counter-customer-note"
                className="input"
                type="text"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="e.g. Walk-in patient, Cash POS"
              />
            </div>

            <div className="invoice-preview-box">
              <div className="stack-sm" style={{ gap: 2 }}>
                <span className="field-hint">
                  Available unreserved non-expired:{' '}
                  <strong>
                    {invoiceStock.availableUnits}{' '}
                    {selectedInvoiceVariant.unitLabel}(s)
                  </strong>
                  {invoiceStock.reservedUnits > 0
                    ? ` (${invoiceStock.reservedUnits} reserved online)`
                    : ''}
                </span>
                <span className="field-hint">
                  Invoice deducts:{' '}
                  <strong>
                    {requestedUnits} {selectedInvoiceVariant.unitLabel}(s)
                  </strong>
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="field-hint">Payable Amount</div>
                <strong style={{ fontSize: '1.1rem', color: '#133458' }}>
                  {invoicePricing ? formatBdt(estimatedPayableBdt) : 'N/A'}
                </strong>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!invoicePricing}
            >
              <Receipt size={16} />
              Issue Counter Invoice
            </button>
          </form>
        </section>

        {/* Receive Stock Batch Form */}
        <section
          className="card stack-md"
          aria-labelledby="receive-batch-heading"
        >
          <div className="card-header">
            <div>
              <h2 id="receive-batch-heading" className="card-title">
                Receive Stock Batch
              </h2>
              <p className="card-subtitle">
                Record incoming supplier stock with batch number, UTC expiry,
                purchase unit &amp; cost, and sale unit.
              </p>
            </div>
            <PackagePlus size={20} color="#133458" aria-hidden="true" />
          </div>

          <form className="stack-md" onSubmit={handleReceiveBatch}>
            <div className="field">
              <label className="field-label" htmlFor="receive-variant-select">
                Medicine Variant
              </label>
              <select
                id="receive-variant-select"
                className="select"
                value={receiveVariantId}
                onChange={(e) => {
                  const v = getVariantById(e.target.value);
                  setReceiveVariantId(e.target.value);
                  if (v) {
                    setSaleUnitLabel(
                      v.supportsUnitSelection
                        ? `${v.unitLabel} / strip / pack`
                        : v.unitLabel
                    );
                  }
                }}
              >
                {PRODUCT_VARIANTS.map((variant) => (
                  <option key={variant.id} value={variant.id}>
                    {variant.displayName} ({variant.strength})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="receive-batch-number">
                  Batch Number
                </label>
                <input
                  id="receive-batch-number"
                  className="input mono"
                  type="text"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="receive-expiry-date">
                  Expiry Date (UTC YYYY-MM-DD)
                </label>
                <input
                  id="receive-expiry-date"
                  className="input mono"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="receive-purchase-unit">
                  Purchase Unit Label
                </label>
                <input
                  id="receive-purchase-unit"
                  className="input"
                  type="text"
                  value={purchaseUnitLabel}
                  onChange={(e) => setPurchaseUnitLabel(e.target.value)}
                  placeholder="Box (100 tablets)"
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="receive-purchase-cost">
                  Purchase Cost / Sale Unit (BDT)
                </label>
                <input
                  id="receive-purchase-cost"
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={purchaseCostPerUnitBdt}
                  onChange={(e) => setPurchaseCostPerUnitBdt(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="receive-sale-unit">
                  Sale Unit Label
                </label>
                <input
                  id="receive-sale-unit"
                  className="input"
                  type="text"
                  value={saleUnitLabel}
                  onChange={(e) => setSaleUnitLabel(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="receive-total-units">
                  Total Physical Sale Units
                </label>
                <input
                  id="receive-total-units"
                  className="input"
                  type="number"
                  min="1"
                  step="1"
                  value={receiveTotalUnits}
                  onChange={(e) => setReceiveTotalUnits(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-secondary">
              <PackagePlus size={16} />
              Record Received Stock Batch
            </button>
          </form>
        </section>
      </div>

      {/* Batch Inventory Table */}
      <section className="card stack-md" aria-labelledby="batch-table-heading">
        <div className="card-header">
          <div>
            <h2 id="batch-table-heading" className="card-title">
              Batch Inventory Ledger — {shop.name}
            </h2>
            <p className="card-subtitle">
              Expired batches (UTC &le; {toUtcYmd(nowMs)}) are automatically
              excluded from customer search and FEFO allocation.
            </p>
          </div>
          <span className="badge badge-muted">
            {shopBatches.length} batch record(s)
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Batch #</th>
                <th>Medicine Variant</th>
                <th>UTC Expiry &amp; Status</th>
                <th>Purchase Unit &amp; Cost</th>
                <th>Sale Unit</th>
                <th>Total Physical</th>
                <th>Reserved</th>
                <th>Available</th>
              </tr>
            </thead>
            <tbody>
              {shopBatches.map((batch) => {
                const variant = getVariantById(batch.variantId);
                const expired = isBatchExpired(batch.expiryDate, nowMs);
                const available = expired
                  ? 0
                  : Math.max(0, batch.totalUnits - batch.reservedUnits);
                return (
                  <tr key={batch.id}>
                    <td className="mono">{batch.batchNumber}</td>
                    <td>
                      <strong>
                        {variant?.displayName ?? batch.variantId}
                      </strong>
                    </td>
                    <td>
                      <div className="row-wrap">
                        <span className="mono">{batch.expiryDate}</span>
                        <span
                          className={
                            expired
                              ? 'badge badge-danger'
                              : 'badge badge-success'
                          }
                        >
                          {expired ? 'Expired (Excluded)' : 'Valid'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div>{batch.purchaseUnitLabel}</div>
                      <div className="field-hint">
                        {formatBdt(batch.purchaseCostPerUnitBdt)} / unit
                      </div>
                    </td>
                    <td>{batch.saleUnitLabel}</td>
                    <td className="mono">{batch.totalUnits}</td>
                    <td className="mono">{batch.reservedUnits}</td>
                    <td className="mono">
                      <strong>{available}</strong>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two Summary Panels: Counter Invoices Ledger + Online Orders Summary */}
      <div className="portal-two-col">
        {/* Counter Invoices Ledger */}
        <section
          className="card stack-md"
          aria-labelledby="counter-ledger-heading"
        >
          <div className="card-header">
            <div>
              <h2 id="counter-ledger-heading" className="card-title">
                Counter Invoices Ledger
              </h2>
              <p className="card-subtitle">
                Recent walk-in invoices issued at {shop.name}.
              </p>
            </div>
            <span className="badge badge-primary">
              {shopCounterInvoices.length} issued
            </span>
          </div>

          {shopCounterInvoices.length === 0 ? (
            <div className="card-muted text-muted">
              No counter invoices issued yet in this session. Issue one above to
              see real-time Customer Storefront stock updates.
            </div>
          ) : (
            <div className="ledger-list">
              {shopCounterInvoices.map((inv) => {
                const variant = getVariantById(inv.variantId);
                return (
                  <div key={inv.id} className="ledger-item">
                    <div className="stack-sm" style={{ gap: 2 }}>
                      <div className="row-wrap">
                        <strong className="mono">{inv.invoiceNumber}</strong>
                        <span className="badge badge-success">Paid POS</span>
                      </div>
                      <div>
                        {variant?.displayName ?? inv.variantId} —{' '}
                        <strong>
                          {inv.quantity} {inv.unitType}(s)
                        </strong>{' '}
                        ({inv.totalUnits} units)
                      </div>
                      {inv.customerNote && (
                        <div className="field-hint">Note: {inv.customerNote}</div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong>{formatBdt(inv.totalAmountBdt)}</strong>
                      <div className="field-hint">
                        {formatTimestamp(inv.issuedAt)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Online Orders Summary */}
        <section
          className="card stack-md"
          aria-labelledby="online-summary-heading"
        >
          <div className="card-header">
            <div>
              <h2 id="online-summary-heading" className="card-title">
                Online Orders Summary
              </h2>
              <p className="card-subtitle">
                Status breakdown and recent online reservations for {shop.name}.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => dispatch({ type: 'SET_PORTAL_TAB', tab: 'orders' })}
            >
              <ClipboardList size={14} />
              Open Order Queue
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="kpi-strip">
            <div className="kpi-box">
              <div className="kpi-label">Awaiting Review</div>
              <div className="kpi-value">{orderCounts.confirmed}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Packing / Invoiced</div>
              <div className="kpi-value">
                {orderCounts.review_and_stock_confirmed +
                  orderCounts.invoice_issued}
              </div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Dispatched</div>
              <div className="kpi-value">{orderCounts.dispatched}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Completed / Declined</div>
              <div className="kpi-value">
                {orderCounts.completed} / {orderCounts.declined}
              </div>
            </div>
          </div>

          {shopOrders.length === 0 ? (
            <div className="card-muted text-muted">
              <ShoppingBag
                size={16}
                style={{ verticalAlign: 'middle', marginRight: 6 }}
              />
              No online orders placed for {shop.name} yet. Reserve a medicine in
              Customer Storefront to see it here.
            </div>
          ) : (
            <div className="ledger-list">
              {shopOrders.slice(0, 5).map((ord) => (
                <div key={ord.id} className="ledger-item">
                  <div className="stack-sm" style={{ gap: 2 }}>
                    <div className="row-wrap">
                      <strong className="mono">{ord.orderNumber}</strong>
                      <span className="badge badge-accent">
                        {getOrderStatusLabel(ord.status)}
                      </span>
                    </div>
                    <div>
                      {ord.variantDisplayName} — {ord.quantity} {ord.unitType}
                      (s) ({ord.totalUnits} units)
                    </div>
                    <div className="field-hint">
                      Customer: {ord.customerName} ({ord.customerAreaName})
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong>{formatBdt(ord.payableTotalBdt)}</strong>
                    <div className="field-hint">
                      {formatTimestamp(ord.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
