import { CheckCircle2, PackageCheck, Send, Sparkles, Truck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getProductById, getVariantById } from '../../../data/catalog';
import { distributorFor, DISTRIBUTORS } from '../../../data/distributors';
import { roundCurrency } from '../../../domain/rules';
import { formatBdt, formatTimestamp } from '../../../shared/lib/format';
import { Alert, Badge, Button, Card, CardHeader, EmptyState, PageHeader } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectAvgUnitCost, selectPortalShop, selectShopInventory } from '../../../state/selectors';

export function ReorderPage() {
  const { state } = useApp();
  const actions = useAppActions();
  const shop = selectPortalShop(state);
  const inventory = shop ? selectShopInventory(state, shop.id) : [];

  // Suggestion rule: keep at least two packs on the shelf.
  const suggestions = useMemo(
    () =>
      inventory
        .filter((r) => r.available < r.variant.unitsPerPack * 2)
        .map((r) => {
          const product = getProductById(r.variant.productId);
          const avgCost = shop ? selectAvgUnitCost(state, shop.id, r.variant.id) : 0;
          return {
            row: r,
            distributor: distributorFor(product?.manufacturer ?? ''),
            suggested: Math.max(1, Math.ceil((r.variant.unitsPerPack * 2 - r.available) / r.variant.unitsPerPack)),
            unitCost: roundCurrency(avgCost || r.pricing.unitPriceBdt * 0.8),
          };
        }),
    [inventory, shop, state]
  );

  const [packs, setPacks] = useState<Record<string, number>>({});
  const packsFor = (id: string, fallback: number) => packs[id] ?? fallback;

  if (!shop) return null;
  const myPOs = state.purchaseOrders.filter((p) => p.shopId === shop.id);

  const send = (distributorId: string) => {
    const lines = suggestions
      .filter((s) => s.distributor.id === distributorId)
      .map((s) => ({ variantId: s.row.variant.id, packs: packsFor(s.row.variant.id, s.suggested), unitCostBdt: s.unitCost }));
    actions.placePurchaseOrder({ shopId: shop.id, distributorId, lines });
  };

  const groups = DISTRIBUTORS.map((d) => ({ d, items: suggestions.filter((s) => s.distributor.id === d.id) })).filter((g) => g.items.length > 0);

  return (
    <div>
      <PageHeader title="Reorder from distributor" description="Low-stock items, grouped by distributor. Order tonight, receive tomorrow." />
      <div className="stack">
        <Alert tone="info" title="Smart suggestion">
          Quantities keep at least 2 packs on your shelf. In the full product an AI forecast uses your past sales and season (fever, allergy) to suggest amounts.
        </Alert>

        {groups.length === 0 && (
          <Card><EmptyState icon={CheckCircle2} title="Stock levels look healthy" description="Nothing is below two packs right now." /></Card>
        )}

        {groups.map(({ d, items }) => {
          const total = items.reduce((n, s) => n + packsFor(s.row.variant.id, s.suggested) * s.row.variant.unitsPerPack * s.unitCost, 0);
          return (
            <Card key={d.id}>
              <CardHeader title={d.name} subtitle={`Order by ${d.cutoffTime} · ${d.deliveryNote} · ${d.phone}`} action={<Badge tone="info" icon={Truck}>{items.length} items</Badge>} />
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Item</th><th className="num">In stock</th><th className="num">Suggested</th><th className="num">Packs to order</th><th className="num">Est. cost</th></tr></thead>
                  <tbody>
                    {items.map((s) => {
                      const n = packsFor(s.row.variant.id, s.suggested);
                      return (
                        <tr key={s.row.variant.id}>
                          <td><strong>{s.row.variant.displayName}</strong><div className="subtle">{s.row.variant.packLabel}</div></td>
                          <td className="num">{s.row.available}</td>
                          <td className="num"><Badge tone="brand" icon={Sparkles}>{s.suggested}</Badge></td>
                          <td className="num">
                            <input className="input" style={{ width: 80, height: 34, textAlign: 'right' }} type="number" min={0} aria-label={`Packs of ${s.row.variant.displayName}`}
                              value={n} onChange={(e) => setPacks({ ...packs, [s.row.variant.id]: Math.max(0, Number(e.target.value)) })} />
                          </td>
                          <td className="num">{formatBdt(n * s.row.variant.unitsPerPack * s.unitCost)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="card-foot row-between">
                <strong>Estimated total {formatBdt(total)}</strong>
                <Button icon={Send} onClick={() => send(d.id)}>Send order</Button>
              </div>
            </Card>
          );
        })}

        <Card>
          <CardHeader title="Purchase orders" />
          {myPOs.length === 0 ? (
            <EmptyState icon={Truck} title="No purchase orders yet" />
          ) : (
            myPOs.map((po) => (
              <div key={po.id} className="list-row">
                <div className="grow">
                  <div className="row wrap" style={{ gap: 8 }}>
                    <strong className="mono">{po.poNumber}</strong>
                    <Badge tone={po.status === 'sent' ? 'warning' : 'success'}>{po.status === 'sent' ? `Arriving ${po.expectedDate}` : 'Delivered'}</Badge>
                  </div>
                  <div className="subtle">
                    {DISTRIBUTORS.find((d) => d.id === po.distributorId)?.name} · {formatTimestamp(po.createdAt)} ·{' '}
                    {po.lines.map((l) => `${l.packs}× ${getVariantById(l.variantId)?.displayName}`).join(', ')}
                  </div>
                </div>
                {po.status === 'sent' && (
                  <Button size="sm" variant="secondary" icon={PackageCheck} onClick={() => actions.markPurchaseDelivered(po.id)}>Mark delivered</Button>
                )}
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
