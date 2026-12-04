import { Ban, Search, SearchX } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { navigate, paths } from '../../../app/router';
import { PRODUCT_VARIANTS, PRODUCTS } from '../../../data/catalog';
import { searchCatalog } from '../../../domain/rules';
import { Alert, Card, EmptyState, PageHeader } from '../../../shared/ui';
import { PrescriptionScan } from '../components/PrescriptionScan';
import { ProductCard } from '../components/ProductCard';

export function SearchPage({ query }: { query: string }) {
  const [q, setQ] = useState(query);
  useEffect(() => setQ(query), [query]);

  // Live results while typing; URL updates on submit.
  const result = useMemo(() => searchCatalog(q, PRODUCTS, PRODUCT_VARIANTS), [q]);
  const hasQuery = q.trim().length > 0;

  return (
    <div>
      <PageHeader
        title={hasQuery ? `Results for “${q.trim()}”` : 'Find a medicine'}
        description="Search by brand, generic name, বাংলা, or how it sounds (e.g. pyarasitamol)."
      />

      <form
        className="search-box"
        role="search"
        style={{ marginTop: 0, maxWidth: 'none', border: '1px solid var(--c-border)', boxShadow: 'var(--sh-sm)' }}
        onSubmit={(e) => {
          e.preventDefault();
          navigate(paths.search(q.trim()));
        }}
      >
        <div className="search-field">
          <Search size={20} />
          <input aria-label="Search medicine" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Napa, নাপা, omeprazole…" autoFocus />
        </div>
        <button className="btn btn-primary" type="submit">Search</button>
      </form>

      <div className="stack" style={{ marginTop: 24 }}>
        {!hasQuery && <PrescriptionScan />}
        {result.excludedMatches.length > 0 && (
          <Alert tone="warning" title="Not available on ParaPharma">
            {result.excludedMatches.map((m) => (
              <div key={m.product.id} className="row" style={{ marginTop: 6, gap: 8 }}>
                <Ban size={14} />
                <span><strong>{m.product.brandName}</strong> — {m.matchReason}</span>
              </div>
            ))}
            <div style={{ marginTop: 6 }}>Please buy these directly at a pharmacy counter.</div>
          </Alert>
        )}

        {result.eligibleMatches.length > 0 ? (
          <>
            <p className="subtle">{result.eligibleMatches.length} medicine{result.eligibleMatches.length === 1 ? '' : 's'} found — select one to choose strength &amp; quantity</p>
            <div className="grid-2">
              {result.eligibleMatches.map((m) => (
                <ProductCard key={m.product.id} product={m.product} note={hasQuery ? m.matchReason : undefined} />
              ))}
            </div>
          </>
        ) : (
          result.excludedMatches.length === 0 && (
            <Card>
              <EmptyState icon={SearchX} title="No medicine found" description="Check the spelling or try the generic name." />
            </Card>
          )
        )}
      </div>
    </div>
  );
}
