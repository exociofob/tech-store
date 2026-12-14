/** Ограничения полей товара. Общие для формы в админке и проверки в API. */
export const PRODUCT_LIMITS = {
  name: 120,
  description: 5000,
  brand: 60,
  category: 60,
  specs: 40,
  specName: 80,
  specValue: 300,
  maxPrice: 1_000_000,
  maxStock: 100_000,
  maxImageBytes: 5 * 1024 * 1024,
  maxImages: 10,
};
