# ParaPharma — Neighbourhood Pharmacy Search & Invoice Sync

**ParaPharma** is a static React capability showcase demonstrating shared, invoice-synced medicine availability across neighbourhood pharmacies in Bangladesh. It connects a **Customer Storefront** and a **Pharmacy Owner / Pharmacist Portal** through one live client-side state store (`localStorage`-persisted with one-click demo reset).

---

## Key Capabilities Demonstrated

- **Multilingual Medicine Search (English, Bangla, Transliterated)**: Search with terms such as `Napa`, `নাপা`, `pyarasitamol`, `Seclo`, `সেকলো`, `seklo`, or `napa 500`.
- **Clinical Disambiguation & Pack Awareness**: Never infers a dose or auto-substitutes a medicine—customers explicitly select strength, dosage form, and unit/strip/pack quantity.
- **Safety Exclusions**: Cold-chain (`Mixtard 30 HM Penfill` / Insulin) and controlled (`Sedil 5mg` / Diazepam) products are excluded from the purchasable catalog, comparison, and checkout with clear policy notices.
- **Shop A vs. Shop B Comparison & Transparency**: Compare open, verified pharmacies by nearest distance (`Shop A` — `0.5 km`, `BDT 100 + BDT 40 = BDT 140`) or lowest delivered total (`Shop B` — `1.2 km`, `BDT 115 + Free Delivery = BDT 115`), filter by free delivery, inspect UTC batch expiry exclusions (`Shop D`), and see stale listing flags (`Shop C`, `>24h`).
- **Live Cross-Portal Invoice Sync**: Issuing a counter invoice for `Shop B`'s last pack (`100 tablets`) in the Pharmacist Portal immediately deducts shared stock and removes `Shop B` from Customer Storefront results for `1 Pack`.
- **Order Reservation, Rx Review & Fulfillment Lifecycle**: Reserve stock at checkout (pickup, shop delivery, or clearly labelled simulated Pathao rider pilot), review and confirm in the Pharmacist Portal, issue invoice once, dispatch, and complete—or decline to release reserved units back to stock.
- **Strict Solid-Color Pharmacy Design**: Rich, clinical solid-color palette (`#0B6E4F`, `#FFFFFF`, `#F4F7F6`, `#0F172A`, `#1D4ED8`) with zero CSS/SVG gradients anywhere.

---

## Sample Data & Privacy Disclosure

- **Sample-Only Data**: All pharmacy names, license numbers, coordinates, stock batches, prices, counter invoices, and online orders are synthetic demonstration records running 100% client-side in your browser. There is no backend server or external API.
- **No Patient Records**: This repository contains zero real patient data. Optional prescription attachment at checkout supports a sample toggle or an ephemeral in-memory browser file selection only, accompanied by an explicit staff-only access notice.

---

## Local Development, Build & Test

Prerequisites: Node.js `>= 20` and npm `>= 10`.

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Run TypeScript typecheck
npm run typecheck

# Build static production bundle into dist/
npm run build

# Run automated test suite (Vitest + Testing Library)
npm test

# Full pre-release check (builds dist/ then runs tests including compiled CSS checks)
npm run build && npm test
```

---

## Static Deployment (Vercel / Netlify / GitHub Pages)

`vite.config.ts` sets `base: './'`, producing a self-contained static bundle in `dist/`:

- **Vercel**: Framework preset `Vite`, build command `npm run build`, output directory `dist`.
- **Netlify**: Build command `npm run build`, publish directory `dist`.
- **GitHub Pages**: Upload/deploy the contents of `dist/` directly; relative `./` asset paths work on both root domains and repository subpaths.

---

## AI-Assisted Development Disclosure

Parts of this capability showcase—including TypeScript scaffolding, UI components, CSS styling, and automated Vitest test suites—were developed with AI-assisted coding tools under human specification, review, and verification.

---

## License

Released under the [MIT License](./LICENSE).
