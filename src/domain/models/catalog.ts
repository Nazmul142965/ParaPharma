/** Catalog: medicines (products) and their sellable variants. */
export type ProductEligibility =
  | 'otc'
  | 'rx_recommended'
  | 'excluded_cold_chain'
  | 'excluded_controlled';

export type DosageForm =
  | 'Tablet'
  | 'Capsule'
  | 'Syrup'
  | 'Suppository'
  | 'Injection'
  | 'Drops';

export type PackUnitType = 'unit' | 'strip' | 'pack';

export interface Product {
  id: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  category: string;
  eligibility: ProductEligibility;
  exclusionReason?: string;
  requiresPrescription: boolean;
  aliasesEn: string[];
  aliasesBn: string[];
  aliasesTranslit: string[];
}

export interface ProductVariant {
  id: string;
  productId: string;
  displayName: string;
  strength: string;
  dosageForm: DosageForm;
  unitLabel: string;
  unitsPerStrip: number;
  stripsPerPack: number;
  unitsPerPack: number;
  packLabel: string;
  supportsUnitSelection: boolean;
  aliases: string[];
}

