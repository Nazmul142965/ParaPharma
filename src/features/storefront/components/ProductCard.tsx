import { ChevronRight, Pill } from 'lucide-react';
import { navigate, paths } from '../../../app/router';
import { getVariantsForProduct } from '../../../data/catalog';
import type { Product } from '../../../domain/models';
import { Badge, Card } from '../../../shared/ui';

export function ProductCard({ product, note }: { product: Product; note?: string }) {
  const variants = getVariantsForProduct(product.id);
  return (
    <Card
      className="card-click product-card"
      role="button"
      tabIndex={0}
      aria-label={`${product.brandName} ${product.genericName}`}
      onClick={() => navigate(paths.medicine(product.id))}
      onKeyDown={(e) => e.key === 'Enter' && navigate(paths.medicine(product.id))}
    >
      <span className="pill-icon"><Pill size={22} /></span>
      <div className="grow">
        <div className="row wrap" style={{ gap: 8 }}>
          <h3>{product.brandName}</h3>
          {product.requiresPrescription && <Badge tone="warning">Rx</Badge>}
        </div>
        <p className="subtle">{product.genericName} · {product.manufacturer}</p>
        <p className="subtle" style={{ marginTop: 4 }}>
          {variants.length} option{variants.length === 1 ? '' : 's'}: {variants.map((v) => `${v.strength} ${v.dosageForm}`).join(', ')}
        </p>
        {note && <p className="subtle" style={{ marginTop: 4, color: 'var(--c-accent)' }}>{note}</p>}
      </div>
      <ChevronRight size={20} color="var(--c-ink-3)" />
    </Card>
  );
}
