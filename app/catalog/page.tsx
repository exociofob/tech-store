import { prisma } from "@/lib/prisma";
import ProductCard from "@/components/ProductCard";
import CatalogShell from "@/components/catalog/CatalogShell";
import Link from "next/link";
import type { Metadata } from "next";
import { buildProductOrderBy, buildProductWhere, parseCatalogParams } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Каталог товарів — TechStore",
};

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = parseCatalogParams(await searchParams);

  const [products, categories, brands, priceBounds] = await Promise.all([
    prisma.product.findMany({
      where: buildProductWhere(params),
      include: { brand: true, category: true },
      orderBy: buildProductOrderBy(params.sort),
    }),
    // Только категории и бренды, у которых есть товары в каталоге
    prisma.category.findMany({
      where: { products: { some: { isActive: true } } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.brand.findMany({
      where: { products: { some: { isActive: true } } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.aggregate({ where: { isActive: true }, _min: { price: true }, _max: { price: true } }),
  ]);

  const priceRange = {
    min: Math.floor(priceBounds._min.price ?? 0),
    max: Math.ceil(priceBounds._max.price ?? 0),
  };
  const hasFilters = Boolean(
    params.q || params.category || params.brand || params.min !== undefined || params.max !== undefined || params.inStock,
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
      <nav className="flex items-center gap-2 text-sm text-zinc-400 mb-3" aria-label="Навігація">
        <Link href="/" className="hover:text-white transition-colors">Головна</Link>
        <span>/</span>
        <span className="text-white">Каталог</span>
      </nav>
      <h1 className="text-3xl md:text-4xl font-black text-white mb-8">Каталог товарів</h1>

      <CatalogShell
        params={params}
        categories={categories}
        brands={brands}
        priceRange={priceRange}
        count={products.length}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {products.map((product, index) => (
            <ProductCard key={product.id} product={product} preload={index < 3} />
          ))}

          {products.length === 0 && (
            <div className="col-span-full py-20 px-6 text-center border border-dashed border-white/20 rounded-2xl">
              <p className="text-zinc-300 text-lg mb-2">
                {params.q ? `За запитом «${params.q}» нічого не знайдено.` : "Товари не знайдені за заданими критеріями."}
              </p>
              {hasFilters && (
                <p className="text-zinc-500 text-sm">Спробуйте змінити запит або скинути фільтри.</p>
              )}
            </div>
          )}
        </div>
      </CatalogShell>
    </div>
  );
}
