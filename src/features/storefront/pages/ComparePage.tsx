import {
  AlertTriangle,
  BadgeCheck,
  Bike,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Package,
  Pill,
  Siren,
  Store,
  Truck,
} from 'lucide-react';
import { useState } from 'react';
import { navigate, paths } from '../../../app/router';
import type { ShopComparisonEntry, SortMode } from '../../../domain/models';
import { formatBdt, formatDistanceKm, formatRelativeAge } from '../../../shared/lib/format';
import { describeQuantity } from '../../../shared/lib/labels';
import { Badge, Button, Card, EmptyState, PageHeader, Segmented } from '../../../shared/ui';
import { useApp, useAppActions } from '../../../state';
import { selectArea, selectComparison, selectNowMs, selectVariant } from '../../../state/selectors';

export function ComparePage() {
  const { state } = useApp();
  const actions = useAppActions();
  const [showUnavailable, setShowUnavailable] = useState(false);
  const [requested, setRequested] = useState(false);
  const variant = selectVariant(state);
  const comparison = selectComparison(state);
  const area = selectArea(state);
  const nowMs = selectNowMs(state);

  if (!variant || !comparison) {
    return (
      <Card>
        <EmptyState
          icon={Pill}
          title="Pick a medicine first"
          description="Search for a medicine and choose its exact strength to compare pharmacies."
          action={<Button onClick={() => navigate(paths.search())}>Find medicine</Button>}
        />
      </Card>
    );
  }

  const { eligible, ineligible } = comparison;
  const choose = (shopId: string) => {
    actions.startCheckout(shopId);
    navigate(paths.checkout);
  };

  return (
    <div>
      <PageHeader
        back={{ label: 'Change medicine or quantity', onClick: () => navigate(paths.medicine(variant.productId)) }}
        title="Choose a pharmacy"
        description={`${eligible.length} verified pharmac${eligible.length === 1 ? 'y has' : 'ies have'} this in stock near ${area.name}.`}
      />

      <Card className="selection-bar" style={{ marginBottom: 20 }}>
        <span className="pill-icon" style={{ width: 40, height: 40 }}><Pill size={18} /></span>
        <div className="grow">
          <div style={{ fontWeight: 600 }}>{variant.displayName}</div>
          <div className="subtle">{describeQuantity(variant, state.selectedUnitType, state.selectedQuantity)}</div>
        </div>
        <Segmented<SortMode>
          label="Sort pharmacies"
          value={state.sortMode}
          onChange={actions.setSortMode}
          options={[
            { value: 'nearest', label: 'Nearest' },
            { value: 'lowest_total', label: 'Lowest total' },
          ]}
        />
        <label className="check" style={{ alignItems: 'center' }}>
          <input type="checkbox" checked={state.freeDeliveryOnly} onChange={(e) => actions.toggleFreeDeliveryOnly(e.target.checked)} />
          Free delivery only
        </label>
      </Card>

      <div className="stack">
        {eligible.length === 0 && (
          <Card>
            <EmptyState
              icon={Store}
              title="No pharmacy can fill this right now"
              description="Try a smaller quantity, another area, or turn off the free-delivery filter."
              action={
                requested ? (
                  <span className="badge badge-success">Request sent to {ineligible.length} nearby pharmacies — you’ll be notified when one confirms</span>
                ) : (
                  <Button variant="accent" icon={Siren} onClick={() => setRequested(true)}>Urgent: ask nearby pharmacies</Button>
                )
              }
            />
          </Card>
        )}
        {eligible.map((entry, i) => (
          <ShopOffer
            key={entry.shop.id}
            entry={entry}
            best={i === 0 ? (state.sortMode === 'nearest' ? 'Nearest' : 'Lowest total') : undefined}
            unitLabel={variant.unitLabel}
            nowMs={nowMs}
            onChoose={() => choose(entry.shop.id)}
          />
        ))}
      </div>

      {ineligible.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <button className="details-toggle" onClick={() => setShowUnavailable((v) => !v)} aria-expanded={showUnavailable}>
            {showUnavailable ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            {ineligible.length} pharmac{ineligible.length === 1 ? 'y' : 'ies'} can't fill this order
          </button>
          {showUnavailable && (
            <Card>
              {ineligible.map((e) => (
                <div key={e.shop.id} className="list-row" data-testid={`ineligible-shop-${e.shop.id}`}>
                  <Store size={18} color="var(--c-ink-3)" />
                  <div className="grow">
                    <div style={{ fontWeight: 600 }}>{e.shop.name}</div>
                    <div className="subtle">{formatDistanceKm(e.distanceKm)} · {e.reason}</div>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function ShopOffer({
  entry,
  best,
  unitLabel,
  nowMs,
  onChoose,
}: {
  entry: ShopComparisonEntry;
  best?: string;
  unitLabel: string;
  nowMs: number;
  onChoose: () => void;
}) {
  const { shop } = entry;
  const free = entry.deliveryInRadius && entry.deliveryFeeBdt === 0;
  return (
    <Card className={`shop-card ${best ? 'is-best' : ''}`} data-testid={`eligible-shop-${shop.id}`}>
      <div>
        <div className="row wrap" style={{ gap: 8 }}>
          <h3>{shop.name}</h3>
          <Badge tone="success" icon={BadgeCheck}>Verified</Badge>
          {best && <Badge tone="brand">{best}</Badge>}
          {entry.isStale && <Badge tone="warning" icon={AlertTriangle}>Stock not reconfirmed in 24h</Badge>}
        </div>
        <div className="shop-meta">
          <span><MapPin size={14} /> {formatDistanceKm(entry.distanceKm)}</span>
          <span><Clock size={14} /> {shop.openingHours}</span>
          <span><Package size={14} /> {entry.availableUnits} {unitLabel}s in stock</span>
          <span>Updated {formatRelativeAge(shop.lastStockUpdateAt, nowMs)}</span>
        </div>
        <div className="shop-meta">
          {shop.supportsPickup && <span><Store size={14} /> Pickup</span>}
          {shop.supportsShopDelivery && entry.deliveryInRadius && <span><Truck size={14} /> Delivery</span>}
          {entry.riderEligible && <span><Bike size={14} /> Rider (pilot)</span>}
          {!entry.deliveryInRadius && <span>Outside delivery area — pickup only</span>}
        </div>
      </div>
      <div className="shop-price">
        <div className="shop-price-total">{formatBdt(entry.payableTotalBdt)}</div>
        <div className="subtle">
          {formatBdt(entry.itemSubtotalBdt)} medicine
          {entry.deliveryInRadius && (free ? ' · Free delivery' : ` + ${formatBdt(entry.deliveryFeeBdt)} delivery`)}
        </div>
        <Button style={{ marginTop: 10 }} variant={best ? 'accent' : 'primary'} onClick={onChoose}>
          Reserve here
        </Button>
      </div>
    </Card>
  );
}
