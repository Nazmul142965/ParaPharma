import { describe, expect, it } from 'vitest';
import { PRODUCT_VARIANTS, PRODUCTS } from '../data/catalog';
import { searchCatalog } from '../utils/search';
import { appReducer, createInitialState } from '../store/appReducer';

describe('Multilingual catalog search and clinical safety disambiguation', () => {
  it('matches English brand and generic queries', () => {
    const napaRes = searchCatalog('napa', PRODUCTS, PRODUCT_VARIANTS);
    expect(napaRes.excludedMatches).toHaveLength(0);
    expect(napaRes.eligibleMatches.map((m) => m.product.id)).toContain('prod-napa');

    const secloRes = searchCatalog('seclo', PRODUCTS, PRODUCT_VARIANTS);
    expect(secloRes.excludedMatches).toHaveLength(0);
    expect(secloRes.eligibleMatches.map((m) => m.product.id)).toContain('prod-seclo');

    const genericRes = searchCatalog('Paracetamol', PRODUCTS, PRODUCT_VARIANTS);
    expect(genericRes.eligibleMatches.map((m) => m.product.id)).toEqual(['prod-napa']);
  });

  it('matches Bangla Unicode queries (নাপা, সেকলো, প্যারাসিটামল)', () => {
    const napaBn = searchCatalog('নাপা', PRODUCTS, PRODUCT_VARIANTS);
    expect(napaBn.eligibleMatches).toHaveLength(1);
    expect(napaBn.eligibleMatches[0].product.id).toBe('prod-napa');
    expect(napaBn.eligibleMatches[0].matchReason).toContain('Bangla');

    const secloBn = searchCatalog('সেকলো', PRODUCTS, PRODUCT_VARIANTS);
    expect(secloBn.eligibleMatches).toHaveLength(1);
    expect(secloBn.eligibleMatches[0].product.id).toBe('prod-seclo');
    expect(secloBn.eligibleMatches[0].matchReason).toContain('Bangla');

    const paraBn = searchCatalog('প্যারাসিটামল', PRODUCTS, PRODUCT_VARIANTS);
    expect(paraBn.eligibleMatches).toHaveLength(1);
    expect(paraBn.eligibleMatches[0].product.id).toBe('prod-napa');
  });

  it('matches transliterated queries (pyarasitamol, seklo, sarjel)', () => {
    const pyara = searchCatalog('pyarasitamol', PRODUCTS, PRODUCT_VARIANTS);
    expect(pyara.eligibleMatches).toHaveLength(1);
    expect(pyara.eligibleMatches[0].product.id).toBe('prod-napa');
    expect(pyara.eligibleMatches[0].matchReason).toContain('transliterated');

    const seklo = searchCatalog('seklo', PRODUCTS, PRODUCT_VARIANTS);
    expect(seklo.eligibleMatches).toHaveLength(1);
    expect(seklo.eligibleMatches[0].product.id).toBe('prod-seclo');

    const sarjel = searchCatalog('sarjel', PRODUCTS, PRODUCT_VARIANTS);
    expect(sarjel.eligibleMatches).toHaveLength(1);
    expect(sarjel.eligibleMatches[0].product.id).toBe('prod-sergel');
  });

  it('requires explicit strength and dosage form selection without auto-selecting or substituting', () => {
    const napaResult = searchCatalog('Napa', PRODUCTS, PRODUCT_VARIANTS);
    expect(napaResult.eligibleMatches).toHaveLength(1);
    const napaMatch = napaResult.eligibleMatches[0];
    expect(napaMatch.variants).toHaveLength(4);
    expect(napaMatch.variants.map((v) => v.id)).toEqual([
      'var-napa-500-tab',
      'var-napa-665-ext',
      'var-napa-syrup-60ml',
      'var-napa-500-supp',
    ]);

    // Multi-token query highlights matching variants while still returning ALL variants
    const napa500 = searchCatalog('napa 500', PRODUCTS, PRODUCT_VARIANTS);
    expect(napa500.eligibleMatches).toHaveLength(1);
    const match500 = napa500.eligibleMatches[0];
    expect(match500.variants).toHaveLength(4);
    expect(match500.matchedVariantIds).toEqual([
      'var-napa-500-tab',
      'var-napa-500-supp',
    ]);

    const seclo20 = searchCatalog('seclo 20', PRODUCTS, PRODUCT_VARIANTS);
    expect(seclo20.eligibleMatches).toHaveLength(1);
    expect(seclo20.eligibleMatches[0].variants).toHaveLength(2);
    expect(seclo20.eligibleMatches[0].matchedVariantIds).toEqual(['var-seclo-20-cap']);

    // Searching does NOT auto-select a variant in app state
    const initialState = createInitialState(Date.UTC(2026, 0, 15, 12, 0, 0));
    const afterSearch = appReducer(initialState, {
      type: 'SET_SEARCH_QUERY',
      query: 'napa 500',
    });
    expect(afterSearch.selectedProductId).toBeNull();
    expect(afterSearch.selectedVariantId).toBeNull();
    expect(afterSearch.storefrontView).toBe('search');
  });

  it('returns all eligible products and no excluded products on empty/whitespace query', () => {
    const emptyRes = searchCatalog('   ', PRODUCTS, PRODUCT_VARIANTS);
    expect(emptyRes.excludedMatches).toHaveLength(0);
    expect(emptyRes.eligibleMatches.length).toBe(6);
    expect(
      emptyRes.eligibleMatches.every(
        (m) =>
          m.product.eligibility === 'otc' ||
          m.product.eligibility === 'rx_recommended'
      )
    ).toBe(true);
  });

  it('excludes cold-chain (Mixtard / insulin / ইনসুলিন) products from purchasable matches', () => {
    for (const q of ['Mixtard', 'insulin', 'ইনসুলিন']) {
      const res = searchCatalog(q, PRODUCTS, PRODUCT_VARIANTS);
      expect(res.eligibleMatches).toHaveLength(0);
      expect(res.excludedMatches).toHaveLength(1);
      expect(res.excludedMatches[0].product.id).toBe('prod-mixtard');
      expect(res.excludedMatches[0].product.eligibility).toBe('excluded_cold_chain');
      expect(res.excludedMatches[0].matchReason.toLowerCase()).toContain('cold-chain');
      // Ensure zero purchasable variants exist for excluded cold-chain product
      expect(
        PRODUCT_VARIANTS.filter((v) => v.productId === 'prod-mixtard')
      ).toHaveLength(0);
    }
  });

  it('excludes controlled (Sedil / Diazepam / ডায়াজেপাম) products from purchasable matches', () => {
    for (const q of ['Sedil', 'Diazepam', 'ডায়াজেপাম']) {
      const res = searchCatalog(q, PRODUCTS, PRODUCT_VARIANTS);
      expect(res.eligibleMatches).toHaveLength(0);
      expect(res.excludedMatches).toHaveLength(1);
      expect(res.excludedMatches[0].product.id).toBe('prod-sedil');
      expect(res.excludedMatches[0].product.eligibility).toBe('excluded_controlled');
      expect(res.excludedMatches[0].matchReason.toLowerCase()).toContain('controlled');
      expect(
        PRODUCT_VARIANTS.filter((v) => v.productId === 'prod-sedil')
      ).toHaveLength(0);
    }
  });
});
