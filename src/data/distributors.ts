import type { Distributor } from '../domain/models';

/** Sample distributors (illustrative, not real company contacts). */
export const DISTRIBUTORS: Distributor[] = [
  {
    id: 'dist-1',
    name: 'Dhanmondi Pharma Distribution (sample)',
    phone: '+880 1700-000001',
    manufacturers: ['Beximco Pharmaceuticals', 'Square Pharmaceuticals'],
    cutoffTime: '20:00',
    deliveryNote: 'Next morning by 10:00',
  },
  {
    id: 'dist-2',
    name: 'Central Medicine Supply (sample)',
    phone: '+880 1700-000002',
    manufacturers: ['Healthcare Pharmaceuticals', 'ACI Limited', 'Incepta Pharmaceuticals', 'Renata Limited', 'ACME Laboratories'],
    cutoffTime: '18:00',
    deliveryNote: 'Next day by 14:00',
  },
];

export function distributorFor(manufacturer: string): Distributor {
  return DISTRIBUTORS.find((d) => d.manufacturers.includes(manufacturer)) ?? DISTRIBUTORS[1];
}
