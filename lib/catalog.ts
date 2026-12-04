import type { Prisma } from "@prisma/client";

export const CATALOG_PATH = "/catalog";

export const SORT_OPTIONS = [
  { value: "new", label: "Спочатку нові" },
  { value: "price_asc", label: "Спочатку дешевші" },
  { value: "price_desc", label: "Спочатку дорожчі" },
  { value: "name", label: "За назвою (А–Я)" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export type CatalogParams = {
  q: string;
  category?: string;
  brand?: string;
  min?: number;
  max?: number;
  inStock: boolean;
  sort: SortValue;
};

type RawParams = { [key: string]: string | string[] | undefined };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePrice(value: string | undefined) {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
}

export function parseCatalogParams(raw: RawParams): CatalogParams {
  const category = first(raw.category);
  const brand = first(raw.brand);
  const sort = first(raw.sort);
  let min = parsePrice(first(raw.min));
  let max = parsePrice(first(raw.max));
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];

  return {
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    category: category && UUID_RE.test(category) ? category : undefined,
    brand: brand && UUID_RE.test(brand) ? brand : undefined,
    min,
    max,
    inStock: first(raw.stock) === "1",
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as SortValue) : "new",
  };
}

export function buildProductWhere(p: CatalogParams): Prisma.ProductWhereInput {
  // Скрытые из админки товары в каталог не попадают
  const and: Prisma.ProductWhereInput[] = [{ isActive: true }];

  // Каждое слово запроса должно встретиться в названии, бренде или категории.
  for (const word of p.q.split(/\s+/).filter(Boolean).slice(0, 5)) {
    and.push({
      OR: [
        { name: { contains: word, mode: "insensitive" } },
        { brand: { name: { contains: word, mode: "insensitive" } } },
        { category: { name: { contains: word, mode: "insensitive" } } },
      ],
    });
  }
  if (p.category) and.push({ categoryId: p.category });
  if (p.brand) and.push({ brandId: p.brand });
  if (p.min !== undefined) and.push({ price: { gte: p.min } });
  if (p.max !== undefined) and.push({ price: { lte: p.max } });
  if (p.inStock) and.push({ inventories: { some: { quantity: { gt: 0 } } } });

  return { AND: and };
}

export function buildProductOrderBy(sort: SortValue): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return [{ price: "asc" }, { name: "asc" }];
    case "price_desc":
      return [{ price: "desc" }, { name: "asc" }];
    case "name":
      return [{ name: "asc" }];
    default:
      return [{ createdAt: "desc" }, { name: "asc" }];
  }
}

/** Ссылка на каталог с изменёнными параметрами. `null` убирает параметр. */
export function catalogHref(current: URLSearchParams | string, changes: Record<string, string | null>) {
  const params = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === "") params.delete(key);
    else params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `${CATALOG_PATH}?${qs}` : CATALOG_PATH;
}
