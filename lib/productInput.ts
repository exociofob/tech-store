import { isAllowedImageUrl } from "@/lib/productImages";
import { PRODUCT_LIMITS } from "@/lib/productLimits";

export type ProductInput = {
  name: string;
  description: string;
  price: number;
  brand: string;
  category: string;
  /** Главное фото = images[0] */
  image: string | null;
  /** Все фото по порядку */
  images: string[];
  isActive: boolean;
  specifications: { name: string; value: string }[];
  /** Начальные остатки по пунктам выдачи (только при создании). */
  stock: Record<string, number>;
};

export type ProductInputError = { message: string; field: string };

function text(value: unknown) {
  return typeof value === "string" ? value.trim().replace(/[ \t]+/g, " ") : "";
}

/** Проверяет данные формы товара. Возвращает либо готовые данные, либо ошибку с полем. */
export function parseProductInput(body: unknown): { data: ProductInput } | { error: ProductInputError } {
  const b = (body ?? {}) as Record<string, unknown>;
  const L = PRODUCT_LIMITS;

  const name = text(b.name);
  if (name.length < 2 || name.length > L.name) {
    return { error: { field: "name", message: `Назва — від 2 до ${L.name} символів` } };
  }

  const brand = text(b.brand);
  if (brand.length < 1 || brand.length > L.brand) {
    return { error: { field: "brand", message: "Вкажіть бренд" } };
  }

  const category = text(b.category);
  if (category.length < 1 || category.length > L.category) {
    return { error: { field: "category", message: "Вкажіть категорію" } };
  }

  // «41 999,50» → 41999.5
  const price = typeof b.price === "string" ? Number(b.price.replace(/\s/g, "").replace(",", ".")) : b.price;
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0 || price > L.maxPrice) {
    return { error: { field: "price", message: `Ціна — число більше 0 і не більше ${L.maxPrice.toLocaleString("uk-UA")}` } };
  }

  const description = typeof b.description === "string" ? b.description.trim() : "";
  if (description.length > L.description) {
    return { error: { field: "description", message: `Опис — не більше ${L.description} символів` } };
  }

  // Галерея: { images: [...] }. Старый формат { image } — одно фото.
  const rawImages: unknown[] = Array.isArray(b.images)
    ? b.images
    : b.image !== null && b.image !== undefined && b.image !== ""
      ? [b.image]
      : [];
  const images: string[] = [];
  for (const url of rawImages) {
    if (typeof url !== "string" || !isAllowedImageUrl(url)) {
      return { error: { field: "image", message: "Некоректне фото" } };
    }
    if (!images.includes(url)) images.push(url);
  }
  if (images.length > L.maxImages) {
    return { error: { field: "image", message: `Не більше ${L.maxImages} фото` } };
  }

  const rawSpecs = Array.isArray(b.specifications) ? b.specifications : [];
  const specifications: ProductInput["specifications"] = [];
  for (const raw of rawSpecs) {
    const spec = (raw ?? {}) as Record<string, unknown>;
    const specName = text(spec.name);
    const specValue = text(spec.value);
    if (!specName && !specValue) continue; // пустые строки формы просто пропускаем
    if (!specName || !specValue) {
      return { error: { field: "specifications", message: "У кожної характеристики мають бути назва і значення" } };
    }
    if (specName.length > L.specName || specValue.length > L.specValue) {
      return { error: { field: "specifications", message: `Характеристика «${specName.slice(0, 30)}» задовга` } };
    }
    specifications.push({ name: specName, value: specValue });
  }
  if (specifications.length > L.specs) {
    return { error: { field: "specifications", message: `Не більше ${L.specs} характеристик` } };
  }

  const stock: Record<string, number> = {};
  if (b.stock && typeof b.stock === "object") {
    for (const [pointId, qty] of Object.entries(b.stock as Record<string, unknown>)) {
      if (!Number.isInteger(qty) || (qty as number) < 0 || (qty as number) > L.maxStock) {
        return { error: { field: "stock", message: `Залишок — ціле число від 0 до ${L.maxStock}` } };
      }
      stock[pointId] = qty as number;
    }
  }

  return {
    data: {
      name,
      description,
      price: Math.round(price * 100) / 100,
      brand,
      category,
      image: images[0] ?? null,
      images,
      isActive: b.isActive !== false,
      specifications,
      stock,
    },
  };
}
