import { LEGACY_REPLACED_PRODUCT_IDS, type Product } from '../data/products';

export function mergeCatalogProducts(defaults: Product[], overrides: Product[]): Product[] {
  const overrideById = new Map(
    overrides
      .filter((p) => !LEGACY_REPLACED_PRODUCT_IDS.has(p.id))
      .map((p) => [p.id, p])
  );
  const defaultIds = new Set(defaults.map((p) => p.id));

  const mergedDefaults = defaults.map((base) => {
    const ov = overrideById.get(base.id);
    if (!ov) return base;
    return {
      ...base,
      ...ov,
      image: ov.image ?? base.image,
      ingredients: ov.ingredients.length > 0 ? ov.ingredients : base.ingredients,
      allergens: ov.allergens.length > 0 ? ov.allergens : base.allergens,
      dietary: ov.dietary.length > 0 ? ov.dietary : base.dietary,
      isCustom: false,
    };
  });

  const customItems = overrides
    .filter((item) => !defaultIds.has(item.id) && !LEGACY_REPLACED_PRODUCT_IDS.has(item.id))
    .map((item) => ({ ...item, isCustom: true }));

  return [...mergedDefaults, ...customItems];
}
