import { Receipt } from 'lucide-react';
import { useState } from 'react';
import { getVariantById } from '../../../data/catalog';
import { formatBdt, formatTimestamp } from '../../../shared/lib/format';
import { Badge, Card, EmptyState, PageHeader, Segmented } from '../../../shared/ui';
import { useApp } from '../../../state';
import { selectPortalCounterInvoices, selectPortalOrders } from '../../../state/selectors';

type Kind = 'all' | 'counter' | 'online';

export function InvoicesPage() {
  const { state } = useApp();
  const [kind, setKind] = useState<Kind>('all');
  const rows = [
    ...selectPortalCounterInvoices(state).map((i) => ({
      id: i.id, number: i.invoiceNumber, kind: 'counter' as const, item: getVariantById(i.variantId)?.displayName ?? i.variantId,
      qty: `${i.quantity} ${i.unitType}`, amount: i.totalAmountBdt, at: i.issuedAt,
    })),
    ...selectPortalOrders(state).filter((o) => o.invoiceNumber).map((o) => ({
      id: o.id, number: o.invoiceNumber!, kind: 'online' as const, item: o.variantDisplayName,
      qty: `${o.quantity} ${o.unitType}`, amount: o.payableTotalBdt,
      at: o.statusHistory.find((h) => h.status === 'invoice_issued')?.timestamp ?? o.updatedAt,
    })),
  ]
    .filter((r) => kind === 'all' || r.kind === kind)
    .sort((a, b) => b.at.localeCompare(a.at));
  const total = rows.reduce((s, r) => s + r.amount, 0);

  return (
    <div>
      <PageHeader
        title="Invoices"
        description={`${rows.length} invoices · ${formatBdt(total)} total`}
        actions={<Segmented<Kind> label="Invoice type" value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, { value: 'counter', label: 'Counter' }, { value: 'online', label: 'Online' }]} />}
      />
      <Card>
        {rows.length === 0 ? (
          <EmptyState icon={Receipt} title="No invoices yet" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Invoice</th><th>Type</th><th>Item</th><th>Qty</th><th>Issued</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{r.number}</td>
                    <td><Badge tone={r.kind === 'online' ? 'info' : 'neutral'}>{r.kind === 'online' ? 'Online' : 'Counter'}</Badge></td>
                    <td>{r.item}</td>
                    <td>{r.qty}</td>
                    <td className="subtle">{formatTimestamp(r.at)}</td>
                    <td className="num"><strong>{formatBdt(r.amount)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
