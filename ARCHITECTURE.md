# ParaPharma — Frontend Architecture

Layered so the UI can be redesigned freely without touching business rules.

```
src/
  domain/            ← framework-free: NO React, NO state imports
    models/          catalog · shop · inventory · order · location · comparison
    rules/           geo · money · pricing · stock (expiry, FEFO, ledger) ·
                     fulfillment · comparison · search · orderLifecycle
  data/              seed catalogue + demo shops (sample listings)
  state/             store layer
    types.ts         AppState (UiState + StorefrontSelection + DomainData), actions, payloads
    handlers/        one reducer per area: navigation · storefront · orders · shops · inventory
    reducer.ts       routes actions → handlers
    selectors.ts     read-models for the UI (selectComparison, selectActiveOrder, …)
    actions.ts       useAppActions(): typed commands (placeOrder, invoiceOrder, …)
    persistence.ts   localStorage load/save
    index.ts         public API — UI imports from here only
  features/          screens (presentation only), one page per task
    storefront/      CustomerApp + pages: Home · Search · Medicine (strength/qty) ·
                     Compare · Checkout (3-step) · My orders · Order tracking
    portal/          PharmacyApp (sidebar) + pages: Dashboard · Online orders ·
                     Order detail · Counter sale · Invoices · Inventory ·
                     Receive stock · Shop profile · Verification
  app/               App root + hash router (`paths` = every URL in one place)
  shared/ui/         design-system primitives (Button, Card, Badge, Alert, Steps, …)
  shared/lib/        formatting + display labels
  styles/            tokens + global + per-feature CSS
```

## Dependency rule

`features → state → domain`, and `data → domain`. Never the reverse.
UI code should read via **selectors** and write via **`useAppActions()`**;
it must not compute prices, stock or eligibility itself.

## Mapping to the idea brief

| Brief                                              | Where it lives |
|----------------------------------------------------|----------------|
| Shop account, verification, hours, service area     | `models/shop`, `handlers/shops` |
| Batches, expiry, purchase/sale units, counter invoice updates search stock | `models/inventory`, `rules/stock`, `handlers/inventory` |
| Area/location → nearest open shop with stock; price / free-delivery filter; payable total | `rules/geo`, `rules/pricing`, `rules/comparison`, `selectComparison` |
| Bangla / English / transliterated search, explicit strength & form, no substitution | `rules/search` |
| Reserve → Rx review & stock confirm → invoice → dispatch → complete; decline releases stock | `rules/orderLifecycle`, `rules/stock` (reserve/consume/release), `handlers/orders` |
| Shop delivery or simulated rider (Pathao pilot); cold-chain & controlled excluded | `rules/fulfillment` |
| Last stock update + stale flag                     | `rules/stock.isListingStale`, `selectIsShopStale` |

## Moving to the Spring Boot + PostgreSQL backend (Dec 11–20)

`domain/rules` mirrors the backend services one to one. Swap the reducer handlers
for API calls behind the same `useAppActions()` signatures and the screens stay unchanged.
Atomic reservation and **reservation expiry** belong in the backend (expiry is not modelled yet).
