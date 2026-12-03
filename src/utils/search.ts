import type { Product, ProductVariant } from '../types/domain';

export interface EligibleSearchMatch {
  product: Product;
  variants: ProductVariant[];
  matchedVariantIds: string[];
  matchReason: string;
}

export interface ExcludedSearchMatch {
  product: Product;
  matchReason: string;
}

export interface SearchCatalogResult {
  eligibleMatches: EligibleSearchMatch[];
  excludedMatches: ExcludedSearchMatch[];
}

function normalizeBase(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
}

function normalizePhonetic(text: string): string {
  return normalizeBase(text)
    .replace(/ph/g, 'f')
    .replace(/oo/g, 'u')
    .replace(/ee/g, 'i')
    .replace(/y/g, 'i');
}

function tokenize(query: string): string[] {
  const normalized = normalizeBase(query);
  if (!normalized) {
    return [];
  }
  return normalized.split(' ').filter(Boolean);
}

function tokenMatchesField(token: string, field: string): boolean {
  const normField = normalizeBase(field);
  if (normField.includes(token)) {
    return true;
  }
  const phoneticToken = normalizePhonetic(token);
  const phoneticField = normalizePhonetic(field);
  return phoneticToken.length > 0 && phoneticField.includes(phoneticToken);
}

function getProductFields(product: Product): string[] {
  return [
    product.brandName,
    product.genericName,
    ...product.aliasesEn,
    ...product.aliasesBn,
    ...product.aliasesTranslit,
  ];
}

function getVariantFields(variant: ProductVariant): string[] {
  return [
    variant.displayName,
    variant.strength,
    variant.dosageForm,
    ...variant.aliases,
  ];
}

function isExcludedProduct(product: Product): boolean {
  return (
    product.eligibility === 'excluded_cold_chain' ||
    product.eligibility === 'excluded_controlled'
  );
}

export function searchCatalog(
  query: string,
  products: Product[],
  variants: ProductVariant[]
): SearchCatalogResult {
  const tokens = tokenize(query);
  const eligibleMatches: EligibleSearchMatch[] = [];
  const excludedMatches: ExcludedSearchMatch[] = [];

  if (tokens.length === 0) {
    for (const product of products) {
      if (isExcludedProduct(product)) {
        continue;
      }
      const productVariants = variants.filter((v) => v.productId === product.id);
      eligibleMatches.push({
        product,
        variants: productVariants,
        matchedVariantIds: [],
        matchReason: 'Featured neighbourhood medicine',
      });
    }
    return { eligibleMatches, excludedMatches };
  }

  for (const product of products) {
    const productFields = getProductFields(product);
    const productVariants = variants.filter((v) => v.productId === product.id);
    const combinedFields = [
      ...productFields,
      ...productVariants.flatMap((v) => getVariantFields(v)),
    ];

    const allTokensMatchProduct = tokens.every((token) =>
      combinedFields.some((field) => tokenMatchesField(token, field))
    );

    if (!allTokensMatchProduct) {
      continue;
    }

    if (isExcludedProduct(product)) {
      excludedMatches.push({
        product,
        matchReason:
          product.exclusionReason ||
          'Excluded from ParaPharma MVP catalog and online checkout.',
      });
      continue;
    }

    const matchedVariantIds = productVariants
      .filter((variant) => {
        const variantAndProductFields = [
          ...productFields,
          ...getVariantFields(variant),
        ];
        return tokens.every((token) =>
          variantAndProductFields.some((field) => tokenMatchesField(token, field))
        );
      })
      .map((v) => v.id);

    const matchedBn = tokens.some((t) =>
      product.aliasesBn.some((alias) => tokenMatchesField(t, alias))
    );
    const matchedTranslit = tokens.some((t) =>
      product.aliasesTranslit.some((alias) => tokenMatchesField(t, alias))
    );

    let matchReason = `Matches ${product.brandName} (${product.genericName})`;
    if (matchedBn) {
      matchReason = `Matched Bangla term for ${product.brandName} (${product.genericName})`;
    } else if (matchedTranslit) {
      matchReason = `Matched transliterated term for ${product.brandName} (${product.genericName})`;
    }

    eligibleMatches.push({
      product,
      variants: productVariants,
      matchedVariantIds,
      matchReason,
    });
  }

  return { eligibleMatches, excludedMatches };
}
