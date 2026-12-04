import { ArrowRight, FileText, Pill, SearchX } from 'lucide-react';
import { useState } from 'react';
import { navigate, paths } from '../../../app/router';
import { getProductById, getVariantsForProduct } from '../../../data/catalog';
import type { PackUnitType } from '../../../domain/models';
import { isExcludedProduct } from '../../../domain/rules';
import { describeQuantity, unitTypeLabel } from '../../../shared/lib/labels';
import { Alert, Badge, Button, Card, CardHeader, Choice, EmptyState, PageHeader, QuantityStepper, Segmented } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { MedicineGuide } from '../components/MedicineGuide';

export function MedicinePage({ productId }: { productId: string }) {
  const { state } = useApp();
  const actions = useAppActions();
  const product = getProductById(productId);
  const variants = product ? getVariantsForProduct(product.id) : [];

  const keep = state.selectedProductId === productId;
  const [variantId, setVariantId] = useState<string | null>(keep ? state.selectedVariantId : null);
  const [unitType, setUnitType] = useState<PackUnitType>(keep ? state.selectedUnitType : 'strip');
  const [qty, setQty] = useState(keep ? state.selectedQuantity : 1);

  if (!product || isExcludedProduct(product)) {
    return (
      <Card>
        <EmptyState
          icon={SearchX}
          title="This medicine isn't available here"
          description={product?.exclusionReason}
          action={<Button onClick={() => navigate(paths.search())}>Back to search</Button>}
        />
      </Card>
    );
  }

  const variant = variants.find((v) => v.id === variantId);
  const effectiveUnit: PackUnitType = variant && !variant.supportsUnitSelection ? 'pack' : unitType;

  const findShops = () => {
    if (!variant) return;
    actions.selectVariant(product.id, variant.id, effectiveUnit, qty);
    navigate(paths.compare);
  };

  return (
    <div>
      <PageHeader
        back={{ label: 'Back to search', onClick: () => window.history.back() }}
        title={product.brandName}
        description={`${product.genericName} · ${product.manufacturer} · ${product.category}`}
      />

      <div className="layout-aside">
        <div className="stack">
          {product.requiresPrescription && (
            <Alert tone="warning" title="Prescription recommended">
              You can attach your prescription at checkout. The pharmacist reviews it before confirming.
            </Alert>
          )}

          <Card>
            <CardHeader title="1. Choose the exact strength & form" subtitle="We never guess a dose or switch your medicine." />
            <div className="card-body stack-sm" role="radiogroup" aria-label="Strength and form">
              {variants.map((v) => (
                <Choice
                  key={v.id}
                  checked={v.id === variantId}
                  onSelect={() => setVariantId(v.id)}
                  icon={Pill}
                  title={v.displayName}
                  description={v.packLabel}
                  aside={<Badge>{v.strength}</Badge>}
                />
              ))}
            </div>
          </Card>

          <Card style={{ opacity: variant ? 1 : 0.5 }}>
            <CardHeader title="2. How much do you need?" />
            <div className="card-body stack">
              {variant?.supportsUnitSelection !== false && (
                <div className="field">
                  <span className="field-label">Buy as</span>
                  <Segmented
                    label="Buy as"
                    value={effectiveUnit}
                    onChange={setUnitType}
                    options={(['unit', 'strip', 'pack'] as PackUnitType[]).map((u) => ({
                      value: u,
                      label: variant ? unitTypeLabel(variant, u) : u,
                    }))}
                  />
                </div>
              )}
              {variant && !variant.supportsUnitSelection && (
                <p className="subtle">This item is sold only as a whole pack.</p>
              )}
              <div className="field">
                <span className="field-label">Quantity</span>
                <QuantityStepper value={qty} onChange={setQty} />
              </div>
            </div>
          </Card>

          <MedicineGuide product={product} />
        </div>

        <Card className="aside-sticky">
          <CardHeader title="Your selection" />
          <div className="card-body stack">
            {variant ? (
              <>
                <div>
                  <div style={{ fontWeight: 600 }}>{variant.displayName}</div>
                  <div className="muted" style={{ fontSize: 14 }}>{describeQuantity(variant, effectiveUnit, qty)}</div>
                </div>
                <Button size="lg" variant="accent" block iconRight={ArrowRight} onClick={findShops}>
                  Find pharmacies near me
                </Button>
                <p className="subtle">Prices and stock are compared on the next step.</p>
              </>
            ) : (
              <div className="row muted" style={{ fontSize: 14 }}>
                <FileText size={16} /> Choose a strength to continue.
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
