/**
 * Plain-language medicine summaries shown as the "AI medicine guide" in the
 * prototype. Static sample text for the Round 1 mockup; the real feature
 * (built Dec 11–20) generates these from a vetted drug-information source.
 * Never contains doses or substitution advice.
 */
export interface MedicineInfo {
  usedFor: string[];
  usedForBn: string;
  cautions: string[];
  storage: string;
}

export const MEDICINE_INFO: Record<string, MedicineInfo> = {
  'prod-napa': {
    usedFor: ['Fever', 'Headache and body pain', 'Toothache and mild pain'],
    usedForBn: 'জ্বর, মাথাব্যথা ও হালকা ব্যথা কমাতে ব্যবহৃত হয়।',
    cautions: ['Check other medicines for paracetamol to avoid taking it twice', 'Ask a doctor if you have liver problems', 'See a doctor if fever lasts more than 3 days'],
    storage: 'Store below 30°C, away from moisture.',
  },
  'prod-seclo': {
    usedFor: ['Acidity and heartburn', 'Stomach and duodenal ulcers', 'Acid reflux (GERD)'],
    usedForBn: 'গ্যাস্ট্রিক, বুক জ্বালাপোড়া ও আলসারে ব্যবহৃত হয়।',
    cautions: ['Long-term use should be supervised by a doctor', 'Tell the pharmacist about other regular medicines'],
    storage: 'Store in a dry place below 30°C.',
  },
  'prod-sergel': {
    usedFor: ['Acidity and heartburn', 'Acid reflux (GERD)', 'Stomach ulcers'],
    usedForBn: 'অ্যাসিডিটি ও রিফ্লাক্সে ব্যবহৃত হয়।',
    cautions: ['Long-term use should be supervised by a doctor', 'Tell the pharmacist about other regular medicines'],
    storage: 'Store in a dry place below 30°C.',
  },
  'prod-azithrocin': {
    usedFor: ['Bacterial infections of the chest, throat, ear and skin (as prescribed)'],
    usedForBn: 'ডাক্তারের প্রেসক্রিপশন অনুযায়ী ব্যাকটেরিয়াজনিত সংক্রমণে ব্যবহৃত অ্যান্টিবায়োটিক।',
    cautions: ['Antibiotic: use only with a prescription', 'Finish the full course your doctor gives', 'Does not work for cold or flu viruses'],
    storage: 'Store below 30°C.',
  },
  'prod-monas': {
    usedFor: ['Asthma control (as prescribed)', 'Seasonal allergy symptoms'],
    usedForBn: 'হাঁপানি নিয়ন্ত্রণ ও অ্যালার্জিতে ব্যবহৃত হয়।',
    cautions: ['Not for sudden asthma attacks', 'Report mood or sleep changes to a doctor'],
    storage: 'Store below 30°C, protect from light.',
  },
  'prod-fexo': {
    usedFor: ['Sneezing and runny nose from allergies', 'Itchy skin rash (hives)'],
    usedForBn: 'অ্যালার্জি, হাঁচি ও চুলকানিতে ব্যবহৃত হয়।',
    cautions: ['Avoid taking with fruit juice close to the dose', 'Ask a doctor if you have kidney problems'],
    storage: 'Store below 30°C.',
  },
};
