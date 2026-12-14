export type ProductCategory =
  | 'premium-400g'
  | 'premium-900g'
  | 'bogo-combos'
  | 'chaska-bulk';

export interface PackOption {
  id: string;
  label: string;
  barsCount: number; // units / jars in selected pack (kept as barsCount for Firestore schema compatibility)
  price: number;
  originalPrice: number;
  note?: string;
}

export interface NutritionProfile {
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  netCarbs: number;
  fiber: number;
  sugar: number;
  addedSugar: number;
  fat: number;
}

export interface Product {
  id: string;
  sno?: string;
  name: string;
  shortName: string;
  category: ProductCategory;
  categoryLabel: string;
  packSize?: string;
  packingType?: string;
  pcsPerCarton?: string;
  retailPerPc?: number;
  retailPerCtn?: number;
  gstRate?: number;
  spiceLevel?: 'Mild & Sweet' | 'Medium' | 'Spicy' | 'Tangy & Spicy';
  tagline: string;
  description: string;
  longDescription: string;
  price: number;
  originalPrice: number;
  image?: string;
  imageAlt: string;
  customVisual?: 'monthly-box' | 'bogo-twin';
  accentColor: string;
  highlightNote?: string;
  rating: number;
  reviewCount: number;
  stock: number;
  isCustomizableBox?: boolean;
  hasFlavorVariants?: boolean;
  nutrition: NutritionProfile;
  ingredients: string[];
  allergens: string[];
  dietary: string[];
  packOptions: PackOption[];
  isHidden?: boolean;
  isCustom?: boolean;
}

export interface PromoOffer {
  code: string;
  discountPercent: number;
  minOrder: number;
  label: string;
  active: boolean;
}

export interface ReviewItem {
  id: string;
  author: string;
  role: string;
  city: string;
  productPurchased: string;
  rating: number;
  quote: string;
  outcome: string;
}

export interface CraftPillar {
  index: string;
  title: string;
  description: string;
  proof: string;
}

const baseUrl = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';

const assetPath = (relativePath: string) =>
  `${baseUrl}${relativePath.replace(/^\//, '')}`;

export function resolveProductImage(rawImage?: string): string | undefined {
  if (!rawImage) return undefined;
  const trimmed = rawImage.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return undefined;
  }
  const normalized = trimmed.replace(/^\/Clean-Protein-Bars\//, '').replace(/^\//, '');
  return assetPath(normalized);
}

export const PICKLE_IMAGES = {
  hero: 'src/assets/images/hero_nibbles_pickles_1797245809002.jpg',
  mixed: 'src/assets/images/pickle_mixed_premium_1797245809824.jpg',
  mango: 'src/assets/images/pickle_mango_achar_1797245812168.jpg',
  lime: 'src/assets/images/pickle_lime_specialty_1797245811695.jpg',
  chilli: 'src/assets/images/pickle_chilli_garlic_1797245812231.jpg',
  chutney: 'src/assets/images/pickle_mango_chutney_1797245813020.jpg',
} as const;

export const PRESET_PRODUCT_IMAGES: { label: string; path: string }[] = [
  { label: 'Mixed Vegetable Pickle', path: PICKLE_IMAGES.mixed },
  { label: 'Mango Pickle (Achar)', path: PICKLE_IMAGES.mango },
  { label: 'Lime & Amla Specialty', path: PICKLE_IMAGES.lime },
  { label: 'Chilli, Garlic & Ginger', path: PICKLE_IMAGES.chilli },
  { label: 'Sweet Mango Chutney', path: PICKLE_IMAGES.chutney },
];

export const HERO_IMAGE = assetPath(PICKLE_IMAGES.hero);

/**
 * Legacy pre-replacement bar IDs filtered out if stale overrides exist in Firestore.
 */
export const LEGACY_REPLACED_PRODUCT_IDS = new Set([
  'protein-crunch-dark-chocolate',
  'protein-crunch-peanut-butter',
  'protein-crunch-cookies-cream',
  'energy-boost-mixed-berry',
  'variety-pack-8',
  'monthly-club-12',
]);

/**
 * Complete 22-SKU Pachranga Agro Foods Pvt. Ltd. — NIBBLES PICKLE Customer Catalog
 * Effective from 27/06/2026 (Panipat, Haryana · ISO 22000:2018 Certified · 5% GST incl.)
 */
export const NIBBLES_PRODUCTS: Product[] = [
  // ── 400g & 500g PET Bottles (S.No. 1 – 8) ─────────────────────────────────
  {
    id: 'nibbles-mixed-premium-400g',
    sno: '1',
    name: 'Mixed Pickle (Premium) — 400g',
    shortName: 'Mixed Premium (400g)',
    category: 'premium-400g',
    categoryLabel: '400g PET Bottle',
    packSize: '400g',
    packingType: 'PET Bottle',
    pcsPerCarton: '24',
    retailPerPc: 70,
    retailPerCtn: 1680,
    gstRate: 5,
    spiceLevel: 'Tangy & Spicy',
    tagline: 'Signature Panipat pachranga medley of mango, carrot, lime, turnip & chilli',
    description:
      'Authentic Pachranga mixed vegetable pickle slow-matured in mustard oil with roasted fenugreek, fennel, and whole Panipat spices.',
    longDescription:
      'Crafted in Panipat by Pachranga Agro Foods Pvt. Ltd., our signature 400g Mixed Premium Pickle brings together hand-cut carrots, raw mangoes, limes, turnips, and green chillies cured in aromatic mustard oil and freshly ground masalas. Ideal everyday companion for parathas, dal-chawal, and lunchboxes.',
    price: 95,
    originalPrice: 110,
    image: assetPath(PICKLE_IMAGES.mixed),
    imageAlt: 'Nibbles Mixed Vegetable Premium Pickle 400g clear PET bottle with spiced mustard oil',
    accentColor: '#A9441A',
    highlightNote: 'Bestseller',
    rating: 4.9,
    reviewCount: 412,
    stock: 120,
    nutrition: {
      servingSize: '400g PET Bottle',
      calories: 148,
      protein: 2,
      carbs: 11,
      netCarbs: 8,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 11,
    },
    ingredients: [
      'Mixed vegetables & fruits (raw mango, carrot, lime, turnip, green chilli)',
      'Refined mustard & edible vegetable oil',
      'Iodized salt',
      'Whole spices (fenugreek, fennel, nigella, mustard seeds)',
      'Red chilli powder & turmeric',
      'Acidity regulator (INS 260)',
    ],
    allergens: ['Contains mustard seeds. Packed in an ISO 22000:2018 certified Panipat facility.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Panipat Craft', '5% GST Incl.'],
    packOptions: [
      { id: 'single-400g', label: 'Single Bottle (400g)', barsCount: 1, price: 95, originalPrice: 110, note: 'Save 14%' },
      { id: 'pack-2-400g', label: 'Pack of 2 (2 × 400g)', barsCount: 2, price: 180, originalPrice: 220, note: 'Save 18%' },
      { id: 'ctn-24-400g', label: 'Full Carton (24 Bottles)', barsCount: 24, price: 1680, originalPrice: 2640, note: '₹70/pc' },
    ],
  },
  {
    id: 'nibbles-mango-premium-400g',
    sno: '2',
    name: 'Mango Pickle (Premium) — 400g',
    shortName: 'Mango Premium (400g)',
    category: 'premium-400g',
    categoryLabel: '400g PET Bottle',
    packSize: '400g',
    packingType: 'PET Bottle',
    pcsPerCarton: '24',
    retailPerPc: 70,
    retailPerCtn: 1680,
    gstRate: 5,
    spiceLevel: 'Spicy',
    tagline: 'Firm sun-cured raw mango chunks in deep roasted fenugreek & fennel masala',
    description:
      'Classic North Indian Aam ka Achar made with orchard-selected tart raw mangoes, coarse-ground methi, saunf, and spiced mustard oil.',
    longDescription:
      'Every jar of Nibbles Mango Premium Pickle uses crisp, fibrous green mangoes salted and cured under controlled hygienic conditions before folding into roasted fenugreek, fennel, kalonji, and Kashmiri chilli oil for authentic homemade depth.',
    price: 95,
    originalPrice: 110,
    image: assetPath(PICKLE_IMAGES.mango),
    imageAlt: 'Nibbles Mango Premium Pickle 400g PET bottle alongside fresh green mango and spices',
    accentColor: '#B84A14',
    highlightNote: 'Bestseller',
    rating: 4.9,
    reviewCount: 386,
    stock: 110,
    nutrition: {
      servingSize: '400g PET Bottle',
      calories: 162,
      protein: 2,
      carbs: 12,
      netCarbs: 9,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 12,
    },
    ingredients: [
      'Raw green mango pieces (68%)',
      'Edible mustard oil',
      'Iodized salt',
      'Fenugreek seeds, fennel seeds, nigella seeds',
      'Red chilli, turmeric, asafoetida (hing)',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Zero Artificial Colours', '5% GST Incl.'],
    packOptions: [
      { id: 'single-400g', label: 'Single Bottle (400g)', barsCount: 1, price: 95, originalPrice: 110, note: 'Save 14%' },
      { id: 'pack-2-400g', label: 'Pack of 2 (2 × 400g)', barsCount: 2, price: 180, originalPrice: 220, note: 'Save 18%' },
      { id: 'ctn-24-400g', label: 'Full Carton (24 Bottles)', barsCount: 24, price: 1680, originalPrice: 2640, note: '₹70/pc' },
    ],
  },
  {
    id: 'nibbles-lime-spicy-premium-400g',
    sno: '3',
    name: 'Lime Spicy Pickle (Premium) — 400g',
    shortName: 'Lime Spicy (400g)',
    category: 'premium-400g',
    categoryLabel: '400g PET Bottle',
    packSize: '400g',
    packingType: 'PET Bottle',
    pcsPerCarton: '24',
    retailPerPc: 70,
    retailPerCtn: 1680,
    gstRate: 5,
    spiceLevel: 'Tangy & Spicy',
    tagline: 'Zesty kagzi lime quarters matured with black salt, carom & crushed chilli',
    description:
      'Bold, lip-smacking Nimbu Achar cured till melt-in-the-mouth tender in warming ajwain, black pepper, and red chilli spice.',
    longDescription:
      'Thin-skinned juicy limes are quartered and naturally softened with rock salt, roasted carom seeds, crushed black pepper, and red chilli before resting in spiced oil. Brightens up khichdi, curd rice, and stuffed parathas effortlessly.',
    price: 95,
    originalPrice: 110,
    image: assetPath(PICKLE_IMAGES.lime),
    imageAlt: 'Nibbles Lime Spicy Premium Pickle 400g PET bottle with fresh halved lime and whole spices',
    accentColor: '#B57416',
    highlightNote: 'Zesty',
    rating: 4.8,
    reviewCount: 228,
    stock: 95,
    nutrition: {
      servingSize: '400g PET Bottle',
      calories: 118,
      protein: 1,
      carbs: 14,
      netCarbs: 11,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 6,
    },
    ingredients: [
      'Fresh kagzi lime pieces (70%)',
      'Iodized salt & black salt',
      'Edible mustard oil',
      'Red chilli, carom seeds (ajwain), black pepper',
      'Turmeric, clove & fenugreek',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Traditional Cure', '5% GST Incl.'],
    packOptions: [
      { id: 'single-400g', label: 'Single Bottle (400g)', barsCount: 1, price: 95, originalPrice: 110, note: 'Save 14%' },
      { id: 'pack-2-400g', label: 'Pack of 2 (2 × 400g)', barsCount: 2, price: 180, originalPrice: 220, note: 'Save 18%' },
      { id: 'ctn-24-400g', label: 'Full Carton (24 Bottles)', barsCount: 24, price: 1680, originalPrice: 2640, note: '₹70/pc' },
    ],
  },
  {
    id: 'nibbles-green-chilli-premium-400g',
    sno: '4',
    name: 'Green Chilli Pickle (Premium) — 400g',
    shortName: 'Green Chilli (400g)',
    category: 'premium-400g',
    categoryLabel: '400g PET Bottle',
    packSize: '400g',
    packingType: 'PET Bottle',
    pcsPerCarton: '24',
    retailPerPc: 70,
    retailPerCtn: 1680,
    gstRate: 5,
    spiceLevel: 'Spicy',
    tagline: 'Crisp slit green chillies packed with coarse mustard, fennel & tang',
    description:
      'Fiery yet balanced Hari Mirch Achar tossed in crushed yellow rai, dry mango powder, and golden mustard oil.',
    longDescription:
      'Firm, farm-fresh green chillies slit lengthwise so every bite soaks up our signature Panipat spice blend of cracked mustard seeds, fennel, turmeric, and amchur. Crisp texture with clean heat that elevates every meal.',
    price: 95,
    originalPrice: 110,
    image: assetPath(PICKLE_IMAGES.chilli),
    imageAlt: 'Nibbles Green Chilli Premium Pickle 400g PET bottle with fresh green chillies and spices',
    accentColor: '#3D6B2A',
    highlightNote: 'Spicy Favorite',
    rating: 4.8,
    reviewCount: 249,
    stock: 90,
    nutrition: {
      servingSize: '400g PET Bottle',
      calories: 134,
      protein: 2,
      carbs: 10,
      netCarbs: 7,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 10,
    },
    ingredients: [
      'Fresh green chillies (65%)',
      'Edible mustard oil',
      'Split yellow mustard (rai), fennel, fenugreek',
      'Iodized salt, dry mango powder (amchur), turmeric',
      'Acidity regulator (INS 260)',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Panipat Spice Blend', '5% GST Incl.'],
    packOptions: [
      { id: 'single-400g', label: 'Single Bottle (400g)', barsCount: 1, price: 95, originalPrice: 110, note: 'Save 14%' },
      { id: 'pack-2-400g', label: 'Pack of 2 (2 × 400g)', barsCount: 2, price: 180, originalPrice: 220, note: 'Save 18%' },
      { id: 'ctn-24-400g', label: 'Full Carton (24 Bottles)', barsCount: 24, price: 1680, originalPrice: 2640, note: '₹70/pc' },
    ],
  },
  {
    id: 'nibbles-mango-lime-chilli-400g',
    sno: '5',
    name: 'Mango, Lime & Chilli (Premium) — 400g',
    shortName: 'Mango, Lime & Chilli (400g)',
    category: 'premium-400g',
    categoryLabel: '400g PET Bottle',
    packSize: '400g',
    packingType: 'PET Bottle',
    pcsPerCarton: '24',
    retailPerPc: 70,
    retailPerCtn: 1680,
    gstRate: 5,
    spiceLevel: 'Tangy & Spicy',
    tagline: 'Triple-tadka trio of raw mango, tangy lime & crisp green chilli in one jar',
    description:
      'India’s three most loved pickle flavors balanced together in one aromatic 400g PET bottle for effortless table variety.',
    longDescription:
      'Can’t pick between mango, lime, or green chilli? This crowd-favorite Panipat trio blends tender mango wedges, zesty lime quarters, and spicy green chillies in one richly spiced mustard-oil base.',
    price: 95,
    originalPrice: 110,
    image: assetPath(PICKLE_IMAGES.mixed),
    imageAlt: 'Nibbles Mango, Lime and Chilli Premium Pickle 400g PET bottle',
    accentColor: '#9E4B18',
    highlightNote: '3-in-1 Trio',
    rating: 4.9,
    reviewCount: 194,
    stock: 85,
    nutrition: {
      servingSize: '400g PET Bottle',
      calories: 146,
      protein: 2,
      carbs: 11,
      netCarbs: 8,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 11,
    },
    ingredients: [
      'Raw mango, kagzi lime & green chilli (66%)',
      'Edible mustard oil',
      'Iodized salt',
      'Fennel, fenugreek, cracked mustard, red chilli, turmeric',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', '3-in-1 Blend', '5% GST Incl.'],
    packOptions: [
      { id: 'single-400g', label: 'Single Bottle (400g)', barsCount: 1, price: 95, originalPrice: 110, note: 'Save 14%' },
      { id: 'pack-2-400g', label: 'Pack of 2 (2 × 400g)', barsCount: 2, price: 180, originalPrice: 220, note: 'Save 18%' },
      { id: 'ctn-24-400g', label: 'Full Carton (24 Bottles)', barsCount: 24, price: 1680, originalPrice: 2640, note: '₹70/pc' },
    ],
  },
  {
    id: 'nibbles-specialty-sweet-amla-400g',
    sno: '6',
    name: 'Lime Sweet, TCP Sweet, Karela, Amla & Lasuda — 400g',
    shortName: 'Lime Sweet / Karela / Amla (400g)',
    category: 'premium-400g',
    categoryLabel: '400g Specialty PET Bottle',
    packSize: '400g',
    packingType: 'PET Bottle',
    pcsPerCarton: '24',
    retailPerPc: 90,
    retailPerCtn: 2160,
    gstRate: 5,
    spiceLevel: 'Mild & Sweet',
    tagline: 'Choose from 5 regional classics: Lime Sweet, TCP Sweet, Karela, Amla or Lasuda',
    description:
      'Heritage Panipat specialty range in 400g PET bottles—select your favorite variant from Sweet Lime, TCP Sweet, Karela, Amla, or Lasuda.',
    longDescription:
      'Traditional North Indian delicacies rarely found outside artisan kitchens: sweet-tangy Khatta Meetha Lime, spiced Turnip-Cauliflower-Pea (TCP Sweet), mildly spiced Karela (bitter gourd), vitamin-rich Amla (Indian gooseberry), and rare orchard Lasuda.',
    price: 115,
    originalPrice: 130,
    image: assetPath(PICKLE_IMAGES.lime),
    imageAlt: 'Nibbles Specialty 400g PET bottle featuring Sweet Lime, Amla, Karela and Lasuda pickles',
    accentColor: '#9C6B14',
    highlightNote: '5 Flavors',
    rating: 4.9,
    reviewCount: 274,
    stock: 90,
    hasFlavorVariants: true,
    nutrition: {
      servingSize: '400g PET Bottle',
      calories: 165,
      protein: 2,
      carbs: 26,
      netCarbs: 23,
      fiber: 3,
      sugar: 16,
      addedSugar: 12,
      fat: 6,
    },
    ingredients: [
      'Selected specialty fruit/vegetable (Lime / Turnip-Carrot-Cauliflower / Karela / Amla / Lasuda)',
      'Sugar / jaggery (in sweet variants)',
      'Edible mustard oil, iodized & black salt',
      'Roasted cumin, fennel, clove, cardamom & red chilli',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', '5 Regional Variants', '5% GST Incl.'],
    packOptions: [
      { id: 'lime-sweet-400g', label: 'Lime Sweet (400g)', barsCount: 1, price: 115, originalPrice: 130, note: 'Save 12%' },
      { id: 'tcp-sweet-400g', label: 'TCP Sweet (400g)', barsCount: 1, price: 115, originalPrice: 130, note: 'Save 12%' },
      { id: 'karela-400g', label: 'Karela (400g)', barsCount: 1, price: 115, originalPrice: 130, note: 'Save 12%' },
      { id: 'amla-400g', label: 'Amla (400g)', barsCount: 1, price: 115, originalPrice: 130, note: 'Save 12%' },
      { id: 'lasuda-400g', label: 'Lasuda (400g)', barsCount: 1, price: 115, originalPrice: 130, note: 'Save 12%' },
      { id: 'ctn-24-400g', label: 'Full Carton (24 Bottles)', barsCount: 24, price: 2160, originalPrice: 3120, note: '₹90/pc' },
    ],
  },
  {
    id: 'nibbles-gourmet-stuffed-garlic-400g',
    sno: '7',
    name: 'Dela, Red Chilli Stuffed, Garlic & Ginger — 400g',
    shortName: 'Stuffed Chilli / Garlic / Dela (400g)',
    category: 'premium-400g',
    categoryLabel: '400g Gourmet PET Bottle',
    packSize: '400g',
    packingType: 'PET Bottle',
    pcsPerCarton: '24',
    retailPerPc: 120,
    retailPerCtn: 2880,
    gstRate: 5,
    spiceLevel: 'Spicy',
    tagline: 'Handcrafted gourmet selection: Rajasthani Dela, Banarasi Stuffed Red Chilli, Garlic or Ginger',
    description:
      'Premium artisan pickles in 400g PET bottles—choose whole marinated Garlic, julienned Ginger, Stuffed Red Chilli, or wild Dela berries.',
    longDescription:
      'Our prized gourmet lineup crafted with labor-intensive traditional methods: hand-stuffed plump red chillies (Bharwan Lal Mirch), whole peeled garlic cloves mellowed in spices, tender ginger strips, and desert-grown Dela (ker) berries.',
    price: 165,
    originalPrice: 190,
    image: assetPath(PICKLE_IMAGES.chilli),
    imageAlt: 'Nibbles Gourmet Stuffed Red Chilli, Garlic, Ginger and Dela Pickle 400g PET bottle',
    accentColor: '#A62820',
    highlightNote: 'Gourmet · 4 Flavors',
    rating: 4.9,
    reviewCount: 318,
    stock: 75,
    hasFlavorVariants: true,
    nutrition: {
      servingSize: '400g PET Bottle',
      calories: 174,
      protein: 3,
      carbs: 15,
      netCarbs: 12,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 12,
    },
    ingredients: [
      'Hand-selected Dela / Stuffed Red Chilli / Peeled Garlic / Fresh Ginger',
      'Cold-pressed mustard oil',
      'Dry mango powder (amchur), roasted fennel, carom & fenugreek',
      'Iodized salt, turmeric, asafoetida',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Hand-Crafted Gourmet', '5% GST Incl.'],
    packOptions: [
      { id: 'dela-400g', label: 'Dela (400g)', barsCount: 1, price: 165, originalPrice: 190, note: 'Save 13%' },
      { id: 'red-chilli-stuffed-400g', label: 'Red Chilli Stuffed (400g)', barsCount: 1, price: 165, originalPrice: 190, note: 'Save 13%' },
      { id: 'garlic-400g', label: 'Garlic (400g)', barsCount: 1, price: 165, originalPrice: 190, note: 'Save 13%' },
      { id: 'ginger-400g', label: 'Ginger (400g)', barsCount: 1, price: 165, originalPrice: 190, note: 'Save 13%' },
      { id: 'ctn-24-400g', label: 'Full Carton (24 Bottles)', barsCount: 24, price: 2880, originalPrice: 4560, note: '₹120/pc' },
    ],
  },
  {
    id: 'nibbles-mango-chutney-sweet-500g',
    sno: '8',
    name: 'Mango Chutney (Sweet) — 500g',
    shortName: 'Mango Chutney Sweet (500g)',
    category: 'premium-400g',
    categoryLabel: '500g PET Bottle',
    packSize: '500g',
    packingType: 'PET Bottle',
    pcsPerCarton: '24',
    retailPerPc: 120,
    retailPerCtn: 2880,
    gstRate: 5,
    spiceLevel: 'Mild & Sweet',
    tagline: 'Slow-simmered shredded mango preserve spiced with cardamom, nigella & raisins',
    description:
      'Glossy, jewel-amber Sweet Mango Chutney (500g) with gentle sweet-tangy warmth—perfect with parathas, theplas, puris, and cheese boards.',
    longDescription:
      'Finely shredded orchard mangoes slow-cooked into a rich, spoonable amber glaze scented with green cardamom, kalonji, roasted cumin, and mild Kashmiri chilli. A beloved family staple for breakfast parathas and festive thalis.',
    price: 165,
    originalPrice: 190,
    image: assetPath(PICKLE_IMAGES.chutney),
    imageAlt: 'Nibbles Sweet Mango Chutney 500g clear PET bottle with brass tasting spoon',
    accentColor: '#C47E12',
    highlightNote: '500g Pack',
    rating: 4.9,
    reviewCount: 295,
    stock: 92,
    nutrition: {
      servingSize: '500g PET Bottle',
      calories: 238,
      protein: 1,
      carbs: 58,
      netCarbs: 56,
      fiber: 2,
      sugar: 46,
      addedSugar: 38,
      fat: 0,
    },
    ingredients: [
      'Shredded mango pulp & slices (48%)',
      'Cane sugar',
      'Iodized salt & black salt',
      'Green cardamom, nigella seeds (kalonji), roasted cumin',
      'Mild red chilli & melon seeds',
    ],
    allergens: ['Zero oil recipe. Packed in an ISO 22000:2018 certified facility.'],
    dietary: ['100% Vegetarian', 'Oil-Free Chutney', 'ISO 22000:2018', '5% GST Incl.'],
    packOptions: [
      { id: 'single-500g', label: 'Single Bottle (500g)', barsCount: 1, price: 165, originalPrice: 190, note: 'Save 13%' },
      { id: 'pack-2-500g', label: 'Pack of 2 (2 × 500g)', barsCount: 2, price: 310, originalPrice: 380, note: 'Save 18%' },
      { id: 'ctn-24-500g', label: 'Full Carton (24 Bottles)', barsCount: 24, price: 2880, originalPrice: 4560, note: '₹120/pc' },
    ],
  },

  // ── BOGO Twin Value Packs (S.No. 8 BOGO & S.No. 14 BOGO) ──────────────────
  {
    id: 'nibbles-bogo-400g-twin',
    sno: '8 (BOGO)',
    name: 'Mixed / Mango / Lime / Green Chilli (BOGO) — 400g + 400g',
    shortName: 'BOGO Twin Pack (400g+400g)',
    category: 'bogo-combos',
    categoryLabel: 'BOGO Twin PET Jar',
    packSize: '400g + 400g',
    packingType: 'PET Jar',
    pcsPerCarton: '24+24',
    retailPerPc: 125,
    retailPerCtn: 3000,
    gstRate: 5,
    spiceLevel: 'Tangy & Spicy',
    tagline: 'Buy 1 Get 1 twin value offer (800g total) — choose Mixed, Mango, Lime or Green Chilli',
    description:
      'Double the Panipat flavor at unbeatable value: two 400g PET jars bundled together (800g net weight) in your favorite classic pickle.',
    longDescription:
      'Our official Pachranga BOGO (Buy One Get One) 400g + 400g twin jar bundle gives Indian households 800g of freshly packed Nibbles pickle at an MRP of just ₹160. Pick from Mixed, Mango, Lime Spicy, or Green Chilli.',
    price: 145,
    originalPrice: 160,
    image: assetPath(PICKLE_IMAGES.mixed),
    imageAlt: 'Nibbles BOGO 400g plus 400g Twin Jar Pickle Value Pack',
    customVisual: 'bogo-twin',
    accentColor: '#007A6E',
    highlightNote: 'BOGO 1+1 Value',
    rating: 4.9,
    reviewCount: 512,
    stock: 140,
    hasFlavorVariants: true,
    nutrition: {
      servingSize: '400g + 400g PET Jar',
      calories: 148,
      protein: 2,
      carbs: 11,
      netCarbs: 8,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 11,
    },
    ingredients: [
      '2 × 400g sealed PET jars (800g net)',
      'Choice of Mixed / Mango / Lime Spicy / Green Chilli pickle',
      'Edible mustard oil, iodized salt & whole Panipat spices',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'BOGO Twin Value', 'ISO 22000:2018', '5% GST Incl.'],
    packOptions: [
      { id: 'bogo-mixed-400', label: 'Mixed BOGO (400g+400g)', barsCount: 2, price: 145, originalPrice: 160, note: '1+1 Pack' },
      { id: 'bogo-mango-400', label: 'Mango BOGO (400g+400g)', barsCount: 2, price: 145, originalPrice: 160, note: '1+1 Pack' },
      { id: 'bogo-lime-400', label: 'Lime BOGO (400g+400g)', barsCount: 2, price: 145, originalPrice: 160, note: '1+1 Pack' },
      { id: 'bogo-chilli-400', label: 'Green Chilli BOGO (400g+400g)', barsCount: 2, price: 145, originalPrice: 160, note: '1+1 Pack' },
      { id: 'ctn-24-bogo-400', label: 'Full Carton (24+24 Jars)', barsCount: 48, price: 3000, originalPrice: 3840, note: '₹125/set' },
    ],
  },
  {
    id: 'nibbles-bogo-900g-twin',
    sno: '14 (BOGO)',
    name: 'Mixed / Mango / Lime / Green Chilli (BOGO) — 900g + 900g',
    shortName: 'BOGO Family Twin (900g+900g)',
    category: 'bogo-combos',
    categoryLabel: 'BOGO Family PET Jar',
    packSize: '900g + 900g',
    packingType: 'PET Jar',
    pcsPerCarton: '12+12',
    retailPerPc: 210,
    retailPerCtn: 2520,
    gstRate: 5,
    spiceLevel: 'Tangy & Spicy',
    tagline: 'Mega 1.8 kg BOGO twin bundle (2 × 900g PET Jars) in Mixed, Mango, Lime or Green Chilli',
    description:
      'Best value family stock-up: two full-size 900g PET jars (1.8 kg total) at one super-saver BOGO bundle price.',
    longDescription:
      'Built for Indian families who never let the achar jar run empty. Get two 900g crystal-clear PET jars (1.8 kg total) of our signature Panipat Mixed, Mango, Lime, or Green Chilli pickle with sealed freshness.',
    price: 275,
    originalPrice: 320,
    image: assetPath(PICKLE_IMAGES.mango),
    imageAlt: 'Nibbles BOGO 900g plus 900g Family Twin Jar Pickle Value Pack',
    customVisual: 'bogo-twin',
    accentColor: '#007A6E',
    highlightNote: 'BOGO 1.8 kg',
    rating: 4.9,
    reviewCount: 446,
    stock: 115,
    hasFlavorVariants: true,
    nutrition: {
      servingSize: '900g + 900g PET Jar',
      calories: 148,
      protein: 2,
      carbs: 11,
      netCarbs: 8,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 11,
    },
    ingredients: [
      '2 × 900g sealed PET jars (1.8 kg net)',
      'Choice of Mixed / Mango / Lime Spicy / Green Chilli pickle',
      'Edible mustard oil, iodized salt & whole Panipat spices',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'BOGO 1.8 kg Saver', 'ISO 22000:2018', '5% GST Incl.'],
    packOptions: [
      { id: 'bogo-mixed-900', label: 'Mixed BOGO (900g+900g)', barsCount: 2, price: 275, originalPrice: 320, note: 'Save 14%' },
      { id: 'bogo-mango-900', label: 'Mango BOGO (900g+900g)', barsCount: 2, price: 275, originalPrice: 320, note: 'Save 14%' },
      { id: 'bogo-lime-900', label: 'Lime BOGO (900g+900g)', barsCount: 2, price: 275, originalPrice: 320, note: 'Save 14%' },
      { id: 'bogo-chilli-900', label: 'Green Chilli BOGO (900g+900g)', barsCount: 2, price: 275, originalPrice: 320, note: 'Save 14%' },
      { id: 'ctn-12-bogo-900', label: 'Full Carton (12+12 Jars)', barsCount: 24, price: 2520, originalPrice: 3840, note: '₹210/set' },
    ],
  },

  // ── 900g Family PET Jars (S.No. 9 – 16) ───────────────────────────────────
  {
    id: 'nibbles-mixed-premium-900g',
    sno: '9',
    name: 'Mixed Pickle (Premium) — 900g',
    shortName: 'Mixed Premium (900g)',
    category: 'premium-900g',
    categoryLabel: '900g PET Jar',
    packSize: '900g',
    packingType: 'PET Jar',
    pcsPerCarton: '12',
    retailPerPc: 115,
    retailPerCtn: 1380,
    gstRate: 5,
    spiceLevel: 'Tangy & Spicy',
    tagline: 'Generous 900g family jar of our iconic Panipat mixed vegetable achar',
    description:
      'Family-sized 900g wide-mouth PET jar filled with crunchy carrots, raw mango, lime, turnip, and green chillies in spiced mustard oil.',
    longDescription:
      'The dining-table staple across North India. Our 900g Mixed Premium PET Jar delivers over double the quantity of the 400g bottle with an easy-scoop wide mouth and airtight screw cap to preserve traditional aroma for months.',
    price: 155,
    originalPrice: 180,
    image: assetPath(PICKLE_IMAGES.mixed),
    imageAlt: 'Nibbles Mixed Vegetable Premium Pickle 900g PET jar',
    accentColor: '#A9441A',
    highlightNote: 'Family Pack',
    rating: 4.9,
    reviewCount: 334,
    stock: 105,
    nutrition: {
      servingSize: '900g PET Jar',
      calories: 148,
      protein: 2,
      carbs: 11,
      netCarbs: 8,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 11,
    },
    ingredients: [
      'Mixed vegetables & fruits (raw mango, carrot, lime, turnip, green chilli)',
      'Edible mustard oil',
      'Iodized salt, fenugreek, fennel, nigella & mustard seeds',
      'Red chilli, turmeric & acidity regulator (INS 260)',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Wide-Mouth Jar', '5% GST Incl.'],
    packOptions: [
      { id: 'single-900g', label: 'Single Jar (900g)', barsCount: 1, price: 155, originalPrice: 180, note: 'Save 14%' },
      { id: 'pack-2-900g', label: 'Pack of 2 (2 × 900g)', barsCount: 2, price: 295, originalPrice: 360, note: 'Save 18%' },
      { id: 'ctn-12-900g', label: 'Full Carton (12 Jars)', barsCount: 12, price: 1380, originalPrice: 2160, note: '₹115/pc' },
    ],
  },
  {
    id: 'nibbles-mango-premium-900g',
    sno: '10',
    name: 'Mango Pickle (Premium) — 900g',
    shortName: 'Mango Premium (900g)',
    category: 'premium-900g',
    categoryLabel: '900g PET Jar',
    packSize: '900g',
    packingType: 'PET Jar',
    pcsPerCarton: '12',
    retailPerPc: 115,
    retailPerCtn: 1380,
    gstRate: 5,
    spiceLevel: 'Spicy',
    tagline: '900g family jar of classic sun-cured Panipat raw mango achar',
    description:
      'Hearty raw mango cuts steeped in thick fenugreek, fennel, and red chilli masala—our most reordered 900g household jar.',
    longDescription:
      'Packed in a sturdy, leak-proof 900g PET jar, Nibbles Mango Premium gives you authentic dadi-style masala depth in every spoonful. Great for everyday meals, travel tiffins, and gifting.',
    price: 155,
    originalPrice: 180,
    image: assetPath(PICKLE_IMAGES.mango),
    imageAlt: 'Nibbles Mango Premium Pickle 900g PET jar',
    accentColor: '#B84A14',
    highlightNote: 'Most Reordered',
    rating: 4.9,
    reviewCount: 362,
    stock: 110,
    nutrition: {
      servingSize: '900g PET Jar',
      calories: 162,
      protein: 2,
      carbs: 12,
      netCarbs: 9,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 12,
    },
    ingredients: [
      'Raw green mango pieces (68%)',
      'Edible mustard oil',
      'Iodized salt, fenugreek, fennel, kalonji',
      'Red chilli, turmeric, asafoetida (hing)',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Zero Artificial Colours', '5% GST Incl.'],
    packOptions: [
      { id: 'single-900g', label: 'Single Jar (900g)', barsCount: 1, price: 155, originalPrice: 180, note: 'Save 14%' },
      { id: 'pack-2-900g', label: 'Pack of 2 (2 × 900g)', barsCount: 2, price: 295, originalPrice: 360, note: 'Save 18%' },
      { id: 'ctn-12-900g', label: 'Full Carton (12 Jars)', barsCount: 12, price: 1380, originalPrice: 2160, note: '₹115/pc' },
    ],
  },
  {
    id: 'nibbles-lime-spicy-premium-900g',
    sno: '11',
    name: 'Lime Spicy Pickle (Premium) — 900g',
    shortName: 'Lime Spicy (900g)',
    category: 'premium-900g',
    categoryLabel: '900g PET Jar',
    packSize: '900g',
    packingType: 'PET Jar',
    pcsPerCarton: '12',
    retailPerPc: 115,
    retailPerCtn: 1380,
    gstRate: 5,
    spiceLevel: 'Tangy & Spicy',
    tagline: '900g jar of slow-matured spicy kagzi lime wedges with ajwain & black salt',
    description:
      'Tangy, aromatic Nimbu Achar in a 900g family jar—naturally mellowed for rich citrus zing and comforting digestive spice.',
    longDescription:
      'Matured with roasted carom seeds, black pepper, and Kashmiri red chilli until every lime piece turns fork-tender and deeply flavorful. A pantry essential in 900g family sizing.',
    price: 155,
    originalPrice: 180,
    image: assetPath(PICKLE_IMAGES.lime),
    imageAlt: 'Nibbles Lime Spicy Premium Pickle 900g PET jar',
    accentColor: '#B57416',
    rating: 4.8,
    reviewCount: 189,
    stock: 80,
    nutrition: {
      servingSize: '900g PET Jar',
      calories: 118,
      protein: 1,
      carbs: 14,
      netCarbs: 11,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 6,
    },
    ingredients: [
      'Fresh kagzi lime pieces (70%)',
      'Iodized salt & black salt',
      'Edible mustard oil',
      'Red chilli, carom seeds, black pepper, clove & turmeric',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Traditional Cure', '5% GST Incl.'],
    packOptions: [
      { id: 'single-900g', label: 'Single Jar (900g)', barsCount: 1, price: 155, originalPrice: 180, note: 'Save 14%' },
      { id: 'pack-2-900g', label: 'Pack of 2 (2 × 900g)', barsCount: 2, price: 295, originalPrice: 360, note: 'Save 18%' },
      { id: 'ctn-12-900g', label: 'Full Carton (12 Jars)', barsCount: 12, price: 1380, originalPrice: 2160, note: '₹115/pc' },
    ],
  },
  {
    id: 'nibbles-green-chilli-premium-900g',
    sno: '12',
    name: 'Green Chilli Pickle (Premium) — 900g',
    shortName: 'Green Chilli (900g)',
    category: 'premium-900g',
    categoryLabel: '900g PET Jar',
    packSize: '900g',
    packingType: 'PET Jar',
    pcsPerCarton: '12',
    retailPerPc: 115,
    retailPerCtn: 1380,
    gstRate: 5,
    spiceLevel: 'Spicy',
    tagline: '900g family jar of crisp green chillies in cracked yellow mustard & fennel',
    description:
      'Generous 900g PET jar of Hari Mirch Achar with crunchy green chillies, tangy amchur, and golden mustard oil.',
    longDescription:
      'Made for spice lovers who go through green chilli pickle fast. Every 900g jar is packed tight with slit green chillies infused with coarse rai, fennel, and dry mango tang.',
    price: 155,
    originalPrice: 180,
    image: assetPath(PICKLE_IMAGES.chilli),
    imageAlt: 'Nibbles Green Chilli Premium Pickle 900g PET jar',
    accentColor: '#3D6B2A',
    rating: 4.8,
    reviewCount: 204,
    stock: 82,
    nutrition: {
      servingSize: '900g PET Jar',
      calories: 134,
      protein: 2,
      carbs: 10,
      netCarbs: 7,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 10,
    },
    ingredients: [
      'Fresh green chillies (65%)',
      'Edible mustard oil',
      'Split yellow mustard, fennel, fenugreek',
      'Iodized salt, dry mango powder, turmeric',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Panipat Spice Blend', '5% GST Incl.'],
    packOptions: [
      { id: 'single-900g', label: 'Single Jar (900g)', barsCount: 1, price: 155, originalPrice: 180, note: 'Save 14%' },
      { id: 'pack-2-900g', label: 'Pack of 2 (2 × 900g)', barsCount: 2, price: 295, originalPrice: 360, note: 'Save 18%' },
      { id: 'ctn-12-900g', label: 'Full Carton (12 Jars)', barsCount: 12, price: 1380, originalPrice: 2160, note: '₹115/pc' },
    ],
  },
  {
    id: 'nibbles-mango-lime-chilli-900g',
    sno: '13',
    name: 'Mango, Lime & Chilli Pickle — 900g',
    shortName: 'Mango, Lime & Chilli (900g)',
    category: 'premium-900g',
    categoryLabel: '900g PET Jar',
    packSize: '900g',
    packingType: 'PET Jar',
    pcsPerCarton: '12',
    retailPerPc: 115,
    retailPerCtn: 1380,
    gstRate: 5,
    spiceLevel: 'Tangy & Spicy',
    tagline: '900g family jar combining raw mango, tangy lime & spicy green chilli',
    description:
      'Three timeless Indian pickle favorites cured together in one 900g PET jar so every member of the table gets their favorite bite.',
    longDescription:
      'Our balanced 900g Mango, Lime & Chilli jar brings tangy citrus, tart mango, and crisp chilli heat together in traditional Panipat spice oil—ideal for family lunches and dining tables.',
    price: 155,
    originalPrice: 180,
    image: assetPath(PICKLE_IMAGES.mixed),
    imageAlt: 'Nibbles Mango, Lime and Chilli Pickle 900g PET jar',
    accentColor: '#9E4B18',
    rating: 4.9,
    reviewCount: 171,
    stock: 76,
    nutrition: {
      servingSize: '900g PET Jar',
      calories: 146,
      protein: 2,
      carbs: 11,
      netCarbs: 8,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 11,
    },
    ingredients: [
      'Raw mango, kagzi lime & green chilli (66%)',
      'Edible mustard oil',
      'Iodized salt, fennel, fenugreek, cracked mustard, red chilli & turmeric',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', '3-in-1 Family Jar', '5% GST Incl.'],
    packOptions: [
      { id: 'single-900g', label: 'Single Jar (900g)', barsCount: 1, price: 155, originalPrice: 180, note: 'Save 14%' },
      { id: 'pack-2-900g', label: 'Pack of 2 (2 × 900g)', barsCount: 2, price: 295, originalPrice: 360, note: 'Save 18%' },
      { id: 'ctn-12-900g', label: 'Full Carton (12 Jars)', barsCount: 12, price: 1380, originalPrice: 2160, note: '₹115/pc' },
    ],
  },
  {
    id: 'nibbles-specialty-sweet-amla-900g',
    sno: '14',
    name: 'Lime Sweet, TCP Sweet, Karela, Amla & Lasuda — 900g',
    shortName: 'Lime Sweet / Karela / Amla (900g)',
    category: 'premium-900g',
    categoryLabel: '900g Specialty PET Jar',
    packSize: '900g',
    packingType: 'PET Jar',
    pcsPerCarton: '12',
    retailPerPc: 150,
    retailPerCtn: 1800,
    gstRate: 5,
    spiceLevel: 'Mild & Sweet',
    tagline: '900g family jars of regional favorites: Lime Sweet, TCP Sweet, Karela, Amla or Lasuda',
    description:
      'Family-sized 900g PET jars across five heritage North Indian pickle recipes—pick your preferred flavor below.',
    longDescription:
      'Enjoy generous 900g jars of Panipat’s finest regional specialties: Khatta Meetha Sweet Lime, winter-favorite TCP Sweet, savory spiced Karela, whole Amla, or seasonal Lasuda—sealed fresh at our ISO 22000:2018 facility.',
    price: 199,
    originalPrice: 230,
    image: assetPath(PICKLE_IMAGES.lime),
    imageAlt: 'Nibbles Specialty 900g PET jar featuring Lime Sweet, TCP Sweet, Karela, Amla and Lasuda',
    accentColor: '#9C6B14',
    highlightNote: '5 Flavors',
    rating: 4.9,
    reviewCount: 221,
    stock: 72,
    hasFlavorVariants: true,
    nutrition: {
      servingSize: '900g PET Jar',
      calories: 165,
      protein: 2,
      carbs: 26,
      netCarbs: 23,
      fiber: 3,
      sugar: 16,
      addedSugar: 12,
      fat: 6,
    },
    ingredients: [
      'Selected specialty fruit/vegetable (Lime / Turnip-Carrot-Cauliflower / Karela / Amla / Lasuda)',
      'Sugar / jaggery (sweet variants), edible mustard oil',
      'Iodized & black salt, roasted cumin, fennel, clove & red chilli',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', '5 Regional Variants', '5% GST Incl.'],
    packOptions: [
      { id: 'lime-sweet-900g', label: 'Lime Sweet (900g)', barsCount: 1, price: 199, originalPrice: 230, note: 'Save 13%' },
      { id: 'tcp-sweet-900g', label: 'TCP Sweet (900g)', barsCount: 1, price: 199, originalPrice: 230, note: 'Save 13%' },
      { id: 'karela-900g', label: 'Karela (900g)', barsCount: 1, price: 199, originalPrice: 230, note: 'Save 13%' },
      { id: 'amla-900g', label: 'Amla (900g)', barsCount: 1, price: 199, originalPrice: 230, note: 'Save 13%' },
      { id: 'lasuda-900g', label: 'Lasuda (900g)', barsCount: 1, price: 199, originalPrice: 230, note: 'Save 13%' },
      { id: 'ctn-12-900g', label: 'Full Carton (12 Jars)', barsCount: 12, price: 1800, originalPrice: 2760, note: '₹150/pc' },
    ],
  },
  {
    id: 'nibbles-gourmet-stuffed-garlic-900g',
    sno: '15',
    name: 'Dela, Red Chilli Stuffed, Garlic & Ginger — 900g',
    shortName: 'Stuffed Chilli / Garlic / Dela (900g)',
    category: 'premium-900g',
    categoryLabel: '900g Gourmet PET Jar',
    packSize: '900g',
    packingType: 'PET Jar',
    pcsPerCarton: '12',
    retailPerPc: 230,
    retailPerCtn: 2760,
    gstRate: 5,
    spiceLevel: 'Spicy',
    tagline: '900g artisan jars: Hand-stuffed Red Chilli, Whole Garlic, Fresh Ginger or Dela',
    description:
      'Our celebrated gourmet range in value 900g PET jars—choose from Dela, Bharwan Red Chilli Stuffed, Garlic, or Ginger.',
    longDescription:
      'Small-batch Panipat delicacies packed in 900g wide-mouth PET jars for true connoisseurs. Every jar delivers rich roasted amchur-fennel stuffing, mellow spiced garlic cloves, zesty ginger, or authentic Dela.',
    price: 285,
    originalPrice: 320,
    image: assetPath(PICKLE_IMAGES.chilli),
    imageAlt: 'Nibbles Gourmet 900g PET jar of Stuffed Red Chilli, Garlic, Ginger and Dela pickle',
    accentColor: '#A62820',
    highlightNote: 'Gourmet · 4 Flavors',
    rating: 4.9,
    reviewCount: 258,
    stock: 65,
    hasFlavorVariants: true,
    nutrition: {
      servingSize: '900g PET Jar',
      calories: 174,
      protein: 3,
      carbs: 15,
      netCarbs: 12,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 12,
    },
    ingredients: [
      'Hand-selected Dela / Stuffed Red Chilli / Peeled Garlic / Fresh Ginger',
      'Edible mustard oil',
      'Dry mango powder, roasted fennel, carom, fenugreek, iodized salt & turmeric',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'ISO 22000:2018', 'Hand-Crafted Gourmet', '5% GST Incl.'],
    packOptions: [
      { id: 'dela-900g', label: 'Dela (900g)', barsCount: 1, price: 285, originalPrice: 320, note: 'Save 11%' },
      { id: 'red-chilli-stuffed-900g', label: 'Red Chilli Stuffed (900g)', barsCount: 1, price: 285, originalPrice: 320, note: 'Save 11%' },
      { id: 'garlic-900g', label: 'Garlic (900g)', barsCount: 1, price: 285, originalPrice: 320, note: 'Save 11%' },
      { id: 'ginger-900g', label: 'Ginger (900g)', barsCount: 1, price: 285, originalPrice: 320, note: 'Save 11%' },
      { id: 'ctn-12-900g', label: 'Full Carton (12 Jars)', barsCount: 12, price: 2760, originalPrice: 3840, note: '₹230/pc' },
    ],
  },
  {
    id: 'nibbles-mango-chutney-sweet-900g',
    sno: '16',
    name: 'Mango Chutney (Sweet) — 900g',
    shortName: 'Mango Chutney Sweet (900g)',
    category: 'premium-900g',
    categoryLabel: '900g PET Jar',
    packSize: '900g',
    packingType: 'PET Jar',
    pcsPerCarton: '12',
    retailPerPc: 230,
    retailPerCtn: 2760,
    gstRate: 5,
    spiceLevel: 'Mild & Sweet',
    tagline: '900g family jar of rich cardamom-scented sweet mango chutney',
    description:
      'Family-sized 900g jar of our oil-free Sweet Mango Chutney—shredded mangoes slow-cooked with fragrant whole spices.',
    longDescription:
      'A kids-and-grownups favorite in a generous 900g PET jar. Enjoy sweet, tangy mango ribbons infused with green cardamom, kalonji, and mild spice alongside parathas, mathri, khakhra, and sandwiches.',
    price: 285,
    originalPrice: 320,
    image: assetPath(PICKLE_IMAGES.chutney),
    imageAlt: 'Nibbles Sweet Mango Chutney 900g PET jar',
    accentColor: '#C47E12',
    highlightNote: 'Oil-Free',
    rating: 4.9,
    reviewCount: 212,
    stock: 74,
    nutrition: {
      servingSize: '900g PET Jar',
      calories: 238,
      protein: 1,
      carbs: 58,
      netCarbs: 56,
      fiber: 2,
      sugar: 46,
      addedSugar: 38,
      fat: 0,
    },
    ingredients: [
      'Shredded mango pulp & slices (48%)',
      'Cane sugar',
      'Iodized salt & black salt',
      'Green cardamom, nigella seeds, roasted cumin & mild chilli',
    ],
    allergens: ['Zero oil recipe. Packed in an ISO 22000:2018 certified facility.'],
    dietary: ['100% Vegetarian', 'Oil-Free Chutney', 'ISO 22000:2018', '5% GST Incl.'],
    packOptions: [
      { id: 'single-900g', label: 'Single Jar (900g)', barsCount: 1, price: 285, originalPrice: 320, note: 'Save 11%' },
      { id: 'pack-2-900g', label: 'Pack of 2 (2 × 900g)', barsCount: 2, price: 540, originalPrice: 640, note: 'Save 16%' },
      { id: 'ctn-12-900g', label: 'Full Carton (12 Jars)', barsCount: 12, price: 2760, originalPrice: 3840, note: '₹230/pc' },
    ],
  },

  // ── 4.5 kg Chaska & Rozana Large Family / HoReCa Jars (S.No. 17 – 20) ─────
  {
    id: 'nibbles-mixed-chaska-4-5kg',
    sno: '17',
    name: 'Mixed Pickle (Chaska) — 4.5 kg',
    shortName: 'Mixed Chaska (4.5 kg)',
    category: 'chaska-bulk',
    categoryLabel: '4.5 kg PET Jar',
    packSize: '4.5 kg',
    packingType: 'PET Jar',
    pcsPerCarton: '4',
    retailPerPc: 225,
    retailPerCtn: 900,
    gstRate: 5,
    spiceLevel: 'Tangy & Spicy',
    tagline: 'Economy 4.5 kg Chaska jar of tangy mixed vegetable pickle for joint families & kitchens',
    description:
      'High-value 4.5 kg heavy-duty PET jar of Nibbles Chaska Mixed Pickle—zesty, robust flavor crafted for large households, dhabas, and caterers.',
    longDescription:
      'Built for generous daily serving without compromising authentic Panipat taste. Packed in a sturdy 4.5 kg wide-mouth PET jar with grip lid, Mixed Chaska offers remarkable per-kg economy for joint families, hostels, and kitchens.',
    price: 299,
    originalPrice: 350,
    image: assetPath(PICKLE_IMAGES.mixed),
    imageAlt: 'Nibbles Mixed Chaska Pickle 4.5 kg family PET jar',
    accentColor: '#9C421C',
    highlightNote: '4.5 kg Value',
    rating: 4.8,
    reviewCount: 184,
    stock: 60,
    nutrition: {
      servingSize: '4.5 kg PET Jar',
      calories: 142,
      protein: 2,
      carbs: 11,
      netCarbs: 8,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 10,
    },
    ingredients: [
      'Mixed vegetables & fruits (mango, carrot, lime, turnip, chilli)',
      'Edible vegetable & mustard oil',
      'Iodized salt, fenugreek, fennel, mustard, red chilli & turmeric',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', '4.5 kg Economy Jar', 'ISO 22000:2018', '5% GST Incl.'],
    packOptions: [
      { id: 'single-4-5kg', label: 'Single Jar (4.5 kg)', barsCount: 1, price: 299, originalPrice: 350, note: 'Save 15%' },
      { id: 'pack-2-4-5kg', label: 'Pack of 2 (9 kg)', barsCount: 2, price: 575, originalPrice: 700, note: 'Save 18%' },
      { id: 'ctn-4-4-5kg', label: 'Full Carton (4 Jars / 18 kg)', barsCount: 4, price: 900, originalPrice: 1400, note: '₹225/jar' },
    ],
  },
  {
    id: 'nibbles-mango-chaska-4-5kg',
    sno: '18',
    name: 'Mango Pickle (Chaska) — 4.5 kg',
    shortName: 'Mango Chaska (4.5 kg)',
    category: 'chaska-bulk',
    categoryLabel: '4.5 kg PET Jar',
    packSize: '4.5 kg',
    packingType: 'PET Jar',
    pcsPerCarton: '4',
    retailPerPc: 250,
    retailPerCtn: 1000,
    gstRate: 5,
    spiceLevel: 'Spicy',
    tagline: '4.5 kg Chaska jar of bold, tangy Panipat raw mango pickle for family pantries & HoReCa',
    description:
      'Authentic Chaska Mango Pickle in a 4.5 kg PET jar—rich roasted masala and crisp mango cuts at unbeatable value.',
    longDescription:
      'Our 4.5 kg Mango Chaska jar is a favorite with joint families, canteens, and tiffin kitchens across India. Consistent spice balance, hygienic ISO 22000:2018 packing, and long shelf stability.',
    price: 325,
    originalPrice: 375,
    image: assetPath(PICKLE_IMAGES.mango),
    imageAlt: 'Nibbles Mango Chaska Pickle 4.5 kg family PET jar',
    accentColor: '#B84A14',
    highlightNote: '4.5 kg Value',
    rating: 4.9,
    reviewCount: 208,
    stock: 58,
    nutrition: {
      servingSize: '4.5 kg PET Jar',
      calories: 158,
      protein: 2,
      carbs: 12,
      netCarbs: 9,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 11,
    },
    ingredients: [
      'Raw mango pieces',
      'Edible mustard & vegetable oil',
      'Iodized salt, fenugreek, fennel, nigella, red chilli & turmeric',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', '4.5 kg Economy Jar', 'ISO 22000:2018', '5% GST Incl.'],
    packOptions: [
      { id: 'single-4-5kg', label: 'Single Jar (4.5 kg)', barsCount: 1, price: 325, originalPrice: 375, note: 'Save 13%' },
      { id: 'pack-2-4-5kg', label: 'Pack of 2 (9 kg)', barsCount: 2, price: 625, originalPrice: 750, note: 'Save 17%' },
      { id: 'ctn-4-4-5kg', label: 'Full Carton (4 Jars / 18 kg)', barsCount: 4, price: 1000, originalPrice: 1500, note: '₹250/jar' },
    ],
  },
  {
    id: 'nibbles-green-chilli-chaska-4-5kg',
    sno: '19',
    name: 'Green Chilli Pickle (Chaska) — 4.5 kg',
    shortName: 'Green Chilli Chaska (4.5 kg)',
    category: 'chaska-bulk',
    categoryLabel: '4.5 kg PET Jar',
    packSize: '4.5 kg',
    packingType: 'PET Jar',
    pcsPerCarton: '4',
    retailPerPc: 270,
    retailPerCtn: 1080,
    gstRate: 5,
    spiceLevel: 'Spicy',
    tagline: '4.5 kg Chaska jar of zesty Hari Mirch pickle packed with rai & fennel masala',
    description:
      'Big 4.5 kg PET jar of spicy Green Chilli Chaska Pickle—bright, crunchy, and bold for heavy-use family kitchens and restaurants.',
    longDescription:
      'Packed with crunchy slit green chillies cured in tangy mustard-fennel masala, our 4.5 kg Green Chilli Chaska jar delivers lively heat and standout value per serving.',
    price: 349,
    originalPrice: 400,
    image: assetPath(PICKLE_IMAGES.chilli),
    imageAlt: 'Nibbles Green Chilli Chaska Pickle 4.5 kg family PET jar',
    accentColor: '#3D6B2A',
    highlightNote: '4.5 kg Spicy',
    rating: 4.8,
    reviewCount: 147,
    stock: 52,
    nutrition: {
      servingSize: '4.5 kg PET Jar',
      calories: 132,
      protein: 2,
      carbs: 10,
      netCarbs: 7,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 10,
    },
    ingredients: [
      'Fresh green chillies',
      'Edible mustard & vegetable oil',
      'Split yellow mustard, fennel, fenugreek, iodized salt & dry mango powder',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', '4.5 kg Economy Jar', 'ISO 22000:2018', '5% GST Incl.'],
    packOptions: [
      { id: 'single-4-5kg', label: 'Single Jar (4.5 kg)', barsCount: 1, price: 349, originalPrice: 400, note: 'Save 13%' },
      { id: 'pack-2-4-5kg', label: 'Pack of 2 (9 kg)', barsCount: 2, price: 675, originalPrice: 800, note: 'Save 16%' },
      { id: 'ctn-4-4-5kg', label: 'Full Carton (4 Jars / 18 kg)', barsCount: 4, price: 1080, originalPrice: 1600, note: '₹270/jar' },
    ],
  },
  {
    id: 'nibbles-mixed-rozana-4-5kg',
    sno: '20',
    name: 'Mixed Pickle (Rozana) — 4.5 kg',
    shortName: 'Mixed Rozana (4.5 kg)',
    category: 'chaska-bulk',
    categoryLabel: '4.5 kg PET Jar',
    packSize: '4.5 kg',
    packingType: 'PET Jar',
    pcsPerCarton: '4',
    retailPerPc: 200,
    retailPerCtn: 800,
    gstRate: 5,
    spiceLevel: 'Medium',
    tagline: 'Everyday budget-smart 4.5 kg Rozana mixed pickle for daily meals & bulk kitchens',
    description:
      'Our most economical 4.5 kg Mixed Pickle (Rozana)—balanced everyday spice and authentic Panipat crunch at ₹275 per 4.5 kg jar.',
    longDescription:
      'Specially formulated for daily high-volume meals in Indian homes, messes, and catering kitchens. Mixed Rozana delivers dependable tangy crunch and classic spices at our sharpest price per kilogram.',
    price: 275,
    originalPrice: 320,
    image: assetPath(PICKLE_IMAGES.mixed),
    imageAlt: 'Nibbles Mixed Rozana Pickle 4.5 kg everyday PET jar',
    accentColor: '#7A4A1D',
    highlightNote: 'Best Economy',
    rating: 4.8,
    reviewCount: 236,
    stock: 70,
    nutrition: {
      servingSize: '4.5 kg PET Jar',
      calories: 138,
      protein: 2,
      carbs: 11,
      netCarbs: 8,
      fiber: 3,
      sugar: 2,
      addedSugar: 0,
      fat: 9,
    },
    ingredients: [
      'Mixed vegetables & fruits (carrot, mango, lime, turnip, chilli)',
      'Edible vegetable & mustard oil',
      'Iodized salt, fenugreek, fennel, mustard seeds, turmeric & red chilli',
    ],
    allergens: ['Contains mustard seeds.'],
    dietary: ['100% Vegetarian', 'Daily Economy 4.5 kg', 'ISO 22000:2018', '5% GST Incl.'],
    packOptions: [
      { id: 'single-4-5kg', label: 'Single Jar (4.5 kg)', barsCount: 1, price: 275, originalPrice: 320, note: 'Save 14%' },
      { id: 'pack-2-4-5kg', label: 'Pack of 2 (9 kg)', barsCount: 2, price: 525, originalPrice: 640, note: 'Save 18%' },
      { id: 'ctn-4-4-5kg', label: 'Full Carton (4 Jars / 18 kg)', barsCount: 4, price: 800, originalPrice: 1280, note: '₹200/jar' },
    ],
  },
];

// Backward-compatible export alias used by existing imports
export const SNACKERGY_PRODUCTS: Product[] = NIBBLES_PRODUCTS;

export const CRAFT_PILLARS: CraftPillar[] = [
  {
    index: '01',
    title: 'Authentic Panipat Pachranga heritage',
    description:
      'Crafted by Pachranga Agro Foods Pvt. Ltd. in Panipat (132103), Haryana—the pickle capital of India—using time-honored North Indian recipes and whole roasted spices.',
    proof: 'CIN: U15134HR2021PTC093002',
  },
  {
    index: '02',
    title: 'ISO 22000:2018 certified food safety',
    description:
      'Every mango, lime, chilli, and vegetable batch is sorted, washed, cured, and sealed inside a hygienic ISO 22000:2018 certified facility with strict batch traceability.',
    proof: 'ISO 22000:2018 Certified Co.',
  },
  {
    index: '03',
    title: 'Every pack size from 400g to 4.5 kg',
    description:
      'Shop everyday 400g PET bottles, 500g chutneys, 900g family jars, BOGO 1+1 twin bundles, or 4.5 kg Chaska & Rozana jars—single jars or full wholesale cartons.',
    proof: 'All 22 official June 2026 SKUs live',
  },
  {
    index: '04',
    title: 'Direct factory pricing & 5% GST',
    description:
      'Transparent MRP savings on every jar with 5% GST included, fast pan-India dispatch from Panipat, plus automated B2B Retailer, Distributor & SS carton slabs.',
    proof: '5% GST incl. · COD & UPI across India',
  },
];

export const VERIFIED_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    author: 'Sunita Sharma',
    role: 'Home Chef & Baker',
    city: 'Gurugram',
    productPurchased: 'Mixed Pickle (Premium) — 900g',
    rating: 5,
    quote:
      'True Panipat taste! The carrots and raw mango pieces stay crisp right to the bottom of the 900g jar, and the mustard oil masala tastes genuinely homemade without excess saltiness.',
    outcome: 'Switched to 900g BOGO Twin Pack for family',
  },
  {
    id: 'rev-2',
    author: 'Rajeshwari Verma',
    role: 'School Principal',
    city: 'Jaipur',
    productPurchased: 'Dela, Red Chilli Stuffed, Garlic & Ginger — 400g',
    rating: 5,
    quote:
      'Finding authentic Bharwan Red Chilli Stuffed and Dela pickle online with clean ISO-certified packing is rare. Ordered both 400g bottles and the whole garlic pickle—every jar arrived leak-free.',
    outcome: 'Ordered 4 specialty flavors in one shipment',
  },
  {
    id: 'rev-3',
    author: 'Harpreet Singh Gill',
    role: 'Catering & Tiffin Kitchen Owner',
    city: 'Chandigarh',
    productPurchased: 'Mango Pickle (Chaska) — 4.5 kg',
    rating: 5,
    quote:
      'We use the 4.5 kg Mango Chaska and Mixed Rozana jars for our daily lunchboxes. Consistent masala quality across every carton and super straightforward ordering right from Panipat.',
    outcome: 'Monthly repeat buyer · 4-jar cartons',
  },
];

export const NEW_CUSTOMER_PROMO_CODE = 'WELCOME20';

export const PROMO_CODES: Record<string, { discountPercent: number; minOrder: number; label: string }> = {
  WELCOME20: {
    discountPercent: 20,
    minOrder: 0,
    label: '20% off — New customer welcome offer',
  },
  FIRST10: { discountPercent: 10, minOrder: 0, label: '10% welcome discount' },
  ACHAR20: { discountPercent: 20, minOrder: 999, label: '20% off pickle orders above ₹999' },
};

export const DEFAULT_PROMO_OFFERS: PromoOffer[] = Object.entries(PROMO_CODES).map(
  ([code, rule]) => ({
    code,
    discountPercent: rule.discountPercent,
    minOrder: rule.minOrder,
    label: rule.label,
    active: true,
  })
);

export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_FEE = 79;

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
