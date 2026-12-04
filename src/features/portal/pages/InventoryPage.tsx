import { ChevronDown, ChevronRight, PackagePlus, RefreshCw, Search } from 'lucide-react';
import { Fragment, useState } from 'react';
import { navigate, paths } from '../../../app/router';
import { isBatchExpired } from '../../../domain/rules';
import { formatBdt, formatRelativeAge } from '../../../shared/lib/format';
import { Badge, Button, Card, PageHeader } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectIsShopStale, selectNowMs, selectPortalShop, selectShopInventory } from '../../../state/selectors';

export function InventoryPage() {
  const { state } = useApp();
  const actions = useAppActions();
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const shop = selectPortalShop(state);
  if (!shop) return null;
  const nowMs = selectNowMs(state);
  const rows = selectShopInventory(state, shop.id).filter((r) => r.variant.displayName.toLowerCase().includes(filter.toLowerCase()));
  const stale = selectIsShopStale(state, shop.id);

  return (
    <div>
      <PageHeader
        title="Inventory"
        description={`Live stock customers search · updated ${formatRelativeAge(shop.lastStockUpdateAt, nowMs)}`}
        actions={
          <>
            <Button variant={stale ? 'accent' : 'secondary'} icon={RefreshCw} onClick={() => actions.reconfirmStock(shop.id)}>Reconfirm stock</Button>
            <Button icon={PackagePlus} onClick={() => navigate(paths.pharmacy.receive)}>Receive stock</Button>
          </>
        }
      />

      <Card>
        <div className="card-head">
          <div className="row" style={{ maxWidth: 320 }}>
            <Search size={16} color="var(--c-ink-3)" />
            <input className="input" style={{ border: 0, height: 32, padding: 0 }} placeholder="Filter items" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter items" />
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 32 }} />
                <th>Item</th>
                <th className="num">Available</th>
                <th className="num">Reserved</th>
                <th>Next expiry</th>
                <th className="num">Pack price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const isOpen = open === r.variant.id;
                return (
                  <Fragment key={r.variant.id}>
                    <tr className="clickable" onClick={() => setOpen(isOpen ? null : r.variant.id)}>
                      <td>{isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</td>
                      <td><strong>{r.variant.displayName}</strong><div className="subtle">{r.batches.length} batch{r.batches.length === 1 ? '' : 'es'}</div></td>
                      <td className="num">{r.available} <span className="subtle">{r.variant.unitLabel}s</span></td>
                      <td className="num">{r.reserved}</td>
                      <td>{r.earliestExpiry ?? '—'}</td>
                      <td className="num">{formatBdt(r.pricing.packPriceBdt)}</td>
                      <td>
                        {r.available === 0 ? <Badge tone="danger">Out of stock</Badge> : r.available < r.variant.unitsPerPack ? <Badge tone="warning">Low</Badge> : <Badge tone="success">In stock</Badge>}
                        {r.expired > 0 && <> <Badge tone="danger">{r.expired} expired</Badge></>}
                      </td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <td />
                        <td colSpan={6} style={{ background: '#fafcfc' }}>
                          {r.batches.length === 0 ? (
                            <span className="subtle">No batches received yet.</span>
                          ) : (
                            <table className="table">
                              <thead><tr><th>Batch</th><th>Expiry</th><th className="num">Total</th><th className="num">Reserved</th><th className="num">Cost / unit</th><th /></tr></thead>
                              <tbody>
                                {r.batches.map((b) => (
                                  <tr key={b.id}>
                                    <td className="mono">{b.batchNumber}</td>
                                    <td>{b.expiryDate}</td>
                                    <td className="num">{b.totalUnits}</td>
                                    <td className="num">{b.reservedUnits}</td>
                                    <td className="num">{formatBdt(b.purchaseCostPerUnitBdt)}</td>
                                    <td>{isBatchExpired(b.expiryDate, nowMs) && <Badge tone="danger">Expired — hidden from search</Badge>}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
