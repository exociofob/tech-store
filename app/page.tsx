import { prisma } from "@/lib/prisma";
import ProductCard from "@/components/ProductCard";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // Await the searchParams to safely access its properties
  const searchParamsObj = await searchParams;
  
  const isUUID = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

  const categoryId = typeof searchParamsObj?.category === "string" && isUUID(searchParamsObj.category) ? searchParamsObj.category : undefined;
  const brandId = typeof searchParamsObj?.brand === "string" && isUUID(searchParamsObj.brand) ? searchParamsObj.brand : undefined;

  const whereClause: any = {};
  if (categoryId) whereClause.categoryId = categoryId;
  if (brandId) whereClause.brandId = brandId;

  const [products, categories, brands] = await Promise.all([
    prisma.product.findMany({
      where: whereClause,
      include: { brand: true, category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.category.findMany(),
    prisma.brand.findMany(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Hero Section */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-zinc-900 to-black border border-white/10 p-8 md:p-16 mb-16 flex flex-col items-center text-center">
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
        <h1 className="relative z-10 text-4xl md:text-6xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-200 to-purple-400">
          Новое Измерение Технологий
        </h1>
        <p className="relative z-10 text-lg md:text-xl text-zinc-400 max-w-2xl mb-8">
          Откройте для себя премиальные гаджеты и инновационные устройства, которые изменят вашу жизнь.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters Sidebar */}
        <aside className="w-full lg:w-64 flex-shrink-0">
          <div className="sticky top-24 bg-white/[0.02] border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
            <h2 className="text-xl font-bold mb-6 text-white">Фильтры</h2>
            
            <div className="mb-8">
              <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">Категории</h3>
              <ul className="space-y-3">
                <li>
                  <a href="/" className={`block transition-colors ${!categoryId ? 'text-purple-400 font-medium' : 'text-zinc-300 hover:text-white'}`}>
                    Все категории
                  </a>
                </li>
                {categories.map((c) => (
                  <li key={c.id}>
                    <a href={`/?category=${c.id}${brandId ? `&brand=${brandId}` : ''}`} 
                       className={`block transition-colors ${categoryId === c.id ? 'text-purple-400 font-medium' : 'text-zinc-300 hover:text-white'}`}>
                      {c.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">Бренды</h3>
              <ul className="space-y-3">
                <li>
                  <a href={`/${categoryId ? `?category=${categoryId}` : ''}`} 
                     className={`block transition-colors ${!brandId ? 'text-blue-400 font-medium' : 'text-zinc-300 hover:text-white'}`}>
                    Все бренды
                  </a>
                </li>
                {brands.map((b) => (
                  <li key={b.id}>
                    <a href={`/?brand=${b.id}${categoryId ? `&category=${categoryId}` : ''}`}
                       className={`block transition-colors ${brandId === b.id ? 'text-blue-400 font-medium' : 'text-zinc-300 hover:text-white'}`}>
                      {b.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-grow">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-bold text-white">
              {products.length} {products.length === 1 ? 'товар' : (products.length > 1 && products.length < 5) ? 'товара' : 'товаров'}
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
            
            {products.length === 0 && (
              <div className="col-span-full py-20 text-center border border-dashed border-white/20 rounded-2xl">
                <p className="text-zinc-500 text-lg">Товары не найдены по заданным критериям.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
